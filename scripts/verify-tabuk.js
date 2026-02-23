const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db', { readonly: true });

const count = db.prepare('SELECT retraction_count FROM universities WHERE id = 15').get();
console.log('University of Tabuk retraction count:', count.retraction_count);

// Verify FCIT papers
const fcit = db.prepare(`
  SELECT DISTINCT r.id, r.doi, r.title, r.author, r.retraction_date
  FROM retractions r
  JOIN retraction_institutions ri ON ri.retraction_id = r.id
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  JOIN institutions i ON i.id = ri.institution_id
  WHERE ui.university_id = 15
    AND (i.name LIKE '%Computer%' OR i.name LIKE '%Information Technology%'
         OR i.name LIKE '%FCIT%' OR i.name LIKE '%Computer Engineering%')
  ORDER BY r.retraction_date DESC
`).all();

console.log('\nFCIT/CS/IT/CE retractions:', fcit.length);
fcit.forEach((r, i) => {
  console.log(`${i + 1}. [${r.retraction_date}] ${r.doi}`);
  console.log(`   ${(r.title || '').substring(0, 80)}`);
  console.log(`   Authors: ${(r.author || '').substring(0, 80)}`);
});

// Also check the IEEE paper is there
console.log('\n=== Verify IEEE MIS paper ===');
const ieee = db.prepare("SELECT id, doi, title FROM retractions WHERE doi LIKE '%10.1109/MIS%'").all();
ieee.forEach(r => console.log(`  ${r.id}: ${r.doi} | ${r.title?.substring(0, 60)}`));

// Check if it's linked to Tabuk
for (const r of ieee) {
  const linked = db.prepare(`
    SELECT 1 FROM retraction_institutions ri
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ri.retraction_id = ? AND ui.university_id = 15
  `).get(r.id);
  console.log(`  Paper ${r.id} linked to Tabuk:`, linked ? 'YES' : 'NO');
}

db.close();
