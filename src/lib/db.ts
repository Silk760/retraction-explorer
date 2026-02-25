import Database from 'better-sqlite3';
import path from 'path';
import { existsSync } from 'fs';

function resolveDbPath(): string {
  const candidates: string[] = [];

  // Explicit env var
  if (process.env.DATABASE_PATH) {
    candidates.push(path.resolve(process.cwd(), process.env.DATABASE_PATH));
  }

  // Relative to CWD
  candidates.push(path.resolve(process.cwd(), 'data', 'retraction-explorer.db'));

  // Relative to this file (works in Vercel serverless)
  candidates.push(path.resolve(__dirname, '..', '..', '..', 'data', 'retraction-explorer.db'));
  candidates.push(path.resolve(__dirname, '..', '..', 'data', 'retraction-explorer.db'));
  candidates.push(path.resolve(__dirname, '..', 'data', 'retraction-explorer.db'));

  // Vercel specific paths
  candidates.push('/vercel/path0/data/retraction-explorer.db');
  candidates.push('/var/task/data/retraction-explorer.db');

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  // Log all checked paths for debugging
  console.error('DB not found. Checked paths:', candidates);
  console.error('CWD:', process.cwd());
  console.error('__dirname:', __dirname);

  // Return the standard path as fallback
  return candidates[1];
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    const dbPath = resolveDbPath();
    _db = new Database(dbPath, { readonly: true });
    _db.pragma('journal_mode = WAL');
  }
  return _db;
}
