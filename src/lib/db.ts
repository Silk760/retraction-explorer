import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DATABASE_PATH || './data/retraction-explorer.db';
const dbPath = path.resolve(process.cwd(), DB_PATH);

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(dbPath, { readonly: true });
    _db.pragma('journal_mode = WAL');
  }
  return _db;
}
