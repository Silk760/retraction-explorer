/**
 * Decompress the database for Vercel deployment.
 * Runs as part of the build step.
 */
import { createReadStream, createWriteStream, existsSync } from 'fs';
import { createGunzip } from 'zlib';
import { pipeline } from 'stream/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '..', 'data');
const dbPath = resolve(dataDir, 'retraction-explorer.db');
const gzPath = resolve(dataDir, 'retraction-explorer.db.gz');

async function main() {
  if (existsSync(dbPath)) {
    console.log('Database already exists, skipping decompression.');
    return;
  }

  if (!existsSync(gzPath)) {
    console.error('ERROR: Compressed database not found at', gzPath);
    process.exit(1);
  }

  console.log('Decompressing database...');
  const start = Date.now();

  await pipeline(
    createReadStream(gzPath),
    createGunzip(),
    createWriteStream(dbPath)
  );

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`Database decompressed successfully in ${elapsed}s`);
}

main().catch(err => {
  console.error('Failed to decompress database:', err);
  process.exit(1);
});
