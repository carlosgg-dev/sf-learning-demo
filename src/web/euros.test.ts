import { describe, expect, it } from 'vitest';
import { formatEuros } from './euros.ts';

describe('formatEuros', () => {
  it.each([
    [0, '0,00'],
    [5, '0,05'],
    [250, '2,50'],
    [500, '5,00'],
    [3000, '30,00'],
    [99999, '999,99'],
    [240000, '2.400,00'],
    [123456789, '1.234.567,89'],
  ])('shows %i cents as %s €', (cents, amount) => {
    expect(formatEuros(cents)).toBe(`${amount} €`);
  });
});
