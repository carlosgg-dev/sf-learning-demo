import type { VehicleInside } from './vehicles-inside-api.ts';

const SEPARATORS = /[ -]/g;

/** The vehicles whose plate contains the filter written as a plate, in the same order. */
export function vehiclesMatching(
  vehicles: readonly VehicleInside[],
  filter: string,
): readonly VehicleInside[] {
  const part = filter.replace(SEPARATORS, '').toUpperCase();
  return vehicles.filter(({ plate }) => plate.includes(part));
}

export function insideCountText(count: number): string {
  return count === 1 ? 'Hay 1 vehículo dentro.' : `Hay ${count} vehículos dentro.`;
}
