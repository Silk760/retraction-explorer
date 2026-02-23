import Database from 'better-sqlite3';
import { parse } from 'csv-parse';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const DB_PATH = process.env.DATABASE_PATH || './data/retraction-explorer.db';
const dbPath = path.resolve(__dirname, '..', DB_PATH);
const CSV_PATH = path.resolve(__dirname, '..', 'data', 'retractions.csv');

if (!fs.existsSync(CSV_PATH)) {
  console.error(`CSV not found at ${CSV_PATH}. Run npm run db:download first.`);
  process.exit(1);
}

console.log('Opening database...');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = OFF'); // faster for bulk insert

// Prepared statements
const insertRetraction = db.prepare(`
  INSERT INTO retractions (record_id, title, subject, journal, retraction_date, original_paper_date, doi, retraction_doi, retraction_nature, author, country, article_type, publisher, paywalled, notes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const findInstitution = db.prepare('SELECT id FROM institutions WHERE name = ?');
const insertInstitution = db.prepare('INSERT INTO institutions (name, country) VALUES (?, ?) RETURNING id');
const insertRetractionInstitution = db.prepare('INSERT OR IGNORE INTO retraction_institutions (retraction_id, institution_id) VALUES (?, ?)');

const findReason = db.prepare('SELECT id FROM reasons WHERE name = ?');
const insertReasonFallback = db.prepare('INSERT OR IGNORE INTO reasons (name, category) VALUES (?, ?)');
const insertRetractionReason = db.prepare('INSERT OR IGNORE INTO retraction_reasons (retraction_id, reason_id) VALUES (?, ?)');

// Cache for institutions and reasons
const institutionCache = new Map<string, number>();
const reasonCache = new Map<string, number>();

// Pre-populate reason cache
const existingReasons = db.prepare('SELECT id, name FROM reasons').all() as { id: number; name: string }[];
for (const r of existingReasons) {
  reasonCache.set(r.name, r.id);
}

function getInstitutionId(name: string, country: string): number {
  const trimmed = name.trim();
  if (!trimmed) return -1;

  const cached = institutionCache.get(trimmed);
  if (cached) return cached;

  const existing = findInstitution.get(trimmed) as { id: number } | undefined;
  if (existing) {
    institutionCache.set(trimmed, existing.id);
    return existing.id;
  }

  const result = insertInstitution.get(trimmed, country || null) as { id: number };
  institutionCache.set(trimmed, result.id);
  return result.id;
}

function getReasonId(name: string): number {
  const trimmed = name.trim();
  if (!trimmed) return -1;

  const cached = reasonCache.get(trimmed);
  if (cached) return cached;

  const existing = findReason.get(trimmed) as { id: number } | undefined;
  if (existing) {
    reasonCache.set(trimmed, existing.id);
    return existing.id;
  }

  // Unknown reason — put in "Other" category
  insertReasonFallback.run(trimmed, 'Other');
  const created = findReason.get(trimmed) as { id: number };
  reasonCache.set(trimmed, created.id);
  return created.id;
}

function parseDate(dateStr: string): string | null {
  if (!dateStr || dateStr.trim() === '') return null;
  // Retraction Watch dates can be MM/DD/YYYY or YYYY-MM-DD or other formats
  const trimmed = dateStr.trim();

  // Try MM/DD/YYYY
  const mdyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mdyMatch) {
    const [, m, d, y] = mdyMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // Try YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Try YYYY
  if (/^\d{4}$/.test(trimmed)) return `${trimmed}-01-01`;

  return trimmed;
}

async function ingest() {
  console.log('Reading CSV...');
  const fileContent = fs.readFileSync(CSV_PATH, 'utf-8');

  // Detect BOM and strip it
  const content = fileContent.charCodeAt(0) === 0xFEFF ? fileContent.slice(1) : fileContent;

  return new Promise<void>((resolve, reject) => {
    const parser = parse(content, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true,
    });

    let rowCount = 0;
    let batchRows: any[] = [];
    const BATCH_SIZE = 1000;

    const processBatch = db.transaction((rows: any[]) => {
      for (const row of rows) {
        // Map CSV columns — Retraction Watch uses these column names
        const recordId = row['Record ID'] || row['record_id'] || '';
        const title = row['Title'] || row['title'] || '';
        const subject = row['Subject'] || row['subject'] || '';
        const journal = row['Journal'] || row['journal'] || '';
        const retractionDate = parseDate(row['RetractionDate'] || row['Retraction Date'] || row['retraction_date'] || '');
        const originalDate = parseDate(row['OriginalPaperDate'] || row['Original Paper Date'] || row['original_paper_date'] || '');
        const doi = row['OriginalPaperDOI'] || row['Original Paper DOI'] || row['doi'] || '';
        const retractionDoi = row['RetractionDOI'] || row['Retraction DOI'] || row['retraction_doi'] || '';
        const nature = row['RetractionNature'] || row['Retraction Nature'] || row['retraction_nature'] || '';
        const author = row['Author'] || row['author'] || '';
        const country = row['Country'] || row['country'] || '';
        const articleType = row['ArticleType'] || row['Article Type'] || row['article_type'] || '';
        const publisher = row['Publisher'] || row['publisher'] || '';
        const paywalled = row['Paywalled'] || row['paywalled'] || '';
        const notes = row['Notes'] || row['notes'] || '';
        const institutionStr = row['Institution'] || row['institution'] || '';
        const reasonStr = row['Reason'] || row['reason'] || '';

        const result = insertRetraction.run(
          recordId, title, subject, journal, retractionDate, originalDate,
          doi, retractionDoi, nature, author, country, articleType,
          publisher, paywalled, notes
        );
        const retractionId = Number(result.lastInsertRowid);

        // Parse institutions (semicolon-separated)
        if (institutionStr) {
          const institutions = institutionStr.split(';').map((s: string) => s.trim()).filter(Boolean);
          for (const inst of institutions) {
            const instId = getInstitutionId(inst, country);
            if (instId > 0) {
              insertRetractionInstitution.run(retractionId, instId);
            }
          }
        }

        // Parse reasons (semicolon-separated)
        if (reasonStr) {
          const reasons = reasonStr.split(';').map((s: string) => s.trim()).filter(Boolean);
          for (const reason of reasons) {
            const reasonId = getReasonId(reason);
            if (reasonId > 0) {
              insertRetractionReason.run(retractionId, reasonId);
            }
          }
        }
      }
    });

    parser.on('data', (row: any) => {
      batchRows.push(row);
      rowCount++;

      if (batchRows.length >= BATCH_SIZE) {
        processBatch(batchRows);
        batchRows = [];
        if (rowCount % 5000 === 0) {
          console.log(`  Processed ${rowCount} rows...`);
        }
      }
    });

    parser.on('end', () => {
      if (batchRows.length > 0) {
        processBatch(batchRows);
      }
      console.log(`Ingested ${rowCount} retractions.`);

      // Update retraction counts
      console.log('Updating institution retraction counts...');
      db.exec(`
        UPDATE institutions SET retraction_count = (
          SELECT COUNT(*) FROM retraction_institutions WHERE institution_id = institutions.id
        )
      `);

      // Populate FTS index
      console.log('Building FTS index...');
      db.exec(`
        INSERT INTO institutions_fts(rowid, name, country, city)
        SELECT id, name, country, city FROM institutions
      `);

      const instCount = (db.prepare('SELECT COUNT(*) as c FROM institutions').get() as any).c;
      const retCount = (db.prepare('SELECT COUNT(*) as c FROM retractions').get() as any).c;
      const reasonCount = (db.prepare('SELECT COUNT(*) as c FROM reasons').get() as any).c;

      console.log(`\nSummary:`);
      console.log(`  Retractions: ${retCount}`);
      console.log(`  Institutions: ${instCount}`);
      console.log(`  Reasons: ${reasonCount}`);

      resolve();
    });

    parser.on('error', reject);
  });
}

ingest()
  .then(() => {
    db.close();
    console.log('Done.');
  })
  .catch((err) => {
    console.error('Ingestion failed:', err);
    db.close();
    process.exit(1);
  });
