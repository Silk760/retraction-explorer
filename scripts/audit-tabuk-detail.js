const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db', {readonly:true});

const tabukId = 15;

// 1. Fix: add unmapped institution 63586
console.log('=== Unmapped institution 63586 should be added ===');
const inst63586 = db.prepare("SELECT * FROM institutions WHERE id = 63586").get();
console.log(`  ${inst63586?.name}`);

// 2. FCIT-specific retractions
console.log('\n=== FCIT / Computer Science retractions from Tabuk ===');
const fcitRetractions = db.prepare(`
  SELECT DISTINCT r.id, r.title, r.author, r.journal, r.retraction_date, r.doi
  FROM retractions r
  JOIN retraction_institutions ri ON ri.retraction_id = r.id
  JOIN institutions i ON i.id = ri.institution_id
  WHERE i.name LIKE '%Tabuk%'
    AND (i.name LIKE '%Comput%' OR i.name LIKE '%Information%' OR i.name LIKE '%FCIT%')
  ORDER BY r.retraction_date DESC
`).all();
fcitRetractions.forEach((r, i) => {
  const insts = db.prepare(`
    SELECT i.name FROM institutions i JOIN retraction_institutions ri ON ri.institution_id = i.id WHERE ri.retraction_id = ?
  `).all(r.id).map(x => x.name);
  const tabukInsts = insts.filter(n => n.toLowerCase().includes('tabuk'));
  console.log(`\n  ${i+1}. [${r.retraction_date}] ${r.title?.substring(0, 100)}`);
  console.log(`     Author: ${r.author}`);
  console.log(`     DOI: ${r.doi}`);
  console.log(`     Tabuk depts: ${tabukInsts.join(' | ')}`);
});
console.log(`\nTotal FCIT/CS retractions from Tabuk: ${fcitRetractions.length}`);

// 3. ALL 82 retractions with authors
console.log('\n\n=== FULL LIST: All 82 Tabuk retractions with authors ===');
const all = db.prepare(`
  SELECT DISTINCT r.id, r.title, r.author, r.journal, r.retraction_date, r.doi, r.subject
  FROM retractions r
  JOIN retraction_institutions ri ON ri.retraction_id = r.id
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  WHERE ui.university_id = ?
  ORDER BY r.retraction_date DESC
`).all(tabukId);
all.forEach((r, i) => {
  // Get Tabuk-specific institutions
  const tabukDepts = db.prepare(`
    SELECT i.name FROM institutions i
    JOIN retraction_institutions ri ON ri.institution_id = i.id
    WHERE ri.retraction_id = ? AND i.name LIKE '%Tabuk%'
  `).all(r.id).map(x => x.name);
  console.log(`${i+1}. [${r.retraction_date}] ${r.doi}`);
  console.log(`   Title: ${r.title?.substring(0, 120)}`);
  console.log(`   Author: ${r.author}`);
  console.log(`   Department: ${tabukDepts.join(' | ')}`);
  console.log('');
});

db.close();
