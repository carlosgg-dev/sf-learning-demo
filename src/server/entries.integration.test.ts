import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { openDatabase } from './database.ts';

const WINTER_MORNING = Temporal.Instant.from('2026-12-05T09:15:42.5Z');
const SUMMER_NIGHT = Temporal.Instant.from('2026-07-01T22:30:00Z');

describe('POST /api/entries', () => {
  let workDir: string;
  let databasePath: string;
  let db: DatabaseSync;
  let clock: Temporal.Instant;
  let app: FastifyInstance;

  function startApp() {
    app = buildApp({
      db,
      webRoot: workDir,
      logger: false,
      timezone: 'Europe/Madrid',
      now: () => clock,
    });
  }

  beforeEach(() => {
    mkdirSync('.tmp', { recursive: true });
    workDir = mkdtempSync(join(process.cwd(), '.tmp', 'entries-'));
    databasePath = join(workDir, 'parking.db');
    db = openDatabase(databasePath);
    clock = WINTER_MORNING;
    startApp();
  });

  afterEach(async () => {
    await app.close();
    db.close();
    rmSync(workDir, { recursive: true, force: true });
  });

  function register(body: unknown) {
    return app.inject({
      method: 'POST',
      url: '/api/entries',
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify(body),
    });
  }

  function storedEntries() {
    return db.prepare('SELECT id, plate, entered_at FROM entries ORDER BY id').all();
  }

  it('registers the normalized plate at the server time, shown in the parking time zone', async () => {
    const response = await register({ plate: '1234 abc' });

    expect(response.statusCode).toBe(201);
    const entry = response.json<{ id: number }>();
    expect(entry).toEqual({
      id: entry.id,
      plate: '1234ABC',
      enteredAt: '2026-12-05T10:15:42+01:00',
    });
    expect(storedEntries()).toEqual([
      { id: entry.id, plate: '1234ABC', entered_at: '2026-12-05T09:15:42.5Z' },
    ]);
  });

  it('applies the daylight saving offset of the parking time zone', async () => {
    clock = SUMMER_NIGHT;

    const response = await register({ plate: 'Z9' });

    expect(response.json()).toMatchObject({ enteredAt: '2026-07-02T00:30:00+02:00' });
  });

  it('gives each entry its own id', async () => {
    const first = (await register({ plate: 'AA11' })).json<{ id: number }>();
    const second = (await register({ plate: 'BB22' })).json<{ id: number }>();

    expect(second.id).not.toBe(first.id);
    expect(storedEntries()).toHaveLength(2);
  });

  it.each([{ plate: '' }, { plate: '12#4ABC' }, { plate: 1234 }, {}, null, '1234ABC'])(
    'rejects the body %j as an invalid plate and stores nothing',
    async (body) => {
      const response = await register(body);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ error: 'invalid_plate' });
      expect(storedEntries()).toEqual([]);
    },
  );

  it('rejects a plate already inside, however it is typed', async () => {
    await register({ plate: '5678DEF' });

    const response = await register({ plate: '5678 def' });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: 'already_inside', plate: '5678DEF' });
    expect(storedEntries()).toHaveLength(1);
  });

  it('keeps the entries when the database is opened again', async () => {
    await register({ plate: '1234ABC' });
    await app.close();
    db.close();
    db = openDatabase(databasePath);
    startApp();

    expect((await register({ plate: '1234ABC' })).statusCode).toBe(409);
  });
});
