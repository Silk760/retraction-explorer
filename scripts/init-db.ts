import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const DB_PATH = process.env.DATABASE_PATH || './data/retraction-explorer.db';
const dbPath = path.resolve(__dirname, '..', DB_PATH);
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

console.log(`Initializing database at: ${dbPath}`);

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  DROP TABLE IF EXISTS retraction_reasons;
  DROP TABLE IF EXISTS retraction_institutions;
  DROP TABLE IF EXISTS retractions;
  DROP TABLE IF EXISTS reasons;
  DROP TABLE IF EXISTS institutions;
`);

// Try dropping FTS table separately (different syntax)
try { db.exec(`DROP TABLE IF EXISTS institutions_fts;`); } catch {}

db.exec(`
  CREATE TABLE institutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    country TEXT,
    country_code TEXT,
    lat REAL,
    lng REAL,
    city TEXT,
    openalex_id TEXT,
    ror_id TEXT,
    retraction_count INTEGER DEFAULT 0,
    UNIQUE(name)
  );

  CREATE TABLE retractions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id TEXT,
    title TEXT,
    subject TEXT,
    journal TEXT,
    retraction_date TEXT,
    original_paper_date TEXT,
    doi TEXT,
    retraction_doi TEXT,
    retraction_nature TEXT,
    author TEXT,
    country TEXT,
    article_type TEXT,
    publisher TEXT,
    paywalled TEXT,
    notes TEXT
  );

  CREATE TABLE reasons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL
  );

  CREATE TABLE retraction_institutions (
    retraction_id INTEGER NOT NULL,
    institution_id INTEGER NOT NULL,
    PRIMARY KEY (retraction_id, institution_id),
    FOREIGN KEY (retraction_id) REFERENCES retractions(id) ON DELETE CASCADE,
    FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE
  );

  CREATE TABLE retraction_reasons (
    retraction_id INTEGER NOT NULL,
    reason_id INTEGER NOT NULL,
    PRIMARY KEY (retraction_id, reason_id),
    FOREIGN KEY (retraction_id) REFERENCES retractions(id) ON DELETE CASCADE,
    FOREIGN KEY (reason_id) REFERENCES reasons(id) ON DELETE CASCADE
  );

  CREATE INDEX idx_retractions_date ON retractions(retraction_date);
  CREATE INDEX idx_retractions_country ON retractions(country);
  CREATE INDEX idx_retractions_journal ON retractions(journal);
  CREATE INDEX idx_retractions_subject ON retractions(subject);
  CREATE INDEX idx_retractions_doi ON retractions(doi);
  CREATE INDEX idx_ri_institution ON retraction_institutions(institution_id);
  CREATE INDEX idx_ri_retraction ON retraction_institutions(retraction_id);
  CREATE INDEX idx_rr_reason ON retraction_reasons(reason_id);
  CREATE INDEX idx_rr_retraction ON retraction_reasons(retraction_id);
  CREATE INDEX idx_institutions_country ON institutions(country_code);
  CREATE INDEX idx_institutions_count ON institutions(retraction_count);
  CREATE INDEX idx_institutions_lat_lng ON institutions(lat, lng);

  CREATE VIRTUAL TABLE institutions_fts USING fts5(
    name,
    country,
    city,
    content='institutions',
    content_rowid='id'
  );
`);

// Seed reasons with categories
const REASON_CATEGORIES: Record<string, string[]> = {
  'Plagiarism': [
    '+Plagiarism of Data', '+Plagiarism of Text', '+Euphemism for Plagiarism',
    '+Euphemism for Plagiarism of Data', '+Plagiarism of Images'
  ],
  'Fabrication': [
    '+Fake Peer Review', '+Fabrication/Falsification of Data',
    '+Fabrication/Falsification of Images', '+Fabrication/Falsification of Results',
    '+Forged Authorship', '+Fake/Forged Data', '+Paper Mill',
    '+Falsification/Fabrication of Results', '+Falsified/Fabricated Data'
  ],
  'Duplication': [
    '+Duplication of Article', '+Duplication of Data', '+Duplication of Image',
    '+Duplication of Text', '+Overlap with Previously Published',
    '+Duplicate Publication'
  ],
  'Data Issues': [
    '+Error in Data', '+Error in Analyses', '+Error in Methods',
    '+Error in Results and/or Conclusions', '+Error in Text',
    '+Unreliable Data', '+Unreliable Results', '+Results Not Reproducible',
    '+Concerns/Issues About Data', '+Concerns/Issues About Results and/or Conclusions',
    '+Errors in Data', '+Errors in Analyses', '+Errors in Methods',
    '+Errors in Results and/or Conclusions', '+Errors in Text',
    '+Manipulation of Results', '+Concerns about Data',
    '+Concerns about Results and/or Conclusions'
  ],
  'Image Issues': [
    '+Concerns/Issues About Image', '+Error in Image',
    '+Manipulation of Images', '+Concerns/Issues About Images',
    '+Errors in Images', '+Concerns about Images'
  ],
  'Authorship/Ethics': [
    '+Authorship Issues', '+Lack of IRB/IACUC Approval',
    '+Informed/Patient Consent - None/Withdrawn',
    '+Ethical Violations by Author', '+Conflict of Interest',
    '+Objections by Author(s)', '+Objections by Third Party',
    '+Lack of Approval from Third Party', '+Author Unresponsive',
    '+Withdrawn (out of date)', '+Authorship Dispute'
  ],
  'Peer Review': [
    '+Concerns/Issues About Peer Review', '+Compromised Peer Review',
    '+Manipulation of the Peer Review Process'
  ],
  'Misconduct': [
    '+Investigation by Company/Institution', '+Investigation by Journal/Publisher',
    '+Investigation by Third Party', '+Criminal Proceedings',
    '+Civil Proceedings', '+Investigation by ORI',
    '+Misconduct - Official Investigation/Round', '+Misconduct by Author',
    '+Findings of Misconduct'
  ],
  'Publishing/Editorial': [
    '+Publishing Ban', '+Editorial Coverage', '+Updated/Corrected',
    '+Temporary Removal', '+Error by Journal/Publisher',
    '+Error by Third Party', '+Withdrawal', '+Retraction',
    '+Concerns/Issues About Referencing/Attributions',
    '+Errors by Journal/Publisher', '+Errors by Third Party',
    '+Concerns about Referencing/Attributions'
  ],
  'Legal': [
    '+Copyright Claims', '+Intellectual Property Issues',
    '+Legal Reasons/Legal Threats', '+DMCA Takedown'
  ],
  'Corrections': [
    '+Upgrade/Update of Prior Notice', '+Original Article Published',
    '+Notice - Limited or No Information', '+Retraction of Retraction',
    '+Replaced/Republished', '+Correction'
  ],
  'Other': [
    '+Unknown', '+Other', '+Contamination of Materials/Reagents',
    '+Transfer of Copyright/Ownership', '+Duplicate Submission',
    '+Rogue Editor', '+Complaints about Company/Institution',
    '+Bias Issues or Concerns about Third Party',
    '+Hoax Paper', '+Curation Error'
  ]
};

const insertReason = db.prepare('INSERT OR IGNORE INTO reasons (name, category) VALUES (?, ?)');
const seedReasons = db.transaction(() => {
  for (const [category, reasons] of Object.entries(REASON_CATEGORIES)) {
    for (const reason of reasons) {
      insertReason.run(reason, category);
    }
  }
});
seedReasons();

const reasonCount = (db.prepare('SELECT COUNT(*) as c FROM reasons').get() as any).c;
console.log(`Database initialized. Seeded ${reasonCount} reasons across ${Object.keys(REASON_CATEGORIES).length} categories.`);

db.close();
