import Database from 'better-sqlite3';
import https from 'https';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const DB_PATH = process.env.DATABASE_PATH || './data/retraction-explorer.db';
const dbPath = path.resolve(__dirname, '..', DB_PATH);
const EMAIL = process.env.OPENALEX_EMAIL || 'retraction-explorer@example.com';

const RESUME = process.argv.includes('--resume');
const MIN_RETRACTIONS = parseInt(process.argv.find(a => a.startsWith('--min='))?.split('=')[1] || '3');
const RATE_LIMIT_MS = 200; // 5 req/s — conservative to avoid rate limits

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchJSON(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': `RetractionExplorer/1.0 (mailto:${EMAIL})` } }, (res) => {
      if (res.statusCode === 429) {
        reject(new Error('RATE_LIMITED'));
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      let data = '';
      res.on('data', (chunk: string) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

const updateInstitution = db.prepare(`
  UPDATE institutions
  SET lat = ?, lng = ?, country_code = ?, city = ?, openalex_id = ?, ror_id = ?
  WHERE id = ?
`);

async function enrichAll() {
  const condition = RESUME ? 'AND lat IS NULL' : '';
  const institutions = db.prepare(
    `SELECT id, name, country FROM institutions WHERE retraction_count >= ? ${condition} ORDER BY retraction_count DESC`
  ).all(MIN_RETRACTIONS) as { id: number; name: string; country: string }[];

  console.log(`Enriching ${institutions.length} institutions via OpenAlex...`);

  let enriched = 0;
  let failed = 0;
  let skipped = 0;

  let consecutiveRateLimits = 0;

  for (let i = 0; i < institutions.length; i++) {
    const inst = institutions[i];
    let retries = 0;
    const MAX_RETRIES = 3;
    let success = false;

    while (retries <= MAX_RETRIES && !success) {
      try {
        const searchName = encodeURIComponent(inst.name);
        const url = `https://api.openalex.org/institutions?search=${searchName}&per_page=1&mailto=${EMAIL}`;

        const data = await fetchJSON(url);
        consecutiveRateLimits = 0;

        if (data.results && data.results.length > 0) {
          const result = data.results[0];
          const geo = result.geo || {};

          updateInstitution.run(
            geo.latitude || null,
            geo.longitude || null,
            geo.country_code || null,
            geo.city || null,
            result.id || null,
            result.ror || null,
            inst.id
          );
          enriched++;
        } else {
          skipped++;
        }
        success = true;
        await sleep(RATE_LIMIT_MS);
      } catch (err: any) {
        if (err.message === 'RATE_LIMITED') {
          retries++;
          consecutiveRateLimits++;
          const backoff = Math.min(5000 * Math.pow(2, retries - 1), 60000);
          console.log(`  Rate limited (retry ${retries}/${MAX_RETRIES}), waiting ${backoff / 1000}s...`);
          await sleep(backoff);

          if (consecutiveRateLimits > 20) {
            console.log('  Too many consecutive rate limits. Stopping enrichment.');
            i = institutions.length; // break outer loop
            break;
          }
        } else {
          failed++;
          success = true; // don't retry on non-rate-limit errors
          if (failed % 50 === 0) {
            console.log(`  ${failed} failures so far...`);
          }
        }
      }
    }

    if (!success) {
      failed++;
    }

    if ((i + 1) % 100 === 0) {
      console.log(`  Progress: ${i + 1}/${institutions.length} (enriched: ${enriched}, skipped: ${skipped}, failed: ${failed})`);
    }
  }

  // Update FTS index after enrichment
  console.log('Rebuilding FTS index...');
  db.exec(`DELETE FROM institutions_fts`);
  db.exec(`
    INSERT INTO institutions_fts(rowid, name, country, city)
    SELECT id, name, country, city FROM institutions
  `);

  const withCoords = (db.prepare('SELECT COUNT(*) as c FROM institutions WHERE lat IS NOT NULL').get() as any).c;
  const total = (db.prepare('SELECT COUNT(*) as c FROM institutions WHERE retraction_count > 0').get() as any).c;

  console.log(`\nEnrichment complete:`);
  console.log(`  Enriched: ${enriched}`);
  console.log(`  Skipped (no match): ${skipped}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Institutions with coordinates: ${withCoords}/${total}`);
}

enrichAll()
  .then(() => {
    db.close();
    console.log('Done.');
  })
  .catch((err) => {
    console.error('Enrichment failed:', err);
    db.close();
    process.exit(1);
  });
