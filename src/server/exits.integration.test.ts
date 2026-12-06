import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { openDatabase } from './database.ts';

const ENTRY = '2026-12-05T08:10:00Z';
const TWO_HOURS_LATER = Temporal.Instant.from('2026-12-05T10:00:00Z');

describe('exits API', () => {
  let workDir: string;
  let db: DatabaseSync;
  let clock: Temporal.Instant;
  let app: FastifyInstance;

  beforeEach(() => {
    mkdirSync('.tmp', { recursive: true });
    workDir = mkdtempSync(join(process.cwd(), '.tmp', 'exits-'));
    db = openDatabase(join(workDir, 'parking.db'));
    clock = TWO_HOURS_LATER;
    app = buildApp({
      db,
      webRoot: workDir,
      logger: false,
      timezone: 'Europe/Madrid',
      now: () => clock,
    });
    enter('1234ABC', ENTRY);
  });

  afterEach(async () => {
    await app.close();
    db.close();
    rmSync(workDir, { recursive: true, force: true });
  });

  function enter(plate: string, enteredAt: string) {
    db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)').run(plate, enteredAt);
  }

  function lookUp(query: string) {
    return app.inject({ method: 'GET', url: `/api/exits/fee?${query}` });
  }

  function charge(body: unknown) {
    return app.inject({
      method: 'POST',
      url: '/api/exits',
      headers: { 'content-type': 'application/json' },
      payload: JSON.stringify(body),
    });
  }

  function storedExits() {
    return db
      .prepare('SELECT entry_id, exited_at, lost_ticket, amount_cents FROM exits ORDER BY id')
      .all();
  }

  const fee = {
    plate: '1234ABC',
    enteredAt: '2026-12-05T09:10:00+01:00',
    exitAt: '2026-12-05T11:00:00+01:00',
    lostTicket: false,
    amountCents: 500,
  };

  describe('GET /api/exits/fee', () => {
    it('answers the fee of the plate as typed at the current instant, storing nothing', async () => {
      const response = await lookUp('plate=1234%20abc');

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(fee);
      expect(storedExits()).toEqual([]);
    });

    it.each([
      ['lostTicket=true', true, 3000],
      ['lostTicket=false', false, 500],
      ['lostTicket=yes', false, 500],
    ])('reads %s', async (query, lostTicket, amountCents) => {
      const response = await lookUp(`plate=1234ABC&${query}`);

      expect(response.json()).toEqual({ ...fee, lostTicket, amountCents });
    });

    it.each(['', 'plate=', 'plate=12%234ABC', 'plate=AB&plate=CD'])(
      'rejects the query "%s" as an invalid plate',
      async (query) => {
        const response = await lookUp(query);

        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({ error: 'invalid_plate' });
      },
    );

    it('answers that a plate with no entry is not inside', async () => {
      const response = await lookUp('plate=0000zzz');

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: 'not_inside', plate: '0000ZZZ' });
    });
  });

  describe('POST /api/exits', () => {
    it('stores the exit at the server time when the amount is the current fee', async () => {
      const response = await charge({ plate: '1234 abc', amountCents: 500 });

      expect(response.statusCode).toBe(201);
      const exit = response.json<{ id: number }>();
      expect(exit).toEqual({
        id: exit.id,
        plate: '1234ABC',
        enteredAt: fee.enteredAt,
        exitedAt: fee.exitAt,
        lostTicket: false,
        amountCents: 500,
      });
      expect(storedExits()).toEqual([
        { entry_id: 1, exited_at: '2026-12-05T10:00:00Z', lost_ticket: 0, amount_cents: 500 },
      ]);
    });

    it('charges a lost ticket', async () => {
      const response = await charge({ plate: '1234ABC', lostTicket: true, amountCents: 3000 });

      expect(response.json()).toMatchObject({ lostTicket: true, amountCents: 3000 });
      expect(storedExits()).toMatchObject([{ lost_ticket: 1, amount_cents: 3000 }]);
    });

    it('reads a lost ticket only when it is true', async () => {
      const response = await charge({ plate: '1234ABC', lostTicket: 'true', amountCents: 500 });

      expect(response.json()).toMatchObject({ lostTicket: false, amountCents: 500 });
    });

    it('charges nothing and answers the new fee when it changed', async () => {
      clock = TWO_HOURS_LATER.add({ minutes: 15 });

      const response = await charge({ plate: '1234ABC', amountCents: 500 });

      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({
        error: 'fee_changed',
        fee: { ...fee, exitAt: '2026-12-05T11:15:00+01:00', amountCents: 750 },
      });
      expect(storedExits()).toEqual([]);
    });

    it('lets the vehicle leave: it is no longer inside and can enter again', async () => {
      await charge({ plate: '1234ABC', amountCents: 500 });

      expect((await lookUp('plate=1234ABC')).statusCode).toBe(404);
      expect((await charge({ plate: '1234ABC', amountCents: 500 })).json()).toEqual({
        error: 'not_inside',
        plate: '1234ABC',
      });
      const entry = await app.inject({
        method: 'POST',
        url: '/api/entries',
        payload: { plate: '1234ABC' },
      });
      expect(entry.statusCode).toBe(201);
      expect((await lookUp('plate=1234ABC')).json()).toMatchObject({ amountCents: 0 });
    });

    it.each([{ amountCents: 500 }, { plate: '', amountCents: 500 }, { plate: 1234 }, null])(
      'rejects the body %j as an invalid plate',
      async (body) => {
        const response = await charge(body);

        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({ error: 'invalid_plate' });
      },
    );

    it.each([{}, { amountCents: '500' }, { amountCents: 5.5 }, { amountCents: null }])(
      'rejects %j as an invalid amount, storing nothing',
      async (body) => {
        const response = await charge({ plate: '1234ABC', ...body });

        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({ error: 'invalid_amount' });
        expect(storedExits()).toEqual([]);
      },
    );
  });
});
