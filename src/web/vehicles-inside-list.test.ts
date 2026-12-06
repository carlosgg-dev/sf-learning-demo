import { describe, expect, it } from 'vitest';
import { insideCountText, vehiclesMatching } from './vehicles-inside-list.ts';

const vehicles = [
  { plate: '2468GHJ', entry: '05/12/2026 09:55' },
  { plate: '4321BCD', entry: '05/12/2026 08:40' },
  { plate: '7788KLM', entry: '04/12/2026 19:05' },
];

describe('vehiclesMatching', () => {
  it('keeps every vehicle with an empty filter', () => {
    expect(vehiclesMatching(vehicles, '')).toEqual(vehicles);
  });

  it.each([
    ['21 b', ['4321BCD']],
    ['788-klm', ['7788KLM']],
    ['2  -4', ['2468GHJ']],
    ['8', ['2468GHJ', '7788KLM']],
    ['0000ZZZ', []],
    ['4321BCD#', []],
  ])('matches %j anywhere in the plate, written as a plate', (filter, plates) => {
    expect(vehiclesMatching(vehicles, filter).map(({ plate }) => plate)).toEqual(plates);
  });
});

describe('insideCountText', () => {
  it.each([
    [0, 'Hay 0 vehículos dentro.'],
    [1, 'Hay 1 vehículo dentro.'],
    [3, 'Hay 3 vehículos dentro.'],
  ])('says %i as %j', (count, text) => {
    expect(insideCountText(count)).toBe(text);
  });
});
