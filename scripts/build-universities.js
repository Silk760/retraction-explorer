const Database = require('better-sqlite3');
const db = new Database('./data/retraction-explorer.db');

// Known Saudi universities with name patterns to match (case-insensitive)
// Format: [canonical name, city, lat, lng, [...patterns]]
const SAUDI_UNIVERSITIES = [
  ['King Saud University', 'Riyadh', 24.7136, 46.6753, ['King Saud University', 'King Saudi University']],
  ['King Abdulaziz University', 'Jeddah', 21.4858, 39.1925, ['King Abdulaziz University', 'King Abdul-Aziz University', 'King Abdualaziz University', 'King Abdul Aziz University']],
  ['King Fahd University of Petroleum and Minerals', 'Dhahran', 26.3073, 50.1389, ['King Fahd University of Petroleum', 'KFUPM']],
  ['King Khalid University', 'Abha', 18.2164, 42.5053, ['King Khalid University']],
  ['King Faisal University', 'Al-Ahsa', 25.3474, 49.5876, ['King Faisal University', 'King Faisal Uneversity']],
  ['King Saud bin Abdulaziz University for Health Sciences', 'Riyadh', 24.7493, 46.8556, ['King Saud bin Abdulaziz University', 'King Saud Bin Abdulaziz University', 'KSAU-HS']],
  ['Imam Abdulrahman Bin Faisal University', 'Dammam', 26.3927, 49.9777, ['Imam Abdulrahman Bin Faisal University', 'University of Dammam', 'Dammam University']],
  ['Imam Mohammad Ibn Saud Islamic University', 'Riyadh', 24.8061, 46.7007, ['Imam Mohammad Ibn Saud Islamic University', 'Imam Muhammad Ibn Saud', 'Imam Mohammed Ibn Saud']],
  ['Taif University', 'Taif', 21.2854, 40.4267, ['Taif University', 'Taif Universty']],
  ['Umm Al-Qura University', 'Mecca', 21.3891, 39.8579, ['Umm Al-Qura University', 'Umm Al Qura University', 'Umm al-Qura']],
  ['Qassim University', 'Buraydah', 26.3489, 43.7668, ['Qassim University']],
  ['Prince Sattam bin Abdulaziz University', 'Al Kharj', 24.1502, 47.3066, ['Prince Sattam bin Abdulaziz University', 'Prince Sattam Bin Abdulaziz University', 'Prince Sattam Bin Abdul Aziz University']],
  ['Princess Nourah bint Abdulrahman University', 'Riyadh', 24.8476, 46.7236, ['Princess Nourah bint Abdulrahman University', 'Princess Nourah Bint Abdulrahman University', 'Princess Nourah Bint Abdul Rahman University', 'Princess Nora bint', 'Princess Noura bint']],
  ['Northern Border University', 'Arar', 30.9753, 41.0188, ['Northern Border University']],
  ['University of Tabuk', 'Tabuk', 28.3835, 36.5662, ['University of Tabuk', 'Tabuk University']],
  ['Jazan University', 'Jazan', 16.8864, 42.5717, ['Jazan University', 'Jizan University']],
  ['Najran University', 'Najran', 17.4914, 44.1322, ['Najran University']],
  ['University of Ha\'il', 'Ha\'il', 27.5219, 41.6903, ['University of Ha\'il', 'University of Hail', 'Hail University', 'Ha\'il University']],
  ['Jouf University', 'Sakaka', 29.9539, 40.2042, ['Jouf University', 'Al Jouf University', 'Al-Jouf University']],
  ['Majmaah University', 'Al Majmaah', 25.8833, 45.3500, ['Majmaah University', 'Almajmaah University']],
  ['Shaqra University', 'Shaqra', 25.2381, 45.2414, ['Shaqra University']],
  ['University of Bisha', 'Bisha', 20.0000, 42.6000, ['University of Bisha', 'Bisha University']],
  ['Al-Baha University', 'Al-Baha', 20.0000, 41.4667, ['Al-Baha University', 'Baha University', 'Albaha University']],
  ['Saudi Electronic University', 'Riyadh', 24.7274, 46.6636, ['Saudi Electronic University']],
  ['Taibah University', 'Medina', 24.4686, 39.6142, ['Taibah University']],
  ['University of Jeddah', 'Jeddah', 21.5169, 39.2192, ['University of Jeddah', 'Jeddah University']],
  ['Prince Sultan University', 'Riyadh', 24.6732, 46.6881, ['Prince Sultan University']],
  ['Alfaisal University', 'Riyadh', 24.6747, 46.6987, ['Alfaisal University', 'Al Faisal University']],
  ['Dar Al Uloom University', 'Riyadh', 24.7982, 46.6349, ['Dar Al Uloom University', 'Dar Al-Uloom University']],
  ['AlMaarefa University', 'Riyadh', 24.7734, 46.5877, ['AlMaarefa University', 'Al Maarefa University', 'Almaarefa University', 'Almmarefa University']],
  ['Batterjee Medical College', 'Jeddah', 21.5074, 39.1568, ['Batterjee Medical College']],
  ['Ibn Sina National College for Medical Studies', 'Jeddah', 21.5000, 39.1900, ['Ibn Sina National College', 'Ibnsina National College']],
  ['Vision Colleges', 'Riyadh', 24.7200, 46.6700, ['Vision College']],
  ['Mustaqbal University', 'Buraydah', 26.3258, 43.9721, ['Mustaqbal University']],
  ['University of Business and Technology', 'Jeddah', 21.6225, 39.1123, ['University of Business and Technology']],
  ['Effat University', 'Jeddah', 21.5400, 39.1600, ['Effat University']],
  ['King Abdullah University of Science and Technology', 'Thuwal', 22.3095, 39.1044, ['King Abdullah University of Science', 'KAUST']],
  ['Sulaiman Al Rajhi University', 'Al Bukayriyah', 26.1500, 43.6600, ['Sulaiman Al Rajhi']],
  ['Fahad Bin Sultan University', 'Tabuk', 28.3950, 36.5560, ['Fahad Bin Sultan University']],
  ['Riyadh Elm University', 'Riyadh', 24.7200, 46.6400, ['Riyadh Elm University']],
  ['University of Hafr Al-Batin', 'Hafr Al-Batin', 28.4346, 45.9712, ['University of Hafr Al-Batin', 'University of Hafer Al-Baten', 'Hafr Al-Batin University']],
  ['Naif Arab University for Security Sciences', 'Riyadh', 24.6600, 46.7100, ['Naif University', 'Naif Arab University', 'Naif Universsity']],
  ['Arab Open University', 'Riyadh', 24.7326, 46.6580, ['Arab Open University']],
  ['Fakeeh College for Medical Sciences', 'Jeddah', 21.5100, 39.1600, ['Fakeeh College']],
  ['Al-Rayan Colleges', 'Medina', 24.4700, 39.6100, ['Al-Rayan College', 'Al Rayan College']],
  ['King Abdullah International Medical Research Center', 'Riyadh', 24.7500, 46.8500, ['King Abdullah International Medical Research']],
  ['King Faisal Specialist Hospital and Research Centre', 'Riyadh', 24.6700, 46.6800, ['King Faisal Specialist Hospital']],
  ['King Abdulaziz City for Science and Technology', 'Riyadh', 24.7100, 46.6700, ['King Abdulaziz City for Science', 'KACST']],
];

console.log('=== Building Saudi Universities Table ===\n');

// Step 1: Create universities table
db.exec(`
  DROP TABLE IF EXISTS university_institutions;
  DROP TABLE IF EXISTS universities_fts;
  DROP TABLE IF EXISTS universities;
  CREATE TABLE universities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    city TEXT,
    lat REAL,
    lng REAL,
    country TEXT DEFAULT 'Saudi Arabia',
    country_code TEXT DEFAULT 'SA',
    retraction_count INTEGER DEFAULT 0
  );
  CREATE TABLE university_institutions (
    university_id INTEGER NOT NULL,
    institution_id INTEGER NOT NULL,
    PRIMARY KEY (university_id, institution_id),
    FOREIGN KEY (university_id) REFERENCES universities(id),
    FOREIGN KEY (institution_id) REFERENCES institutions(id)
  );
`);

// Step 2: Insert universities
const insertUni = db.prepare('INSERT INTO universities (name, city, lat, lng) VALUES (?, ?, ?, ?)');
const uniIds = {};
const uniPatterns = {};
for (const [name, city, lat, lng, patterns] of SAUDI_UNIVERSITIES) {
  const info = insertUni.run(name, city, lat, lng);
  uniIds[name] = info.lastInsertRowid;
  uniPatterns[name] = patterns.map(p => p.toLowerCase());
}
console.log(`Inserted ${SAUDI_UNIVERSITIES.length} universities`);

// Step 3: Get ALL institutions that have at least one retraction linked to a Saudi institution
// This gets us all co-author institutions too
const allInstitutions = db.prepare(`
  SELECT i.id, i.name
  FROM institutions i
  WHERE i.retraction_count > 0
  AND i.id IN (
    SELECT ri.institution_id FROM retraction_institutions ri
    WHERE ri.retraction_id IN (
      SELECT DISTINCT ri2.retraction_id FROM retraction_institutions ri2
      JOIN institutions i2 ON i2.id = ri2.institution_id
      WHERE i2.country LIKE '%Saudi%'
    )
  )
`).all();

console.log(`Total institutions linked to Saudi retractions: ${allInstitutions.length}`);

// Step 4: Match institutions to universities (case-insensitive)
const insertMapping = db.prepare('INSERT OR IGNORE INTO university_institutions (university_id, institution_id) VALUES (?, ?)');
let matched = 0;
let unmatched = 0;

const matchTransaction = db.transaction(() => {
  for (const inst of allInstitutions) {
    const nameLower = inst.name.toLowerCase();
    let found = false;
    for (const [name] of SAUDI_UNIVERSITIES) {
      for (const pattern of uniPatterns[name]) {
        if (nameLower.includes(pattern)) {
          insertMapping.run(uniIds[name], inst.id);
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (found) {
      matched++;
    } else {
      unmatched++;
    }
  }
});
matchTransaction();
console.log(`Matched: ${matched}, Unmatched: ${unmatched}`);

// Step 5: Count unique retractions per university
db.exec(`
  UPDATE universities SET retraction_count = (
    SELECT COUNT(DISTINCT ri.retraction_id)
    FROM university_institutions ui
    JOIN retraction_institutions ri ON ri.institution_id = ui.institution_id
    WHERE ui.university_id = universities.id
  )
`);

// Step 6: Create FTS for university search
db.exec(`
  CREATE VIRTUAL TABLE universities_fts USING fts5(name, city, content=universities, content_rowid=id);
  INSERT INTO universities_fts(rowid, name, city) SELECT id, name, city FROM universities;
`);

// Step 7: Print results
const results = db.prepare('SELECT name, city, retraction_count FROM universities WHERE retraction_count > 0 ORDER BY retraction_count DESC').all();
console.log(`\n=== Saudi Universities with Retractions (${results.length}) ===`);
let totalSum = 0;
results.forEach((r, i) => {
  console.log(`  ${i+1}. ${r.name} (${r.city}) - ${r.retraction_count} retractions`);
  totalSum += r.retraction_count;
});

// Total unique retractions across all Saudi universities
const totalDistinct = db.prepare(`
  SELECT COUNT(DISTINCT ri.retraction_id) as c
  FROM university_institutions ui
  JOIN retraction_institutions ri ON ri.institution_id = ui.institution_id
`).get();
console.log(`\nTotal unique retractions across Saudi universities: ${totalDistinct.c}`);
console.log(`Sum of per-university counts (with overlaps): ${totalSum}`);

// How many Saudi retractions NOT covered
const uncovered = db.prepare(`
  SELECT COUNT(DISTINCT ri.retraction_id) as c
  FROM retraction_institutions ri
  JOIN institutions i ON i.id = ri.institution_id
  WHERE i.country LIKE '%Saudi%'
  AND ri.retraction_id NOT IN (
    SELECT DISTINCT ri2.retraction_id
    FROM university_institutions ui
    JOIN retraction_institutions ri2 ON ri2.institution_id = ui.institution_id
  )
`).get();
console.log(`Saudi retractions NOT matched to any university: ${uncovered.c}`);

db.close();
console.log('\nDone!');
