import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fileClock, localDateTime, systemClock } from './clock.ts';

describe('systemClock', () => {
  it('tells the current instant', () => {
    const before = Temporal.Now.instant();

    const now = systemClock();

    expect(Temporal.Instant.compare(now, before)).toBeGreaterThanOrEqual(0);
    expect(Temporal.Instant.compare(now, Temporal.Now.instant())).toBeLessThanOrEqual(0);
  });
});

describe('fileClock', () => {
  let workDir: string;
  let path: string;

  beforeEach(() => {
    mkdirSync('.tmp', { recursive: true });
    workDir = mkdtempSync(join(process.cwd(), '.tmp', 'clock-'));
    path = join(workDir, 'clock');
  });

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it('tells the instant written in the file, read again on each call', () => {
    const clock = fileClock(path);
    writeFileSync(path, '2026-12-05T12:00:00+01:00\n');
    expect(clock().toString()).toBe('2026-12-05T11:00:00Z');

    writeFileSync(path, '2026-12-05T12:56:00+01:00');
    expect(clock().toString()).toBe('2026-12-05T11:56:00Z');
  });

  it('tells the current instant while the file does not exist', () => {
    const before = Temporal.Now.instant();

    expect(Temporal.Instant.compare(fileClock(path)(), before)).toBeGreaterThanOrEqual(0);
  });
});

describe('localDateTime', () => {
  it.each([
    ['2026-12-05T09:15:42.5Z', '2026-12-05T10:15:42+01:00'],
    ['2026-07-01T22:30:00Z', '2026-07-02T00:30:00+02:00'],
  ])('shows %s in the parking time zone as %s', (instant, local) => {
    expect(localDateTime(Temporal.Instant.from(instant), 'Europe/Madrid')).toBe(local);
  });
});
