import { expect, type Page } from '@playwright/test';
import { createBdd, type DataTable } from 'playwright-bdd';
import { chargeExitOf, localInstant, shownEntry, TIMEZONE, withDatabase } from './support.ts';

const { Given, When, Then } = createBdd();

function vehiclesTable(page: Page) {
  return page.getByRole('table', { name: 'Vehículos dentro' });
}

function vehicleRows(page: Page) {
  return vehiclesTable(page).locator('tbody tr');
}

function insideCount(page: Page) {
  return page.getByText(/^Hay \d+ vehículos? dentro\.$/);
}

/** Waits until the screen of vehicles inside has read the list. */
async function listRead(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vehículos dentro');
  await expect(page.getByText('Cargando…')).toHaveCount(0);
}

Given('these vehicles entered:', ({ $testInfo }, table: DataTable) => {
  withDatabase($testInfo, (db) => {
    const insert = db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)');
    for (const row of table.hashes()) {
      insert.run(
        row['plate'] ?? '',
        localInstant(row['entered at'] ?? '')
          .toInstant()
          .toString(),
      );
    }
  });
});

When('I go to the screen of vehicles inside', async ({ page }) => {
  if (!page.url().startsWith('http')) {
    await page.goto('/');
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Dentro' }).click();
  await listRead(page);
  await expect(page.getByRole('link', { name: 'Dentro' })).toHaveAttribute('aria-current', 'page');
});

Given('I am on the screen of vehicles inside', async ({ page }) => {
  await page.goto('/dentro');
  await listRead(page);
});

When('I filter the vehicles inside by {string}', async ({ page }, filter: string) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.getByLabel('Buscar matrícula').pressSequentially(filter);
  await expect(page.getByLabel('Buscar matrícula')).toHaveValue(filter);
  // The filter works on the list already read: typing sends no request.
  expect(requests).toEqual([]);
});

When('the exit of plate {string} is charged', async ({ request }, plate: string) => {
  await chargeExitOf(request, plate);
});

Then('I see that {int} vehicles are inside', async ({ page }, count: number) => {
  await expect(insideCount(page)).toHaveText(`Hay ${count} vehículos dentro.`);
});

Then('I see that {int} vehicle is inside', async ({ page }, count: number) => {
  await expect(insideCount(page)).toHaveText(`Hay ${count} vehículo dentro.`);
});

Then('I see these vehicles inside, in this order:', async ({ page }, table: DataTable) => {
  const expected = table
    .hashes()
    .map((row) => [row['plate'] ?? '', shownEntry(row['entered at'] ?? '')]);
  await expect(vehicleRows(page)).toHaveCount(expected.length);
  for (const [index, cells] of expected.entries()) {
    await expect(vehicleRows(page).nth(index).getByRole('cell')).toHaveText(cells);
  }
});

Then('I see that no vehicle inside matches {string}', async ({ page }, filter: string) => {
  await expect(
    page.getByRole('status').filter({ hasText: 'Ningún vehículo dentro coincide' }),
  ).toHaveText(`Ningún vehículo dentro coincide con «${filter}».`);
  await expect(vehiclesTable(page)).toHaveCount(0);
});

Then(
  'plate {string} is the first vehicle inside, entered at the current time',
  async ({ page }, plate: string) => {
    const now = Temporal.Now.zonedDateTimeISO(TIMEZONE);
    // The entry may have been registered in the minute before this check.
    const entries = [now.subtract({ minutes: 1 }), now].map((time) =>
      shownEntry(time.toPlainDateTime().toString({ smallestUnit: 'minute' }).replace('T', ' ')),
    );
    const cells = vehicleRows(page).first().getByRole('cell');
    await expect(cells.first()).toHaveText(plate);
    await expect(cells.last()).toHaveText(new RegExp(`^(${entries.join('|')})$`));
  },
);

Then('plate {string} is not in the list of vehicles inside', async ({ page }, plate: string) => {
  await expect(vehicleRows(page).first()).toBeVisible();
  await expect(vehiclesTable(page).getByRole('cell', { name: plate, exact: true })).toHaveCount(0);
});

Then('I see that no vehicle is inside', async ({ page }) => {
  await expect(page.getByText('No hay vehículos dentro.', { exact: true })).toBeVisible();
  await expect(insideCount(page)).toHaveCount(0);
  await expect(page.getByLabel('Buscar matrícula')).toHaveCount(0);
  await expect(vehiclesTable(page)).toHaveCount(0);
});
