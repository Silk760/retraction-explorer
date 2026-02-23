import Database from 'better-sqlite3';
import path from 'path';
import { existsSync } from 'fs';

function resolveDbPath(): string {
  // Explicit env var takes priority
  if (process.env.DATABASE_PATH) {
    return path.resolve(process.cwd(), process.env.DATABASE_PATH);
  }

  // Standard location
  const standard = path.resolve(process.cwd(), 'data', 'retraction-explorer.db');
  if (existsSync(standard)) return standard;

  // Vercel bundles files relative to .next/server
  const vercelPath = path.resolve(process.cwd(), '..', 'data', 'retraction-explorer.db');
  if (existsSync(vercelPath)) return vercelPath;

  // Fallback
  return standard;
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
