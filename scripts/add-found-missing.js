/**
 * Add all missing Tabuk retractions found by deep search
 */
const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db');

const missingPapers = [
  {
    doi: '10.1039/d4ma90118e',
    title: 'Eco-friendly repurposing of by-pass waste for optics and radiation protection: addressing hazardous material challenges',
    journal: 'Materials Advances',
    retraction_date: '1/1/2024 0:00',
    retraction_nature: 'Retraction',
    author: 'Hesham M. H. Zakaly;H. Hashim;Shams A. M. Issa;Moustafa A. Darwish;Fatma M. Obiedallah;M. S. I. Koubisy;H. A. Saudi',
    subject: 'Physics',
    institution_name: 'Physics Department, Faculty of Science, University of Tabuk, Tabuk 71451, Saudi Arabia',
  },
  {
    doi: '10.1109/icacite60783.2024.10616932',
    title: 'Classification & Detection of Epilepsy Using IEEG Application',
    journal: '2024 4th International Conference on Advance Computing and Innovative Technologies in Engineering (ICACITE)',
    retraction_date: '5/14/2024 0:00',
    retraction_nature: 'Retraction',
    author: 'R. Kishore Kanna;Kapil Joshi;Kamreed Udham Singh;Ambali Pacholi;Mathar Mohideen Nagoor Thangam;X.S. Blessing NimaSajai',
    subject: 'Computer Science',
    institution_name: 'Faculty of Applied Medical Sciences, University of Tabuk, Department of Nursing, Saudi Arabia',
  },
  {
    doi: '10.1039/d5ra90034d',
    title: 'High performance flexible supercapacitors based on secondary doped PEDOT-PSS-graphene nanocomposite films for large area solid state devices',
    journal: 'RSC Advances',
    retraction_date: '1/1/2025 0:00',
    retraction_nature: 'Retraction',
    author: 'Syed Khasim;Apsar Pasha;Nacer Badi;Mohana Lakshmi;Yogendra Kumar Mishra',
    subject: 'Physics',
    institution_name: 'Department of Physics, Faculty of Science, University of Tabuk, Tabuk, 71491, Kingdom of Saudi Arabia',
  },
  {
    doi: '10.1039/d5ra90001h',
    title: 'Design and development of highly sensitive PEDOT-PSS/AuNP hybrid nanocomposite-based sensor towards room temperature detection of greenhouse gases',
    journal: 'RSC Advances',
    retraction_date: '1/1/2025 0:00',
    retraction_nature: 'Retraction',
    author: 'Syed Khasim;Apsar Pasha;Nacer Badi;Adnen Ltaief;S. A. Al-Ghamdi;Chellasamy Panneerselvam',
    subject: 'Physics',
    institution_name: 'Department of Physics, Faculty of Science, University of Tabuk, Tabuk-71491, Kingdom of Saudi Arabia',
  },
  {
    doi: '10.3934/math.20231157',
    title: 'Identifications of the coefficients of the Taylor expansion (second order) of periodic non-collision solutions for the perturbed planar Kepler problem',
    journal: 'AIMS Mathematics',
    retraction_date: '1/1/2023 0:00',
    retraction_nature: 'Retraction',
    author: 'Riadh Chteoui',
    subject: 'Mathematics',
    institution_name: 'Department of Mathematics, Faculty of Sciences, University of Tabuk, Saudi Arabia',
  },
  {
    doi: '10.1109/iccit-144147971.2020.9213783',
    title: 'Improved ML Models on Feature Extraction in HSI',
    journal: '2020 International Conference on Computing and Information Technology (ICCIT-1441)',
    retraction_date: '9/9/2020 0:00',
    retraction_nature: 'Retraction',
    author: 'C. Narmatha;M. Sivaram;P. Manimegalai;Ravi Samikannu;Pallavi Murghai Goel;Juveriya Khan',
    subject: 'Computer Science',
    institution_name: 'University of Tabuk, Faculty of Computers and Information Technology, Department of Computer Engineering, Saudi Arabia',
  },
  {
    doi: '10.2174/0118715206262307231122104748',
    title: 'Anti-proliferative, Morphological and Molecular Docking Studies of New Thiophene Derivatives and their Strategy in Ionic Liquids Immobilized on Silica',
    journal: 'Anti-Cancer Agents in Medicinal Chemistry',
    retraction_date: '5/1/2024 0:00',
    retraction_nature: 'Retraction',
    author: 'Rafat M. Mohareb;Sayeed Mukhtar;Humaira Parveen;Mahmoud A. Abdelaziz;Ensaf S. Alwan',
    subject: 'Chemistry',
    institution_name: 'Department of Chemistry, Faculty of Science, University of Tabuk, Tabuk, 71491, Kingdom of Saudi Arabia',
  },
];

// Also add retraction notices (they're separate DOIs pointing to the same content)
const retractionNotices = [
  {
    doi: '10.1109/icacite60783.2024.11269085',
    title: 'Retraction Notice: Classification & Detection of Epilepsy Using IEEG Application',
    journal: '2024 4th International Conference on Advance Computing and Innovative Technologies in Engineering (ICACITE)',
    retraction_date: '5/14/2024 0:00',
    retraction_nature: 'Retraction Notice',
    author: 'R. Kishore Kanna;Kapil Joshi;Kamreed Udham Singh;Ambali Pacholi;Mathar Mohideen Nagoor Thangam;X.S. Blessing NimaSajai',
    subject: 'Computer Science',
    institution_name: 'Faculty of Applied Medical Sciences, University of Tabuk, Department of Nursing, Saudi Arabia',
  },
  {
    doi: '10.1109/iccit-144147971.2020.10702852',
    title: 'Retraction Notice: Improved ML Models on Feature Extraction in HSI',
    journal: '2020 International Conference on Computing and Information Technology (ICCIT-1441)',
    retraction_date: '9/9/2020 0:00',
    retraction_nature: 'Retraction Notice',
    author: 'C. Narmatha;M. Sivaram;P. Manimegalai;Ravi Samikannu;Pallavi Murghai Goel;Juveriya Khan',
    subject: 'Computer Science',
    institution_name: 'University of Tabuk, Faculty of Computers and Information Technology, Department of Computer Engineering, Saudi Arabia',
  },
  {
    doi: '10.2174/1871520625999250311114343',
    title: 'Retraction Notice: Anti-proliferative, Morphological and Molecular Docking Studies of New Thiophene Derivatives',
    journal: 'Anti-Cancer Agents in Medicinal Chemistry',
    retraction_date: '10/1/2025 0:00',
    retraction_nature: 'Retraction Notice',
    author: 'Rafat M. Mohareb;Sayeed Mukhtar;Humaira Parveen;Mahmoud A. Abdelaziz;Ensaf S. Alwan',
    subject: 'Chemistry',
    institution_name: 'Department of Chemistry, Faculty of Science, University of Tabuk, Tabuk, 71491, Kingdom of Saudi Arabia',
  },
];

// Note: Skip antibiotics paper (10.3390/antibiotics14010084) as it's from Nahdi Pharmacy company, not a university department

const allPapers = [...missingPapers, ...retractionNotices];

const insertRetraction = db.prepare(`
  INSERT INTO retractions (title, journal, retraction_date, doi, retraction_nature, author, subject)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const findInstitution = db.prepare('SELECT id FROM institutions WHERE name = ?');
const insertInstitution = db.prepare("INSERT INTO institutions (name, country, country_code) VALUES (?, 'Saudi Arabia', 'SA')");
const insertRetractionInst = db.prepare('INSERT OR IGNORE INTO retraction_institutions (retraction_id, institution_id) VALUES (?, ?)');
const findUniInst = db.prepare('SELECT 1 FROM university_institutions WHERE university_id = 15 AND institution_id = ?');
const insertUniInst = db.prepare('INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (15, ?)');

let added = 0;
for (const p of allPapers) {
  const exists = db.prepare('SELECT id FROM retractions WHERE doi = ? OR doi = ?').get(p.doi, p.doi.toLowerCase());
  if (exists) {
    console.log(`SKIP (exists): ${p.doi}`);
    continue;
  }

  const result = insertRetraction.run(p.title, p.journal, p.retraction_date, p.doi, p.retraction_nature, p.author, p.subject);
  const retractionId = result.lastInsertRowid;

  // Find or create institution
  let inst = findInstitution.get(p.institution_name);
  if (!inst) {
    const instResult = insertInstitution.run(p.institution_name);
    inst = { id: instResult.lastInsertRowid };
    console.log(`  Created institution #${inst.id}: ${p.institution_name}`);
  }

  insertRetractionInst.run(retractionId, inst.id);

  if (!findUniInst.get(inst.id)) {
    insertUniInst.run(inst.id);
    console.log(`  Linked inst #${inst.id} to University of Tabuk`);
  }

  console.log(`ADDED #${retractionId}: ${p.doi} | ${p.title.substring(0, 60)}`);
  added++;
}

// Update count
const count = db.prepare(`
  SELECT COUNT(DISTINCT ri.retraction_id) as c
  FROM retraction_institutions ri
  JOIN university_institutions ui ON ui.institution_id = ri.institution_id
  WHERE ui.university_id = 15
`).get();
db.prepare('UPDATE universities SET retraction_count = ? WHERE id = 15').run(count.c);
console.log(`\nUpdated University of Tabuk retraction count: ${count.c} (was 85)`);
console.log(`Added ${added} new retractions`);

db.close();
