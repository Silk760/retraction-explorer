const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db', { readonly: true });

// 1. All retractions from ANY Tabuk institution
console.log('=== All retractions from ANY institution with "Tabuk" in name ===');
const allTabuk = db.prepare(`
  SELECT DISTINCT r.id, r.doi, r.retraction_date, r.title
  FROM retractions r
  JOIN retraction_institutions ri ON ri.retraction_id = r.id
  JOIN institutions i ON i.id = ri.institution_id
  WHERE i.name LIKE '%Tabuk%'
  ORDER BY r.retraction_date DESC
`).all();
console.log('Total:', allTabuk.length);

// 2. Retractions mapped via university_institutions
const mapped = new Set(db.prepare(`
  SELECT DISTINCT ri.retraction_id as id
  FROM retraction_institutions ri
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  WHERE ui.university_id = 15
`).all().map(r => r.id));
console.log('Mapped to university:', mapped.size);

// 3. Find unmapped
const unmapped = allTabuk.filter(r => !mapped.has(r.id));
console.log('Unmapped:', unmapped.length);
unmapped.forEach(r => {
  const insts = db.prepare(`
    SELECT i.id, i.name FROM institutions i
    JOIN retraction_institutions ri ON ri.institution_id = i.id
    WHERE ri.retraction_id = ? AND i.name LIKE '%Tabuk%'
  `).all(r.id);
  console.log(`  ${r.doi} | ${r.retraction_date}`);
  insts.forEach(i => console.log(`    inst_id: ${i.id} | ${i.name}`));
});

// 4. Check CSV download date (latest entry)
console.log('\n=== Database date range ===');
const dateRange = db.prepare(`
  SELECT MIN(retraction_date) as earliest, MAX(retraction_date) as latest
  FROM retractions
  WHERE retraction_date IS NOT NULL AND retraction_date != ''
`).get();
console.log('Earliest:', dateRange.earliest);
console.log('Latest:', dateRange.latest);

// 5. Search for "Ahamed Aljuhani" specifically
console.log('\n=== Search for Ahamed Aljuhani ===');
const aljuhani = db.prepare(`
  SELECT DISTINCT r.id, r.doi, r.title, r.author, r.retraction_date
  FROM retractions r WHERE r.author LIKE '%Aljuhani%'
`).all();
console.log('Found:', aljuhani.length);
aljuhani.forEach(r => {
  console.log(`  ${r.doi} | ${r.author?.substring(0, 80)}`);
});

// 6. Check for the IEEE paper specifically
console.log('\n=== Search for IEEE MIS paper ===');
const ieee1 = db.prepare(`SELECT * FROM retractions WHERE doi LIKE '%10.1109%'`).all();
console.log('All IEEE retractions in DB:', ieee1.length);
const ieeeTabuk = ieee1.filter(r => {
  const insts = db.prepare(`
    SELECT i.name FROM institutions i
    JOIN retraction_institutions ri ON ri.institution_id = i.id
    WHERE ri.retraction_id = ?
  `).all(r.id).map(i => i.name);
  return insts.some(n => n.toLowerCase().includes('tabuk'));
});
console.log('IEEE retractions from Tabuk:', ieeeTabuk.length);
ieeeTabuk.forEach(r => {
  console.log(`  ${r.doi} | ${r.title?.substring(0, 80)}`);
});

// 7. Search broadly for anything that might reference Tabuk but isn't mapped
console.log('\n=== Retractions with "Tabuk" in author field but no Tabuk institution link ===');
const authorTabuk = db.prepare(`
  SELECT r.id, r.doi, r.title, r.author, r.retraction_date
  FROM retractions r
  WHERE r.author LIKE '%Tabuk%' OR r.title LIKE '%Tabuk%'
`).all();
console.log('Found:', authorTabuk.length);
authorTabuk.forEach(r => console.log(`  ${r.doi} | ${r.title?.substring(0, 80)}`));

db.close();
