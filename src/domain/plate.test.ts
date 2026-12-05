import { describe, expect, it } from 'vitest';
import { parsePlate } from './plate.ts';

describe('parsePlate', () => {
  it.each([
    ['1234ABC', '1234ABC'],
    ['1234 abc', '1234ABC'],
    ['1234-abc', '1234ABC'],
    [' 12 34 - ab c ', '1234ABC'],
    ['AB', 'AB'],
    ['12', '12'],
    ['ABCDE12345', 'ABCDE12345'],
    ['Z9', 'Z9'],
  ])('normalizes "%s" to %s', (typed, plate) => {
    expect(parsePlate(typed)).toBe(plate);
  });

  it.each([
    '',
    '   ',
    '-',
    'A',
    'A -',
    'ABCDE123456',
    '12#4ABC',
    '#1234ABC',
    '1234ABC#',
    'ÑANDU1',
    '12_4',
    '12\t4',
  ])('rejects "%s"', (typed) => {
    expect(parsePlate(typed)).toBeUndefined();
  });
});
