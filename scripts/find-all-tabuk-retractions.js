/**
 * Find ALL retracted papers from University of Tabuk using OpenAlex API
 * Compare with our database to find missing ones
 *
 * Run: node scripts/find-all-tabuk-retractions.js
 */
const https = require('https');
const Database = require('better-sqlite3');

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'RetractionsExplorer/1.0 (research@example.com)' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Parse error: ${e.message}\nURL: ${url}\nBody: ${data.substring(0, 200)}`)); }
      });
    }).on('error', reject);
  });
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const db = new Database('./data/retraction-explorer.db', { readonly: true });

  // Get all DOIs currently in our DB for Tabuk
  const existingDois = new Set(
    db.prepare(`
      SELECT DISTINCT r.doi FROM retractions r
      JOIN retraction_institutions ri ON ri.retraction_id = r.id
      JOIN institutions i ON i.id = ri.institution_id
      WHERE i.name LIKE '%Tabuk%'
    `).all().map(r => r.doi?.toLowerCase().trim())
  );
  console.log(`Existing Tabuk DOIs in DB: ${existingDois.size}`);

  // Also get ALL DOIs in the DB for quick lookup
  const allDbDois = new Set(
    db.prepare('SELECT doi FROM retractions WHERE doi IS NOT NULL').all().map(r => r.doi?.toLowerCase().trim())
  );
  console.log(`Total DOIs in DB: ${allDbDois.size}\n`);

  // Step 1: Find University of Tabuk in OpenAlex
  console.log('=== Finding University of Tabuk in OpenAlex ===');
  const instSearch = await fetchJSON('https://api.openalex.org/institutions?search=University+of+Tabuk&mailto=research@example.com');
  const utInst = instSearch.results?.find(i => i.display_name.includes('University of Tabuk'));
  if (!utInst) {
    console.log('ERROR: Could not find University of Tabuk in OpenAlex');
    db.close();
    return;
  }
  console.log(`Found: ${utInst.display_name} (${utInst.id})`);
  console.log(`ROR: ${utInst.ror}`);
  console.log(`Works count: ${utInst.works_count}\n`);

  // Step 2: Query for retracted works from this institution
  // OpenAlex filter: is_retracted:true, institutions.id:<id>
  const openAlexId = utInst.id.replace('https://openalex.org/', '');
  console.log('=== Fetching ALL retracted works from University of Tabuk ===');

  let allRetracted = [];
  let cursor = '*';
  let page = 0;

  while (cursor) {
    page++;
    const url = `https://api.openalex.org/works?filter=is_retracted:true,institutions.id:${openAlexId}&per_page=100&cursor=${cursor}&mailto=research@example.com`;
    console.log(`  Page ${page}...`);
    const data = await fetchJSON(url);

    if (!data.results || data.results.length === 0) break;

    allRetracted.push(...data.results);
    cursor = data.meta?.next_cursor;
    if (!cursor) break;
    await sleep(200);
  }

  console.log(`\nTotal retracted works from OpenAlex: ${allRetracted.length}\n`);

  // Step 3: Compare with our database
  const missing = [];
  const found = [];

  for (const work of allRetracted) {
    const doi = work.doi?.replace('https://doi.org/', '').toLowerCase().trim();
    if (!doi) continue;

    if (existingDois.has(doi)) {
      found.push({ doi, title: work.title });
    } else if (allDbDois.has(doi)) {
      // In DB but not linked to Tabuk
      found.push({ doi, title: work.title, note: 'IN DB BUT NOT LINKED TO TABUK' });
    } else {
      // Completely missing
      const tabukAuthors = (work.authorships || [])
        .filter(a => (a.institutions || []).some(i => i.display_name?.includes('Tabuk')))
        .map(a => a.author?.display_name);

      missing.push({
        doi,
        title: work.title,
        publication_date: work.publication_date,
        journal: work.primary_location?.source?.display_name,
        authors: tabukAuthors,
        all_authors: (work.authorships || []).map(a => a.author?.display_name),
        retracted_date: work.updated_date,
        type: work.type,
      });
    }
  }

  console.log('=== RESULTS ===');
  console.log(`Already in DB and linked to Tabuk: ${found.filter(f => !f.note).length}`);
  console.log(`In DB but not linked to Tabuk: ${found.filter(f => f.note).length}`);
  console.log(`MISSING from DB entirely: ${missing.length}\n`);

  if (found.filter(f => f.note).length > 0) {
    console.log('--- In DB but not linked to Tabuk ---');
    found.filter(f => f.note).forEach(f => {
      console.log(`  ${f.doi} | ${f.title?.substring(0, 80)}`);
    });
    console.log('');
  }

  if (missing.length > 0) {
    console.log('--- MISSING FROM DATABASE ---');
    missing.forEach((m, i) => {
      console.log(`\n${i + 1}. ${m.doi}`);
      console.log(`   Title: ${m.title?.substring(0, 120)}`);
      console.log(`   Journal: ${m.journal}`);
      console.log(`   Date: ${m.publication_date}`);
      console.log(`   Tabuk Authors: ${m.authors.join('; ')}`);
      console.log(`   All Authors: ${m.all_authors.join('; ')}`);
    });
  }

  // Step 4: Generate SQL to add missing papers
  if (missing.length > 0) {
    console.log('\n\n=== MISSING PAPERS JSON (for ingestion) ===');
    console.log(JSON.stringify(missing, null, 2));
  }

  db.close();
}

main().catch(console.error);
