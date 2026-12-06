import { readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseEnv } from 'node:util';
import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Before } = createBdd();

export const TIMEZONE = parseEnv(readFileSync('.env', 'utf8'))['PARKING_TIMEZONE'] ?? '';

function serverEnv(testInfo: TestInfo, name: string): string | undefined {
  return testInfo.config.webServer?.env?.[name];
}

// Opens the database of the app that acceptance starts (webServer of playwright.config.ts).
export function withDatabase<T>(testInfo: TestInfo, use: (db: DatabaseSync) => T): T {
  const path = serverEnv(testInfo, 'DATABASE_PATH');
  if (!path) {
    throw new Error('The acceptance server has no DATABASE_PATH');
  }
  const db = new DatabaseSync(path);
  try {
    return use(db);
  } finally {
    db.close();
  }
}

// The file the acceptance server reads its current instant from while it exists (decision 2).
export function clockFile(testInfo: TestInfo): string {
  const path = serverEnv(testInfo, 'CLOCK_OVERRIDE_PATH');
  if (!path) {
    throw new Error('The acceptance server has no CLOCK_OVERRIDE_PATH');
  }
  return path;
}

/** A local time of the car park, written "YYYY-MM-DD HH:MM" in the scenarios. */
export function localInstant(localTime: string): Temporal.ZonedDateTime {
  return Temporal.PlainDateTime.from(localTime.replace(' ', 'T')).toZonedDateTime(TIMEZONE);
}

/** Charges the exit of a vehicle inside at the fee the server calculates. */
export async function chargeExitOf(request: APIRequestContext, plate: string) {
  const fee = await request.get('/api/exits/fee', { params: { plate } });
  const { amountCents }: { amountCents: number } = await fee.json();
  const exit = await request.post('/api/exits', { data: { plate, amountCents } });
  expect(exit.status()).toBe(201);
}

/** "2026-12-05 09:10" of the scenarios as the interface shows it: "05/12/2026 09:10". */
export function shownEntry(localTime: string): string {
  const [date = '', time = ''] = localTime.split(' ');
  return `${date.split('-').toReversed().join('/')} ${time}`;
}

export function plateField(page: Page) {
  return page.getByLabel('Matrícula');
}

// Each scenario starts with no vehicle inside and the server on the system clock.
Before(({ $testInfo }) => {
  withDatabase($testInfo, (db) => db.exec('DELETE FROM exits; DELETE FROM entries;'));
  const clock = serverEnv($testInfo, 'CLOCK_OVERRIDE_PATH');
  if (clock) {
    rmSync(clock, { force: true });
  }
});
