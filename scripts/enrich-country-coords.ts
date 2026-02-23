import Database from 'better-sqlite3';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') });

const DB_PATH = process.env.DATABASE_PATH || './data/retraction-explorer.db';
const dbPath = path.resolve(__dirname, '..', DB_PATH);
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Country centroids with some jitter for overlapping markers
const COUNTRY_COORDS: Record<string, { lat: number; lng: number; code: string }> = {
  'China': { lat: 35.86, lng: 104.20, code: 'CN' },
  'United States': { lat: 39.83, lng: -98.58, code: 'US' },
  'India': { lat: 20.59, lng: 78.96, code: 'IN' },
  'Iran': { lat: 32.43, lng: 53.69, code: 'IR' },
  'Japan': { lat: 36.20, lng: 138.25, code: 'JP' },
  'South Korea': { lat: 35.91, lng: 127.77, code: 'KR' },
  'Germany': { lat: 51.17, lng: 10.45, code: 'DE' },
  'United Kingdom': { lat: 55.38, lng: -3.44, code: 'GB' },
  'Italy': { lat: 41.87, lng: 12.57, code: 'IT' },
  'Egypt': { lat: 26.82, lng: 30.80, code: 'EG' },
  'Turkey': { lat: 38.96, lng: 35.24, code: 'TR' },
  'Brazil': { lat: -14.24, lng: -51.93, code: 'BR' },
  'Pakistan': { lat: 30.38, lng: 69.35, code: 'PK' },
  'Saudi Arabia': { lat: 23.89, lng: 45.08, code: 'SA' },
  'Spain': { lat: 40.46, lng: -3.75, code: 'ES' },
  'France': { lat: 46.23, lng: 2.21, code: 'FR' },
  'Canada': { lat: 56.13, lng: -106.35, code: 'CA' },
  'Australia': { lat: -25.27, lng: 133.78, code: 'AU' },
  'Netherlands': { lat: 52.13, lng: 5.29, code: 'NL' },
  'Russia': { lat: 61.52, lng: 105.32, code: 'RU' },
  'Malaysia': { lat: 4.21, lng: 101.98, code: 'MY' },
  'Sweden': { lat: 60.13, lng: 18.64, code: 'SE' },
  'Poland': { lat: 51.92, lng: 19.15, code: 'PL' },
  'Taiwan': { lat: 23.70, lng: 120.96, code: 'TW' },
  'Singapore': { lat: 1.35, lng: 103.82, code: 'SG' },
  'Switzerland': { lat: 46.82, lng: 8.23, code: 'CH' },
  'Indonesia': { lat: -0.79, lng: 113.92, code: 'ID' },
  'Nigeria': { lat: 9.08, lng: 8.68, code: 'NG' },
  'South Africa': { lat: -30.56, lng: 22.94, code: 'ZA' },
  'Greece': { lat: 39.07, lng: 21.82, code: 'GR' },
  'Romania': { lat: 45.94, lng: 24.97, code: 'RO' },
  'Portugal': { lat: 39.40, lng: -8.22, code: 'PT' },
  'Belgium': { lat: 50.50, lng: 4.47, code: 'BE' },
  'Austria': { lat: 47.52, lng: 14.55, code: 'AT' },
  'Denmark': { lat: 56.26, lng: 9.50, code: 'DK' },
  'Norway': { lat: 60.47, lng: 8.47, code: 'NO' },
  'Finland': { lat: 61.92, lng: 25.75, code: 'FI' },
  'Czech Republic': { lat: 49.82, lng: 15.47, code: 'CZ' },
  'Ireland': { lat: 53.14, lng: -7.69, code: 'IE' },
  'Mexico': { lat: 23.63, lng: -102.55, code: 'MX' },
  'Thailand': { lat: 15.87, lng: 100.99, code: 'TH' },
  'Israel': { lat: 31.05, lng: 34.85, code: 'IL' },
  'Argentina': { lat: -38.42, lng: -63.62, code: 'AR' },
  'Chile': { lat: -35.68, lng: -71.54, code: 'CL' },
  'Colombia': { lat: 4.57, lng: -74.30, code: 'CO' },
  'Bangladesh': { lat: 23.68, lng: 90.36, code: 'BD' },
  'Vietnam': { lat: 14.06, lng: 108.28, code: 'VN' },
  'Philippines': { lat: 12.88, lng: 121.77, code: 'PH' },
  'Iraq': { lat: 33.22, lng: 43.68, code: 'IQ' },
  'Hungary': { lat: 47.16, lng: 19.50, code: 'HU' },
  'Croatia': { lat: 45.10, lng: 15.20, code: 'HR' },
  'Serbia': { lat: 44.02, lng: 21.01, code: 'RS' },
  'New Zealand': { lat: -40.90, lng: 174.89, code: 'NZ' },
  'UAE': { lat: 23.42, lng: 53.85, code: 'AE' },
  'United Arab Emirates': { lat: 23.42, lng: 53.85, code: 'AE' },
  'Jordan': { lat: 30.59, lng: 36.24, code: 'JO' },
  'Lebanon': { lat: 33.85, lng: 35.86, code: 'LB' },
  'Tunisia': { lat: 33.89, lng: 9.54, code: 'TN' },
  'Algeria': { lat: 28.03, lng: 1.66, code: 'DZ' },
  'Morocco': { lat: 31.79, lng: -7.09, code: 'MA' },
  'Kenya': { lat: -0.02, lng: 37.91, code: 'KE' },
  'Ethiopia': { lat: 9.15, lng: 40.49, code: 'ET' },
  'Ghana': { lat: 7.95, lng: -1.02, code: 'GH' },
  'Sri Lanka': { lat: 7.87, lng: 80.77, code: 'LK' },
  'Nepal': { lat: 28.39, lng: 84.12, code: 'NP' },
  'Ukraine': { lat: 48.38, lng: 31.17, code: 'UA' },
  'Slovakia': { lat: 48.67, lng: 19.70, code: 'SK' },
  'Bulgaria': { lat: 42.73, lng: 25.49, code: 'BG' },
  'Lithuania': { lat: 55.17, lng: 23.88, code: 'LT' },
  'Latvia': { lat: 56.88, lng: 24.60, code: 'LV' },
  'Estonia': { lat: 58.60, lng: 25.01, code: 'EE' },
  'Slovenia': { lat: 46.15, lng: 14.99, code: 'SI' },
  'Peru': { lat: -9.19, lng: -75.02, code: 'PE' },
  'Cuba': { lat: 21.52, lng: -77.78, code: 'CU' },
  'Libya': { lat: 26.34, lng: 17.23, code: 'LY' },
  'Cameroon': { lat: 7.37, lng: 12.35, code: 'CM' },
  'Uzbekistan': { lat: 41.38, lng: 64.59, code: 'UZ' },
  'Kazakhstan': { lat: 48.02, lng: 66.92, code: 'KZ' },
  'Malta': { lat: 35.94, lng: 14.38, code: 'MT' },
  'Hong Kong': { lat: 22.40, lng: 114.11, code: 'HK' },
  'Sudan': { lat: 12.86, lng: 30.22, code: 'SD' },
  'Tajikistan': { lat: 38.86, lng: 71.28, code: 'TJ' },
  'Bahrain': { lat: 26.07, lng: 50.56, code: 'BH' },
  'Azerbaijan': { lat: 40.14, lng: 47.58, code: 'AZ' },
  'Belarus': { lat: 53.71, lng: 27.95, code: 'BY' },
  'Ecuador': { lat: -1.83, lng: -78.18, code: 'EC' },
  'Kuwait': { lat: 29.31, lng: 47.48, code: 'KW' },
  'Kyrgyzstan': { lat: 41.20, lng: 74.77, code: 'KG' },
  'Qatar': { lat: 25.35, lng: 51.18, code: 'QA' },
  'Cyprus': { lat: 35.13, lng: 33.43, code: 'CY' },
  'Oman': { lat: 21.51, lng: 55.92, code: 'OM' },
  'Afghanistan': { lat: 33.94, lng: 67.71, code: 'AF' },
  'Gambia': { lat: 13.44, lng: -15.31, code: 'GM' },
  'Burundi': { lat: -3.37, lng: 29.92, code: 'BI' },
  'Montenegro': { lat: 42.71, lng: 19.37, code: 'ME' },
  'Puerto Rico': { lat: 18.22, lng: -66.59, code: 'PR' },
  'Macau': { lat: 22.20, lng: 113.54, code: 'MO' },
  'Luxembourg': { lat: 49.82, lng: 6.13, code: 'LU' },
  'Iceland': { lat: 64.96, lng: -19.02, code: 'IS' },
  'Jamaica': { lat: 18.11, lng: -77.30, code: 'JM' },
  'Uganda': { lat: 1.37, lng: 32.29, code: 'UG' },
  'Tanzania': { lat: -6.37, lng: 34.89, code: 'TZ' },
  'Myanmar': { lat: 21.91, lng: 95.96, code: 'MM' },
  'Cambodia': { lat: 12.57, lng: 104.99, code: 'KH' },
  'Senegal': { lat: 14.50, lng: -14.45, code: 'SN' },
  'Bolivia': { lat: -16.29, lng: -63.59, code: 'BO' },
  'Venezuela': { lat: 6.42, lng: -66.59, code: 'VE' },
  'Costa Rica': { lat: 9.75, lng: -83.75, code: 'CR' },
  'Panama': { lat: 8.54, lng: -80.78, code: 'PA' },
  'Uruguay': { lat: -32.52, lng: -55.77, code: 'UY' },
  'Paraguay': { lat: -23.44, lng: -58.44, code: 'PY' },
  'Dominican Republic': { lat: 18.74, lng: -70.16, code: 'DO' },
  'Guatemala': { lat: 15.78, lng: -90.23, code: 'GT' },
  'Honduras': { lat: 15.20, lng: -86.24, code: 'HN' },
};

function addJitter(coord: number, maxJitter: number = 1.5): number {
  return coord + (Math.random() - 0.5) * maxJitter;
}

const updateInst = db.prepare(`
  UPDATE institutions SET lat = ?, lng = ?, country_code = ? WHERE id = ?
`);

const institutions = db.prepare(`
  SELECT id, name, country FROM institutions
  WHERE retraction_count >= 1 AND lat IS NULL AND country IS NOT NULL AND country != ''
`).all() as { id: number; name: string; country: string }[];

console.log(`Enriching ${institutions.length} institutions with country-based coordinates...`);

let enriched = 0;
let skipped = 0;

const batchUpdate = db.transaction((insts: typeof institutions) => {
  for (const inst of insts) {
    // Try matching country name
    const countries = inst.country.split(';').map(c => c.trim()).filter(Boolean);
    const primaryCountry = countries[0];

    const match = COUNTRY_COORDS[primaryCountry];
    if (match) {
      // Add jitter so markers don't all stack on the same point
      const lat = addJitter(match.lat, institutions.length > 1000 ? 3 : 1.5);
      const lng = addJitter(match.lng, institutions.length > 1000 ? 3 : 1.5);
      updateInst.run(lat, lng, match.code, inst.id);
      enriched++;
    } else {
      skipped++;
    }
  }
});

batchUpdate(institutions);

// Rebuild FTS index — drop and recreate to handle corruption
console.log('Rebuilding FTS index...');
try { db.exec('DROP TABLE IF EXISTS institutions_fts'); } catch {}
// Clean up any leftover shadow tables from a corrupt FTS
for (const suffix of ['_content', '_data', '_idx', '_config', '_docsize']) {
  try { db.exec(`DROP TABLE IF EXISTS institutions_fts${suffix}`); } catch {}
}
db.exec(`
  CREATE VIRTUAL TABLE institutions_fts USING fts5(
    name, country, city,
    content='institutions', content_rowid='id'
  )
`);
db.exec(`
  INSERT INTO institutions_fts(rowid, name, country, city)
  SELECT id, name, country, city FROM institutions
`);

const withCoords = (db.prepare('SELECT COUNT(*) as c FROM institutions WHERE lat IS NOT NULL').get() as any).c;
const total = (db.prepare('SELECT COUNT(*) as c FROM institutions WHERE retraction_count > 0').get() as any).c;

console.log(`\nEnrichment complete:`);
console.log(`  Enriched: ${enriched}`);
console.log(`  Skipped (no country match): ${skipped}`);
console.log(`  Institutions with coordinates: ${withCoords}/${total}`);

db.close();
console.log('Done.');
