import { existsSync, readFileSync } from 'node:fs';

export type Clock = () => Temporal.Instant;

export const systemClock: Clock = () => Temporal.Now.instant();

/** The instant written in the file while it exists, so acceptance and QA can set the time. */
export function fileClock(path: string): Clock {
  return () =>
    existsSync(path) ? Temporal.Instant.from(readFileSync(path, 'utf8').trim()) : systemClock();
}

/** The instant as local date and time of the time zone, to the second, with its offset. */
export function localDateTime(instant: Temporal.Instant, timezone: string): string {
  return instant
    .toZonedDateTimeISO(timezone)
    .toString({ smallestUnit: 'second', timeZoneName: 'never' });
}
