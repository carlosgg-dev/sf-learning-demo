import type { FastifyInstance } from 'fastify';
import { localDateTime } from './clock.ts';
import type { RouteDependencies } from './dependencies.ts';
import { readPlate } from './plate-input.ts';
import { vehicleInsideFinder } from './vehicles-inside.ts';

export function registerEntryRoutes(
  app: FastifyInstance,
  { db, timezone, now }: RouteDependencies,
) {
  const findInside = vehicleInsideFinder(db);
  const insertEntry = db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)');

  app.post<{ Body: { readonly plate?: unknown } | null }>('/api/entries', (request, reply) => {
    const plate = readPlate(request.body?.plate);
    if (!plate) {
      return reply.code(400).send({ error: 'invalid_plate' });
    }
    if (findInside(plate)) {
      return reply.code(409).send({ error: 'already_inside', plate });
    }
    const enteredAt = now();
    const { lastInsertRowid } = insertEntry.run(plate, enteredAt.toString());
    return reply.code(201).send({
      id: Number(lastInsertRowid),
      plate,
      enteredAt: localDateTime(enteredAt, timezone),
    });
  });
}
