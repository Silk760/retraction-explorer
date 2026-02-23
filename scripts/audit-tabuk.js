const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db', {readonly:true});

// 1. Find University of Tabuk in universities table
const tabuk = db.prepare("SELECT * FROM universities WHERE name LIKE '%Tabuk%'").all();
console.log('=== University of Tabuk in universities table ===');
tabuk.forEach(u => console.log(`  id=${u.id} | ${u.name} | ${u.city} | count=${u.retraction_count}`));

const tabukId = tabuk[0]?.id;

// 2. Which institutions are mapped to Tabuk?
console.log('\n=== Mapped sub-institutions ===');
const mapped = db.prepare(`
  SELECT i.id, i.name, i.retraction_count
  FROM institutions i
  JOIN university_institutions ui ON ui.institution_id = i.id
  WHERE ui.university_id = ?
  ORDER BY i.retraction_count DESC
`).all(tabukId);
mapped.forEach(i => console.log(`  [${i.id}] ${i.retraction_count} | ${i.name}`));
console.log(`  Total mapped: ${mapped.length} sub-institutions`);

// 3. Count distinct retractions via mapping
const mappedRetractions = db.prepare(`
  SELECT COUNT(DISTINCT ri.retraction_id) as c
  FROM university_institutions ui
  JOIN retraction_institutions ri ON ri.institution_id = ui.institution_id
  WHERE ui.university_id = ?
`).get(tabukId);
console.log(`  Distinct retractions via mapping: ${mappedRetractions.c}`);

// 4. Find ALL institutions containing "Tabuk" in name
console.log('\n=== ALL institutions with "Tabuk" in name ===');
const allTabuk = db.prepare(`
  SELECT i.id, i.name, i.retraction_count, i.country
  FROM institutions i
  WHERE i.name LIKE '%Tabuk%' AND i.retraction_count > 0
  ORDER BY i.retraction_count DESC
`).all();
allTabuk.forEach(i => console.log(`  [${i.id}] ${i.retraction_count} | ${i.name}`));
console.log(`  Total: ${allTabuk.length}`);

// 5. Find ALL institutions with "Tabuk" NOT in mapping
console.log('\n=== Tabuk institutions NOT in mapping ===');
const unmapped = db.prepare(`
  SELECT i.id, i.name, i.retraction_count
  FROM institutions i
  WHERE i.name LIKE '%Tabuk%' AND i.retraction_count > 0
  AND i.id NOT IN (SELECT institution_id FROM university_institutions WHERE university_id = ?)
  ORDER BY i.retraction_count DESC
`).all(tabukId);
unmapped.forEach(i => console.log(`  [${i.id}] ${i.retraction_count} | ${i.name}`));

// 6. Find institutions with FCIT or "Computing" or "Computer" or "Information Technology"
console.log('\n=== Institutions with FCIT/Computing/Computer/IT in name (possibly Tabuk) ===');
const fcit = db.prepare(`
  SELECT i.id, i.name, i.retraction_count, i.country
  FROM institutions i
  WHERE (i.name LIKE '%Tabuk%' OR i.name LIKE '%FCIT%')
  AND (i.name LIKE '%Comput%' OR i.name LIKE '%Information%' OR i.name LIKE '%FCIT%')
  AND i.retraction_count > 0
  ORDER BY i.retraction_count DESC
`).all();
fcit.forEach(i => console.log(`  [${i.id}] ${i.retraction_count} | ${i.name}`));

// 7. ALL retractions from Tabuk with full details
console.log('\n=== ALL retractions from mapped Tabuk institutions ===');
const retractions = db.prepare(`
  SELECT DISTINCT r.id, r.title, r.author, r.journal, r.retraction_date, r.doi, r.subject
  FROM retractions r
  JOIN retraction_institutions ri ON ri.retraction_id = r.id
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  WHERE ui.university_id = ?
  ORDER BY r.retraction_date DESC
`).all(tabukId);
retractions.forEach((r, i) => {
  const reasons = db.prepare(`
    SELECT rea.name FROM retraction_reasons rr JOIN reasons rea ON rea.id = rr.reason_id WHERE rr.retraction_id = ?
  `).all(r.id).map(x => x.name);
  const insts = db.prepare(`
    SELECT i.name FROM institutions i JOIN retraction_institutions ri ON ri.institution_id = i.id WHERE ri.retraction_id = ?
  `).all(r.id).map(x => x.name);
  console.log(`\n  ${i+1}. [${r.retraction_date}] ${r.title?.substring(0, 80)}`);
  console.log(`     Author: ${r.author?.substring(0, 100)}`);
  console.log(`     Journal: ${r.journal} | DOI: ${r.doi}`);
  console.log(`     Reasons: ${reasons.join(', ')}`);
  console.log(`     Institutions: ${insts.join(' | ')}`);
});

console.log(`\n\nTotal Tabuk retractions: ${retractions.length}`);
db.close();
