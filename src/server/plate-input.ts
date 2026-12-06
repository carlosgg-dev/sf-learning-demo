import { parsePlate } from '../domain/plate.ts';

/** The plate of a request, in its stored form, or undefined when it is missing or not valid. */
export function readPlate(typed: unknown): string | undefined {
  return typeof typed === 'string' ? parsePlate(typed) : undefined;
}
