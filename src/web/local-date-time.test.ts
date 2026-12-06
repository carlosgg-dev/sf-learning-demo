import { describe, expect, it } from 'vitest';
import { readLocalDateTime } from './local-date-time.ts';

describe('readLocalDateTime', () => {
  it.each([
    ['2026-12-05T09:10:00+01:00', '05/12/2026', '09:10'],
    ['2026-07-02T00:30:59+02:00', '02/07/2026', '00:30'],
    ['2026-03-01T23:59:59-05:00', '01/03/2026', '23:59'],
  ])('reads %s as %s %s', (text, date, time) => {
    expect(readLocalDateTime(text)).toEqual({ date, time });
  });

  it.each(['', '2026-12-05T09:10:00Z', '2026-12-05 09:10:00+01:00', '2026-12-5T09:10:00+01:00'])(
    'rejects the malformed instant %j',
    (text) => {
      expect(() => readLocalDateTime(text)).toThrow(
        new RangeError(`Not a local date-time with offset: ${text}`),
      );
    },
  );
});
