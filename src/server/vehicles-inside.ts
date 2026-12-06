import type { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { localDateTime } from './clock.ts';
import type { RouteDependencies } from './dependencies.ts';

export interface VehicleInside {
  readonly entryId: number;
  readonly enteredAt: Temporal.Instant;
}

/** While an entry has no exit, its vehicle is inside. */
const INSIDE = 'id NOT IN (SELECT entry_id FROM exits)';

/** Finds the entry of a plate that has no exit yet. */
export function vehicleInsideFinder(
  db: DatabaseSync,
): (plate: string) => VehicleInside | undefined {
  const find = db.prepare(`SELECT id, entered_at FROM entries WHERE plate = ? AND ${INSIDE}`);
  return (plate) => {
    const row = find.get(plate);
    return (
      row && {
        entryId: Number(row['id']),
        enteredAt: Temporal.Instant.from(String(row['entered_at'])),
      }
    );
  };
}

export function registerVehiclesInsideRoutes(
  app: FastifyInstance,
  { db, timezone }: RouteDependencies,
) {
  // The later id first; the stable sort keeps that order between entries at the same instant.
  const listInside = db.prepare(
    `SELECT plate, entered_at FROM entries WHERE ${INSIDE} ORDER BY id DESC`,
  );

  app.get('/api/vehicles-inside', () => {
    const vehicles = listInside
      .all()
      .map((row) => ({
        plate: String(row['plate']),
        enteredAt: Temporal.Instant.from(String(row['entered_at'])),
      }))
      // Instants are compared as instants: their stored text varies in its fraction of a second.
      .toSorted((a, b) => Temporal.Instant.compare(b.enteredAt, a.enteredAt))
      .map(({ plate, enteredAt }) => ({ plate, enteredAt: localDateTime(enteredAt, timezone) }));
    return { vehicles };
  });
}
