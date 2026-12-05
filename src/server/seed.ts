// Replaces the database at DATABASE_PATH with a fresh copy of the synthetic dataset.
import { readFileSync, rmSync } from 'node:fs';
import { readConfig } from './config.ts';
import { openDatabase } from './database.ts';

const { databasePath } = readConfig(process.env);
for (const suffix of ['', '-wal', '-shm']) {
  rmSync(`${databasePath}${suffix}`, { force: true });
}

const db = openDatabase(databasePath);
db.exec(readFileSync(new URL('../../seed/synthetic.sql', import.meta.url), 'utf8'));
db.close();
