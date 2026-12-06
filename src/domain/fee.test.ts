import { describe, expect, it } from 'vitest';
import { exitFeeCents } from './fee.ts';

const TIMEZONE = 'Europe/Madrid';

function madrid(localDateTime: string): Temporal.Instant {
  return Temporal.PlainDateTime.from(localDateTime).toZonedDateTime(TIMEZONE).toInstant();
}

function feeOf(entry: string, exit: string, lostTicket = false): number {
  return exitFeeCents({ enteredAt: madrid(entry), exitAt: madrid(exit), lostTicket }, TIMEZONE);
}

describe('exitFeeCents', () => {
  it.each([
    ['a stay that has not started', '2026-12-05T09:00', '2026-12-05T09:00'],
    ['a stay of 30 minutes', '2026-12-05T09:00', '2026-12-05T09:30'],
    ['a stay of 30 minutes and less than a second', '2026-12-05T09:00:00.5', '2026-12-05T09:30:01'],
  ])('charges nothing for %s', (_case, entry, exit) => {
    expect(feeOf(entry, exit)).toBe(0);
  });

  it.each([
    ['30 minutes and 1 second, from the entry', '2026-12-05T09:00', '2026-12-05T09:30:01', 250],
    ['exactly 1 hour', '2026-12-05T09:00', '2026-12-05T10:00', 250],
    ['1 hour and 1 second as 2 hours', '2026-12-05T09:00', '2026-12-05T10:00:01', 500],
    ['3 hours and a part', '2026-12-05T09:00', '2026-12-05T11:01', 750],
  ])('charges %s at the day rate', (_case, entry, exit, cents) => {
    expect(feeOf(entry, exit)).toBe(cents);
  });

  it.each([
    ['an hour that starts at 22:00', '2026-12-05T22:00', '2026-12-05T23:00', 100],
    ['an hour that starts at 06:59', '2026-12-05T06:59', '2026-12-05T07:59', 100],
    ['an hour that starts at 21:59', '2026-12-05T21:59', '2026-12-05T22:59', 250],
    ['an hour that starts at 07:00', '2026-12-05T07:00', '2026-12-05T08:00', 250],
    ['a part of a night hour as a full one', '2026-12-05T00:10', '2026-12-05T00:50', 100],
    ['hours across midnight', '2026-12-05T23:00', '2026-12-06T01:30', 300],
    ['an hour that crosses 22:00 at its start rate', '2026-12-05T21:30', '2026-12-05T23:00', 350],
  ])('charges %s', (_case, entry, exit, cents) => {
    expect(feeOf(entry, exit)).toBe(cents);
  });

  it.each([
    ['caps a calendar day at €20', '2026-12-05T08:00', '2026-12-05T18:00', 2000],
    ['adds up the days, each one capped', '2026-12-04T08:00', '2026-12-05T18:00', 4000],
    ['adds up days under the cap', '2026-12-04T20:00', '2026-12-05T12:00', 2650],
  ])('%s', (_case, entry, exit, cents) => {
    expect(feeOf(entry, exit)).toBe(cents);
  });

  it('counts hours of elapsed time on the day the clocks go forward', () => {
    // 00:30 to 05:30 local is 4 hours elapsed, all at night.
    expect(feeOf('2026-03-29T00:30', '2026-03-29T05:30')).toBe(400);
  });

  it.each([
    ['a free stay', '2026-12-05T09:00', '2026-12-05T09:10'],
    ['a stay of several days', '2026-12-02T10:00', '2026-12-05T10:00'],
  ])('charges €30 for a lost ticket, whatever the stay: %s', (_case, entry, exit) => {
    expect(feeOf(entry, exit, true)).toBe(3000);
  });
});
