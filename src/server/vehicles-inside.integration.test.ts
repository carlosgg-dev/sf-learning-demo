import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { openDatabase } from './database.ts';

describe('GET /api/vehicles-inside', () => {
  let workDir: string;
  let db: DatabaseSync;
  let app: FastifyInstance;

  beforeEach(() => {
    mkdirSync('.tmp', { recursive: true });
    workDir = mkdtempSync(join(process.cwd(), '.tmp', 'vehicles-inside-'));
    db = openDatabase(join(workDir, 'parking.db'));
    app = buildApp({
      db,
      webRoot: workDir,
      logger: false,
      timezone: 'Europe/Madrid',
      now: () => Temporal.Instant.from('2026-12-05T12:00:00Z'),
    });
  });

  afterEach(async () => {
    await app.close();
    db.close();
    rmSync(workDir, { recursive: true, force: true });
  });

  function enter(plate: string, enteredAt: string): number {
    const insert = db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)');
    return Number(insert.run(plate, enteredAt).lastInsertRowid);
  }

  function exit(entryId: number) {
    db.prepare(
      "INSERT INTO exits (entry_id, exited_at, lost_ticket, amount_cents) VALUES (?, 'x', 0, 0)",
    ).run(entryId);
  }

  async function listInside() {
    const response = await app.inject({ method: 'GET', url: '/api/vehicles-inside' });
    expect(response.statusCode).toBe(200);
    return response.json<unknown>();
  }

  it('answers an empty list when no vehicle is inside', async () => {
    exit(enter('5678DEF', '2026-12-05T07:00:00Z'));

    await expect(listInside()).resolves.toEqual({ vehicles: [] });
  });

  it('lists each entry with no exit, the latest first, in the parking time zone', async () => {
    enter('7788KLM', '2026-12-04T18:05:00Z');
    enter('2468GHJ', '2026-12-05T08:55:00Z');
    exit(enter('5678DEF', '2026-12-05T09:00:00Z'));
    enter('4321BCD', '2026-12-05T07:40:00Z');

    await expect(listInside()).resolves.toEqual({
      vehicles: [
        { plate: '2468GHJ', enteredAt: '2026-12-05T09:55:00+01:00' },
        { plate: '4321BCD', enteredAt: '2026-12-05T08:40:00+01:00' },
        { plate: '7788KLM', enteredAt: '2026-12-04T19:05:00+01:00' },
      ],
    });
  });

  it('orders by instant, not by the text the instant is stored as', async () => {
    enter('AA11', '2026-12-05T09:15:42Z');
    enter('BB22', '2026-12-05T09:15:42.5Z');

    await expect(listInside()).resolves.toMatchObject({
      vehicles: [{ plate: 'BB22' }, { plate: 'AA11' }],
    });
  });

  it('puts the later id first for entries at the same instant', async () => {
    enter('AA11', '2026-12-05T09:15:00Z');
    enter('BB22', '2026-12-05T09:15:00Z');

    await expect(listInside()).resolves.toMatchObject({
      vehicles: [{ plate: 'BB22' }, { plate: 'AA11' }],
    });
  });

  it('lists a plate again once it has entered after its exit', async () => {
    exit(enter('1234ABC', '2026-12-05T07:00:00Z'));
    enter('1234ABC', '2026-12-05T10:00:00Z');

    await expect(listInside()).resolves.toEqual({
      vehicles: [{ plate: '1234ABC', enteredAt: '2026-12-05T11:00:00+01:00' }],
    });
  });
});
