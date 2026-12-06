import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(path: string): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(`CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY,
    plate TEXT NOT NULL,
    entered_at TEXT NOT NULL
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS exits (
    id INTEGER PRIMARY KEY,
    entry_id INTEGER NOT NULL UNIQUE REFERENCES entries (id),
    exited_at TEXT NOT NULL,
    lost_ticket INTEGER NOT NULL,
    amount_cents INTEGER NOT NULL
  )`);
  return db;
}
