const SEPARATORS = /[ -]/g;
const VALID_PLATE = /^[A-Z0-9]{2,10}$/;

/** Returns the plate in its one stored form, or undefined when it is not valid. */
export function parsePlate(typed: string): string | undefined {
  const plate = typed.replace(SEPARATORS, '').toUpperCase();
  return VALID_PLATE.test(plate) ? plate : undefined;
}
