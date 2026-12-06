import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { plateField, TIMEZONE, withDatabase } from './support.ts';

const { Given, When, Then } = createBdd();

function localTime(instant: Temporal.Instant): string {
  return instant.toZonedDateTimeISO(TIMEZONE).toPlainTime().toString({ smallestUnit: 'minute' });
}

Given('I am on the entry screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entrada de vehículos');
});

Given('plate {string} is already inside', async ({ request }, plate: string) => {
  const response = await request.post('/api/entries', { data: { plate } });
  expect(response.status()).toBe(201);
});

Given('plate {string} has entered and its exit was charged', async ({ request }, plate: string) => {
  expect((await request.post('/api/entries', { data: { plate } })).status()).toBe(201);
  const fee = await request.get('/api/exits/fee', { params: { plate } });
  const { amountCents }: { amountCents: number } = await fee.json();
  const exit = await request.post('/api/exits', { data: { plate, amountCents } });
  expect(exit.status()).toBe(201);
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
