/**
 * Deep search for ALL missing University of Tabuk retractions
 * Searches Crossref by author surname for all known Tabuk-affiliated researchers
 */
const https = require('https');
const Database = require('better-sqlite3');

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout')), 20000);
    https.get(url, { headers: { 'User-Agent': 'RetractionsExplorer/1.0 (mailto:research@example.com)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        clearTimeout(timeout);
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Parse error for ${url}`)); }
      });
    }).on('error', e => { clearTimeout(timeout); reject(e); });
  });
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const db = new Database('./data/retraction-explorer.db', { readonly: true });

  const existingDois = new Set(
    db.prepare('SELECT doi FROM retractions WHERE doi IS NOT NULL').all()
      .map(r => r.doi?.toLowerCase().trim()).filter(Boolean)
  );

  // Get ALL author surnames from Tabuk retractions
  const tabukAuthors = db.prepare(`
    SELECT DISTINCT r.author FROM retractions r
    JOIN retraction_institutions ri ON ri.retraction_id = r.id
    JOIN university_institutions ui ON ui.institution_id = ri.institution_id
    WHERE ui.university_id = 15
  `).all();

  const surnames = new Set();
  for (const row of tabukAuthors) {
    if (!row.author) continue;
    for (const a of row.author.split(';')) {
      const parts = a.trim().split(/\s+/);
      if (parts.length >= 2) {
        const surname = parts[parts.length - 1].trim();
        // Only search distinctive surnames (at least 4 chars, not super common)
        if (surname.length >= 4 && surname.match(/^[A-Z]/)) {
          surnames.add(surname);
        }
      }
    }
  }

  // Also add known Tabuk FCIT faculty from web research
  const extraSurnames = [
    'Albelwi', 'Alhmiedat', 'Almehmadi', 'Aborokbah', 'Alhawiti',
    'Elfaki', 'Hijji', 'Bushnag', 'Aljaedi', 'Alotaibi', 'Alhazmi',
  ];
  extraSurnames.forEach(s => surnames.add(s));

  console.log(`Total unique surnames to search: ${surnames.size}`);
  console.log('Surnames:', [...surnames].sort().join(', '));

  const missing = [];
  const checked = new Set();
  let searched = 0;

  for (const surname of surnames) {
    searched++;
    if (searched % 20 === 0) {
      console.log(`Progress: ${searched}/${surnames.size} surnames...`);
    }

    try {
      const url = `https://api.crossref.org/works?query.author=${encodeURIComponent(surname)}&query.affiliation=Tabuk&rows=50&sort=published&order=desc`;
      const data = await fetchJSON(url);
      const items = data.message?.items || [];

      for (const item of items) {
        const doi = (item.DOI || '').toLowerCase();
        if (!doi || checked.has(doi) || existingDois.has(doi)) continue;
        checked.add(doi);

        const title = (item.title || [''])[0] || '';
        const isRetracted = title.toLowerCase().includes('retract');

        if (isRetracted) {
          const affiliations = (item.author || []).flatMap(a =>
            (a.affiliation || []).map(af => af.name || '')
          );
          const isTabuk = affiliations.some(af => af.toLowerCase().includes('tabuk'));

          if (isTabuk) {
            const authors = (item.author || []).map(a =>
              `${a.given || ''} ${a.family || ''}`
            ).join('; ');
            const tabukAffils = affiliations.filter(af => af.toLowerCase().includes('tabuk'));
            missing.push({
              doi,
              title: title.substring(0, 150),
              journal: (item['container-title'] || [''])[0],
              authors: authors.substring(0, 200),
              date: item.published?.['date-parts']?.[0]?.join('-') || 'unknown',
              tabuk_affiliation: tabukAffils[0] || '',
            });
            console.log(`  FOUND: ${doi} | ${title.substring(0, 80)}`);
          }
        }
      }

      await sleep(200); // Be polite
    } catch (e) {
      // Skip timeouts/errors silently
    }
  }

  console.log(`\n\n========================================`);
  console.log(`RESULTS: Found ${missing.length} missing retracted papers from University of Tabuk`);
  console.log(`========================================\n`);

  if (missing.length === 0) {
    console.log('No additional missing papers found!');
    console.log('The database appears to be comprehensive for known Tabuk authors.');
  } else {
    missing.forEach((m, i) => {
      console.log(`${i + 1}. ${m.doi}`);
      console.log(`   Title: ${m.title}`);
      console.log(`   Journal: ${m.journal}`);
      console.log(`   Date: ${m.date}`);
      console.log(`   Tabuk Affiliation: ${m.tabuk_affiliation}`);
      console.log(`   Authors: ${m.authors}`);
      console.log('');
    });
  }

  db.close();
}

main().catch(console.error);
