import { readLocalDateTime } from './local-date-time.ts';

export type EntryOutcome =
  | { readonly kind: 'registered'; readonly plate: string; readonly time: string }
  | { readonly kind: 'invalid_plate' }
  | { readonly kind: 'already_inside'; readonly plate: string }
  | { readonly kind: 'failed' };

interface EntryAnswer {
  readonly plate: string;
  readonly enteredAt: string;
  readonly error?: string;
}

/** Registers the entry of the plate as typed; the server normalizes and checks it. */
export async function registerEntry(typed: string): Promise<EntryOutcome> {
  try {
    const response = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: typed }),
    });
    return readOutcome(response.ok, await response.json());
  } catch {
    return { kind: 'failed' };
  }
}

function readOutcome(registered: boolean, answer: EntryAnswer): EntryOutcome {
  if (registered) {
    return { kind: 'registered', plate: answer.plate, time: localTimeOf(answer.enteredAt) };
  }
  if (answer.error === 'invalid_plate') {
    return { kind: 'invalid_plate' };
  }
  if (answer.error === 'already_inside') {
    return { kind: 'already_inside', plate: answer.plate };
  }
  return { kind: 'failed' };
}

/** The HH:MM of an entry time the server gives in the local time of the car park, with its offset. */
export function localTimeOf(enteredAt: string): string {
  return readLocalDateTime(enteredAt).time;
}
