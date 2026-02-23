/**
 * Find and add missing University of Tabuk retractions
 * 1. Checks known authors from our DB via Crossref
 * 2. Adds confirmed missing retracted papers
 *
 * Run: node scripts/add-missing-tabuk.js
 */
const https = require('https');
const Database = require('better-sqlite3');

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout')), 15000);
    https.get(url, { headers: { 'User-Agent': 'RetractionsExplorer/1.0 (mailto:research@example.com)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        clearTimeout(timeout);
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Parse error: ${e.message}`)); }
      });
    }).on('error', e => { clearTimeout(timeout); reject(e); });
  });
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const db = new Database('./data/retraction-explorer.db');

  // Step 1: Get all existing DOIs
  const existingDois = new Set(
    db.prepare('SELECT doi FROM retractions WHERE doi IS NOT NULL').all()
      .map(r => r.doi?.toLowerCase().replace(/^https?:\/\/doi\.org\//i, '').trim())
      .filter(Boolean)
  );
  console.log(`Existing DOIs in DB: ${existingDois.size}`);

  // Step 2: Get unique author surnames from Tabuk retractions
  const tabukAuthors = db.prepare(`
    SELECT DISTINCT r.author FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = 15
  `).all();

  const surnames = new Set();
  for (const row of tabukAuthors) {
    if (!row.author) continue;
    const authors = row.author.split(';');
    for (const a of authors) {
      const parts = a.trim().split(/\s+/);
      if (parts.length >= 2) {
        const surname = parts[parts.length - 1].trim();
        if (surname.length >= 3 && !surname.match(/^[A-Z]$/)) {
          surnames.add(surname);
        }
      }
    }
  }
  console.log(`Unique author surnames from Tabuk retractions: ${surnames.size}`);

  // Step 3: Known missing papers (manually identified)
  const knownMissing = [
    {
      doi: '10.1109/MIS.2022.3201553',
      title: 'Deep Learning and Smart Contract-Assisted Secure Data Sharing for IoT-Based Intelligent Agriculture',
      journal: 'IEEE Intelligent Systems',
      retraction_date: '3/1/2025 0:00',
      retraction_nature: 'Retraction',
      author: 'Randhir Kumar;Prabhat Kumar;Ahamed Aljuhani;A. K. M. Najmul Islam;Alireza Jolfaei;Sahil Garg',
      subject: 'Computer Science',
      tabuk_author: 'Ahamed Aljuhani',
      institution_name: 'University of Tabuk, Tabuk, Saudi Arabia',
    },
    {
      doi: '10.2516/stet/2024065',
      title: 'Modelling cost-effective of electric vehicles and demand response in smart electrical microgrids',
      journal: 'Science and Technology for Energy Transition',
      retraction_date: '3/14/2025 0:00',
      retraction_nature: 'Retraction',
      author: 'Shaikh Hasibul Majid;Alhussein G. Alkhayer;Shavan Askar;Asha Rajiv;Sandeep Singh;Sarabpreet Kaur;Ashish Singh;Layth Hussein;Yersi S. Romaina;Raul Perz',
      subject: 'Engineering',
      tabuk_author: 'Shaikh Hasibul Majid',
      institution_name: 'Department of Electrical Engineering, University of Tabuk, Tabuk, Saudi Arabia',
    },
    {
      doi: '10.2516/stet/2024079',
      title: 'Energy management of the residential smart microgrid with optimal planning of the energy resources and demand side',
      journal: 'Science and Technology for Energy Transition',
      retraction_date: '3/14/2025 0:00',
      retraction_nature: 'Retraction',
      author: 'Abdeljelil Chammam;Hamzah Ali Alkhazaleh;Farag M. A. Altalbawy;Amit Ved;Ashish Singh;Abhinav Kumar;I.B. Sapaev;Ali Ihsan Alanssari;Munther Kadhim Abosaoda;Y.S. Romaina',
      subject: 'Engineering',
      tabuk_author: 'Farag M. A. Altalbawy',
      institution_name: 'Department of Chemistry, University College of Duba, University of Tabuk',
    },
  ];

  // Step 4: Search Crossref for more missing papers using key authors
  const searchAuthors = [
    'Aljuhani', 'Manimurugan', 'Alwageed', 'Alakeel', 'Bassfar',
    'Alatawi', 'Altalbawy', 'Majid', 'Alharbi',
  ];

  console.log('\n=== Searching Crossref for retracted papers by Tabuk authors ===');
  const foundMissing = [];

  for (const authorName of searchAuthors) {
    console.log(`\nSearching for ${authorName}...`);
    try {
      const data = await fetchJSON(
        `https://api.crossref.org/works?query.author=${authorName}&query.affiliation=Tabuk&rows=100&sort=published&order=desc`
      );
      const items = data.message?.items || [];
      for (const item of items) {
        const doi = (item.DOI || '').toLowerCase();
        const title = (item.title || [''])[0];
        if (!doi) continue;
        if (existingDois.has(doi)) continue;

        // Check if retracted
        const isRetracted = title.toLowerCase().includes('retract') ||
          (item['update-to'] || []).some(u => (u.label || '').toLowerCase().includes('retract'));

        if (isRetracted) {
          // Check if actually affiliated with Tabuk
          const authors = (item.author || []).map(a =>
            `${a.given || ''} ${a.family || ''}`
          );
          const affiliations = (item.author || []).flatMap(a =>
            (a.affiliation || []).map(af => af.name || '')
          );
          const isTabuk = affiliations.some(af => af.toLowerCase().includes('tabuk'));

          if (isTabuk || title.toLowerCase().includes('tabuk')) {
            const tabukAffils = affiliations.filter(af => af.toLowerCase().includes('tabuk'));
            foundMissing.push({
              doi,
              title: title.substring(0, 200),
              journal: item['container-title']?.[0] || '',
              authors: authors.join(';'),
              date: item.published?.['date-parts']?.[0]?.join('-') || '',
              tabuk_affiliations: tabukAffils,
            });
            console.log(`  FOUND MISSING: ${doi}`);
            console.log(`    Title: ${title.substring(0, 100)}`);
          }
        }
      }
      await sleep(300);
    } catch (e) {
      console.log(`  Error: ${e.message}`);
    }
  }

  // Deduplicate
  const allMissing = [...knownMissing];
  const knownDois = new Set(knownMissing.map(m => m.doi.toLowerCase()));
  for (const fm of foundMissing) {
    if (!knownDois.has(fm.doi) && !existingDois.has(fm.doi)) {
      allMissing.push({
        doi: fm.doi,
        title: fm.title,
        journal: fm.journal,
        retraction_date: fm.date ? `${fm.date.split('-')[1] || 1}/${fm.date.split('-')[2] || 1}/${fm.date.split('-')[0]} 0:00` : '',
        retraction_nature: 'Retraction',
        author: fm.authors,
        subject: '',
        tabuk_author: '',
        institution_name: fm.tabuk_affiliations[0] || 'University of Tabuk',
      });
      knownDois.add(fm.doi);
    }
  }

  console.log(`\n\n=== TOTAL MISSING PAPERS: ${allMissing.length} ===\n`);
  allMissing.forEach((m, i) => {
    console.log(`${i + 1}. ${m.doi}`);
    console.log(`   Title: ${m.title}`);
    console.log(`   Journal: ${m.journal}`);
    console.log(`   Date: ${m.retraction_date}`);
    console.log(`   Authors: ${m.author?.substring(0, 100)}`);
    console.log(`   Tabuk affiliation: ${m.institution_name}`);
    console.log('');
  });

  // Step 5: Add missing papers to the database
  console.log('=== ADDING MISSING PAPERS TO DATABASE ===\n');

  const insertRetraction = db.prepare(`
    INSERT INTO retractions (title, journal, retraction_date, doi, retraction_nature, author, subject)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const findInstitution = db.prepare(`SELECT id FROM institutions WHERE name = ?`);
  const insertInstitution = db.prepare(`INSERT INTO institutions (name, country, country_code) VALUES (?, 'Saudi Arabia', 'SA')`);
  const insertRetractionInst = db.prepare(`INSERT OR IGNORE INTO retraction_institutions (retraction_id, institution_id) VALUES (?, ?)`);
  const findUniInst = db.prepare(`SELECT 1 FROM university_institutions WHERE university_id = 15 AND institution_id = ?`);
  const insertUniInst = db.prepare(`INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (15, ?)`);

  let added = 0;
  for (const m of allMissing) {
    // Check if DOI already exists (double-check)
    const exists = db.prepare('SELECT id FROM retractions WHERE doi = ?').get(m.doi);
    if (exists) {
      console.log(`  SKIP (already exists): ${m.doi}`);
      continue;
    }

    // Insert retraction
    const result = insertRetraction.run(
      m.title, m.journal, m.retraction_date, m.doi, m.retraction_nature, m.author, m.subject
    );
    const retractionId = result.lastInsertRowid;
    console.log(`  ADDED retraction #${retractionId}: ${m.doi}`);

    // Find or create institution
    let inst = findInstitution.get(m.institution_name);
    if (!inst) {
      const instResult = insertInstitution.run(m.institution_name);
      inst = { id: instResult.lastInsertRowid };
      console.log(`    Created institution #${inst.id}: ${m.institution_name}`);
    }

    // Link retraction to institution
    insertRetractionInst.run(retractionId, inst.id);

    // Link institution to University of Tabuk if not already
    if (!findUniInst.get(inst.id)) {
      insertUniInst.run(inst.id);
      console.log(`    Linked institution #${inst.id} to University of Tabuk`);
    }

    added++;
  }

  // Step 6: Update retraction count
  if (added > 0) {
    const newCount = db.prepare(`
      SELECT COUNT(DISTINCT ri.retraction_id) as c
      FROM retraction_institutions ri
      JOIN university_institutions ui ON ui.institution_id = ri.institution_id
      WHERE ui.university_id = 15
    `).get();
    db.prepare('UPDATE universities SET retraction_count = ? WHERE id = 15').run(newCount.c);
    console.log(`\nUpdated University of Tabuk retraction count: ${newCount.c}`);
  }

  console.log(`\nDone! Added ${added} new retractions.`);
  db.close();
}

main().catch(console.error);
