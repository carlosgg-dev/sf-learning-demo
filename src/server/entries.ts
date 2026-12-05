import type { FastifyInstance } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { parsePlate } from '../domain/plate.ts';

export interface EntryDependencies {
  readonly db: DatabaseSync;
  readonly timezone: string;
  readonly now: () => Temporal.Instant;
}

export function registerEntryRoutes(
  app: FastifyInstance,
  { db, timezone, now }: EntryDependencies,
) {
  // Every entry is open until the issue that charges exits records the exit.
  const findInside = db.prepare('SELECT id FROM entries WHERE plate = ?');
  const insertEntry = db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)');

  app.post<{ Body: { readonly plate?: unknown } | null }>('/api/entries', (request, reply) => {
    const typed = request.body?.plate;
    const plate = typeof typed === 'string' ? parsePlate(typed) : undefined;
    if (!plate) {
      return reply.code(400).send({ error: 'invalid_plate' });
    }
    if (findInside.get(plate)) {
      return reply.code(409).send({ error: 'already_inside', plate });
    }
    const enteredAt = now();
    const { lastInsertRowid } = insertEntry.run(plate, enteredAt.toString());
    return reply.code(201).send({
      id: Number(lastInsertRowid),
      plate,
      enteredAt: enteredAt
        .toZonedDateTimeISO(timezone)
        .toString({ smallestUnit: 'second', timeZoneName: 'never' }),
    });
  });
}
