import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parseEnv } from 'node:util';
import { expect, type Page, type TestInfo } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Before, Given, When, Then } = createBdd();

const TIMEZONE = parseEnv(readFileSync('.env', 'utf8'))['PARKING_TIMEZONE'] ?? '';

// Opens the database of the app that acceptance starts (webServer of playwright.config.ts).
function withDatabase<T>(testInfo: TestInfo, use: (db: DatabaseSync) => T): T {
  const path = testInfo.config.webServer?.env?.['DATABASE_PATH'];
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

function plateField(page: Page) {
  return page.getByLabel('Matrícula');
}

function localTime(instant: Temporal.Instant): string {
  return instant.toZonedDateTimeISO(TIMEZONE).toPlainTime().toString({ smallestUnit: 'minute' });
}

// Each scenario starts with no vehicle inside.
Before(({ $testInfo }) => {
  withDatabase($testInfo, (db) => db.exec('DELETE FROM entries'));
});

Given('I am on the entry screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entrada de vehículos');
});

Given('plate {string} is already inside', async ({ request }, plate: string) => {
  const response = await request.post('/api/entries', { data: { plate } });
  expect(response.status()).toBe(201);
});

When('I register the entry of plate {string}', async ({ page }, plate: string) => {
  await plateField(page).fill(plate);
  const answer = page.waitForResponse('**/api/entries');
  await page.getByRole('button', { name: 'Registrar entrada' }).click();
  await answer;
  await expect(page.getByRole('button')).toHaveText('Registrar entrada');
});

Then('I see that plate {string} entered at the current time', async ({ page }, plate: string) => {
  const now = Temporal.Now.instant();
  // The entry may have been registered in the minute before this check.
  const times = [now.subtract({ minutes: 1 }), now].map(localTime).join('|');
  await expect(page.getByRole('status')).toHaveText(
    new RegExp(`^Entrada registrada\\. ${plate} a las (${times})\\.$`),
  );
  await expect(page.getByRole('alert')).toBeEmpty();
});

Then('the plate field is empty and ready for the next vehicle', async ({ page }) => {
  await expect(plateField(page)).toHaveValue('');
  await expect(plateField(page)).toBeFocused();
  await expect(plateField(page)).not.toHaveAttribute('aria-invalid', 'true');
});

Then('I see that plate {string} is already inside', async ({ page }, plate: string) => {
  await expect(plateField(page)).toHaveAccessibleDescription(`${plate} ya está dentro.`);
  await expect(plateField(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('status')).toBeEmpty();
});

Then('no new entry is registered for plate {string}', ({ $testInfo }, plate: string) => {
  const entries = withDatabase($testInfo, (db) =>
    db.prepare('SELECT id FROM entries WHERE plate = ?').all(plate),
  );
  expect(entries).toHaveLength(1);
});

Then('I see that the plate is not valid', async ({ page }) => {
  await expect(plateField(page)).toHaveAccessibleDescription(
    'La matrícula no es válida. Usa de 2 a 10 letras o números.',
  );
  await expect(plateField(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('status')).toBeEmpty();
});

Then('the plate field keeps {string} so I can correct it', async ({ page }, plate: string) => {
  await expect(plateField(page)).toHaveValue(plate);
  await expect(plateField(page)).toBeFocused();
});
