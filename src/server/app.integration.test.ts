import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { openDatabase } from './database.ts';

const clock = { timezone: 'Europe/Madrid', now: () => Temporal.Now.instant() };

describe('app with a real database', () => {
  let workDir: string;
  let db: DatabaseSync;

  beforeEach(() => {
    mkdirSync('.tmp', { recursive: true });
    workDir = mkdtempSync(join(process.cwd(), '.tmp', 'integration-'));
    const webRoot = join(workDir, 'web');
    mkdirSync(webRoot);
    writeFileSync(join(webRoot, 'index.html'), '<h1>Parking</h1>');
    db = openDatabase(join(workDir, 'missing', 'parents', 'parking.db'));
  });

  afterEach(() => {
    db.close();
    rmSync(workDir, { recursive: true, force: true });
  });

  it('opens the database file in write-ahead mode with foreign keys on', () => {
    expect(db.prepare('PRAGMA journal_mode').get()).toEqual({ journal_mode: 'wal' });
    expect(db.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
  });

  it('reports health once the database answers', async () => {
    const app = buildApp({ db, webRoot: join(workDir, 'web'), logger: false, ...clock });

    const response = await app.inject({ method: 'GET', url: '/api/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('logs requests only when the logger is on', () => {
    const webRoot = join(workDir, 'web');

    expect(buildApp({ db, webRoot, logger: true, ...clock }).log.level).toBe('info');
    expect(buildApp({ db, webRoot, logger: false, ...clock }).log.level).not.toBe('info');
  });

  it('serves the interface on the same port as the API', async () => {
    const app = buildApp({ db, webRoot: join(workDir, 'web'), logger: false, ...clock });

    const response = await app.inject({ method: 'GET', url: '/' });

    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('<h1>Parking</h1>');
  });

  it.each(['/salida', '/dentro'])('serves the interface at the screen address %s', async (url) => {
    const app = buildApp({ db, webRoot: join(workDir, 'web'), logger: false, ...clock });

    const response = await app.inject({ method: 'GET', url });

    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('<h1>Parking</h1>');
  });

  it('answers not found at an address that is no screen', async () => {
    const app = buildApp({ db, webRoot: join(workDir, 'web'), logger: false, ...clock });

    const response = await app.inject({ method: 'GET', url: '/otra' });

    expect(response.statusCode).toBe(404);
  });

  it('creates the exits table, one exit per entry', () => {
    db.prepare("INSERT INTO entries (id, plate, entered_at) VALUES (1, 'AB', 'x')").run();
    const insertExit = db.prepare(
      "INSERT INTO exits (entry_id, exited_at, lost_ticket, amount_cents) VALUES (?, 'x', 0, 0)",
    );
    insertExit.run(1);

    expect(() => insertExit.run(1)).toThrow(/UNIQUE/);
    expect(() => insertExit.run(2)).toThrow(/FOREIGN KEY/);
  });
});
