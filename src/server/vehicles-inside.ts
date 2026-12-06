import type { DatabaseSync } from 'node:sqlite';

export interface VehicleInside {
  readonly entryId: number;
  readonly enteredAt: Temporal.Instant;
}

/** Finds the entry of a plate that has no exit yet: while it has one, the vehicle is inside. */
export function vehicleInsideFinder(
  db: DatabaseSync,
): (plate: string) => VehicleInside | undefined {
  const find = db.prepare(
    'SELECT id, entered_at FROM entries WHERE plate = ? AND id NOT IN (SELECT entry_id FROM exits)',
  );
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
