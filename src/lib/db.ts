import Database from 'better-sqlite3';
import path from 'path';
import { existsSync } from 'fs';

function resolveDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return path.resolve(process.cwd(), process.env.DATABASE_PATH);
  }
  const standard = path.resolve(process.cwd(), 'data', 'retraction-explorer.db');
  if (existsSync(standard)) return standard;
  const alt = path.resolve(process.cwd(), '..', 'data', 'retraction-explorer.db');
  if (existsSync(alt)) return alt;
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
