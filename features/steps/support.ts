import { readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseEnv } from 'node:util';
import type { Page, TestInfo } from '@playwright/test';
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
