const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db');

const dois = ['10.2516/stet/2024065', '10.2516/stet/2024079'];
for (const doi of dois) {
  const r = db.prepare('SELECT id, title, author FROM retractions WHERE doi = ?').get(doi);
  if (!r) { console.log(doi + ': NOT FOUND'); continue; }
  console.log(doi + ': id=' + r.id);
  console.log('  Title: ' + (r.title || '').substring(0, 80));
  const insts = db.prepare(`
    SELECT i.id, i.name FROM institutions i
    JOIN retraction_institutions ri ON ri.institution_id = i.id
    WHERE ri.retraction_id = ?
  `).all(r.id);
  console.log('  Institutions (' + insts.length + '):');
  insts.forEach(i => {
    const linked = db.prepare('SELECT 1 FROM university_institutions WHERE institution_id = ? AND university_id = 15').get(i.id);
    console.log('    ' + i.id + ': ' + i.name + (linked ? ' [LINKED]' : ''));
  });

  // Find Tabuk-related institution
  const tabukInst = insts.find(i => i.name.toLowerCase().includes('tabuk'));
  if (tabukInst) {
    const linked = db.prepare('SELECT 1 FROM university_institutions WHERE institution_id = ? AND university_id = 15').get(tabukInst.id);
    if (!linked) {
      db.prepare('INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (15, ?)').run(tabukInst.id);
      console.log('  >>> FIXED: Linked institution ' + tabukInst.id + ' to University of Tabuk');
    } else {
      console.log('  >>> Already linked');
    }
  } else {
    // Create Tabuk institution from what we know
    console.log('  >>> No Tabuk institution found in retraction_institutions');
    // Check the paper authors for Tabuk affiliation and create institution
    if (doi === '10.2516/stet/2024065') {
      const instName = 'Department of Electrical Engineering, University of Tabuk, Tabuk, Saudi Arabia';
      let inst = db.prepare('SELECT id FROM institutions WHERE name = ?').get(instName);
      if (!inst) {
        const res = db.prepare("INSERT INTO institutions (name, country, country_code) VALUES (?, 'Saudi Arabia', 'SA')").run(instName);
        inst = { id: res.lastInsertRowid };
        console.log('  Created institution: ' + inst.id);
      }
      db.prepare('INSERT OR IGNORE INTO retraction_institutions (retraction_id, institution_id) VALUES (?, ?)').run(r.id, inst.id);
      db.prepare('INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (15, ?)').run(inst.id);
      console.log('  >>> FIXED: Created and linked institution');
    }
    if (doi === '10.2516/stet/2024079') {
      const instName = 'Department of Chemistry, University College of Duba, University of Tabuk';
      let inst = db.prepare('SELECT id FROM institutions WHERE name = ?').get(instName);
      if (!inst) {
        const res = db.prepare("INSERT INTO institutions (name, country, country_code) VALUES (?, 'Saudi Arabia', 'SA')").run(instName);
        inst = { id: res.lastInsertRowid };
        console.log('  Created institution: ' + inst.id);
      }
      db.prepare('INSERT OR IGNORE INTO retraction_institutions (retraction_id, institution_id) VALUES (?, ?)').run(r.id, inst.id);
      db.prepare('INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (15, ?)').run(inst.id);
      console.log('  >>> FIXED: Created and linked institution');
    }
  }
  console.log('');
}

// Update count
const count = db.prepare(`
  SELECT COUNT(DISTINCT ri.retraction_id) as c
  FROM retraction_institutions ri
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  WHERE ui.university_id = 15
`).get();
db.prepare('UPDATE universities SET retraction_count = ? WHERE id = 15').run(count.c);
console.log('Updated University of Tabuk count:', count.c);

db.close();
