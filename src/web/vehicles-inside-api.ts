import { readLocalDateTime } from './local-date-time.ts';

/** A vehicle inside as the list shows it. */
export interface VehicleInside {
  readonly plate: string;
  /** DD/MM/AAAA HH:MM, local time of the car park. */
  readonly entry: string;
}

export type VehiclesInsideOutcome =
  | { readonly kind: 'loaded'; readonly vehicles: readonly VehicleInside[] }
  | { readonly kind: 'failed' };

interface VehiclesInsideAnswer {
  readonly vehicles: readonly { readonly plate: string; readonly enteredAt: string }[];
}

/** Reads every vehicle inside, the latest entry first, in the order the server gives. */
export async function loadVehiclesInside(): Promise<VehiclesInsideOutcome> {
  try {
    const response = await fetch('/api/vehicles-inside');
    if (!response.ok) {
      return { kind: 'failed' };
    }
    const answer: VehiclesInsideAnswer = await response.json();
    return { kind: 'loaded', vehicles: answer.vehicles.map(readVehicle) };
  } catch {
    return { kind: 'failed' };
  }
}

function readVehicle({ plate, enteredAt }: VehiclesInsideAnswer['vehicles'][number]) {
  const { date, time } = readLocalDateTime(enteredAt);
  return { plate, entry: `${date} ${time}` };
}
