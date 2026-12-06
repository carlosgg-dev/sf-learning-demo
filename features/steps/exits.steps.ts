import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { clockFile, localInstant, plateField, withDatabase } from './support.ts';

const { Before, Given, When, Then } = createBdd();

/** "€5.00" of the scenarios in cents. */
function centsOf(amount: string): number {
  const [, euros, cents] = /^€(\d+)\.(\d{2})$/.exec(amount) ?? [];
  if (euros === undefined || cents === undefined) {
    throw new Error(`Not an amount such as "€5.00": ${amount}`);
  }
  return Number(euros) * 100 + Number(cents);
}

/** "€5.00" of the scenarios as the interface shows it: "5,00 €". */
function shownAmount(amount: string): string {
  return `${amount.slice(1).replace('.', ',')} €`;
}

/** "2026-12-05 09:10" of the scenarios as the interface shows it: "05/12/2026 09:10". */
function shownEntry(localTime: string): string {
  const [date = '', time = ''] = localTime.split(' ');
  return `${date.split('-').toReversed().join('/')} ${time}`;
}

function chargePanel(page: Page, plate: string) {
  return page.getByRole('region', { name: `Cobro de ${plate}` });
}

function chargedExits(testInfo: TestInfo, plate: string) {
  return withDatabase(testInfo, (db) =>
    db
      .prepare(
        `SELECT exits.amount_cents FROM exits JOIN entries ON entries.id = exits.entry_id
         WHERE entries.plate = ?`,
      )
      .all(plate),
  );
}

// The answer of the last fee calculated through the API, per scenario. A retry keeps the testId of
// the run it repeats, so each scenario starts with none.
const calculatedFees = new Map<string, number>();

Before(() => {
  calculatedFees.clear();
});

Given('plate {string} entered at {string}', ({ $testInfo }, plate: string, at: string) => {
  const enteredAt = localInstant(at).toInstant().toString();
  withDatabase($testInfo, (db) =>
    db.prepare('INSERT INTO entries (plate, entered_at) VALUES (?, ?)').run(plate, enteredAt),
  );
});

Given('it is now {string}', ({ $testInfo }, now: string) => {
  const path = clockFile($testInfo);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, localInstant(now).toString({ timeZoneName: 'never' }));
});

Given('I am on the exit screen', async ({ page }) => {
  await page.goto('/salida');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Salida de vehículos');
});

When('I look up the exit of plate {string}', async ({ page }, plate: string) => {
  await plateField(page).fill(plate);
  const answer = page.waitForResponse('**/api/exits/fee?**');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await answer;
  await expect(page.getByText('Buscando…')).toHaveCount(0);
});

When('I mark the ticket as lost', async ({ page }) => {
  const answer = page.waitForResponse('**/api/exits/fee?**');
  await page.getByLabel('Ticket perdido').check();
  await answer;
  await expect(page.getByText('Cargando…')).toHaveCount(0);
});

When('I charge the exit', async ({ page }) => {
  const answer = page.waitForResponse(
    (response) => response.url().endsWith('/api/exits') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Cobrar salida' }).click();
  await answer;
  await expect(page.getByText('Cobrando…')).toHaveCount(0);
});

Then(
  'I see that plate {string} entered at {string} and has to pay {string}',
  async ({ page }, plate: string, enteredAt: string, amount: string) => {
    await expect(chargePanel(page, plate).locator('.charge-panel__item')).toHaveText([
      `Matrícula${plate}`,
      `Entrada${shownEntry(enteredAt)}`,
      `Total a cobrar${shownAmount(amount)}`,
    ]);
    await expect(plateField(page)).not.toHaveAttribute('aria-invalid', 'true');
  },
);

Then(
  'I see that the exit of plate {string} is charged with {string}',
  async ({ page, $testInfo }, plate: string, amount: string) => {
    await expect(page.getByRole('status')).toHaveText(
      `Salida cobrada. ${plate}, ${shownAmount(amount)}.`,
    );
    await expect(page.getByRole('alert')).toBeEmpty();
    await expect(chargePanel(page, plate)).toHaveCount(0);
    expect(chargedExits($testInfo, plate)).toEqual([{ amount_cents: centsOf(amount) }]);
  },
);

Then('plate {string} is no longer inside', async ({ request }, plate: string) => {
  const response = await request.get('/api/exits/fee', { params: { plate } });
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual({ error: 'not_inside', plate });
});

Then(
  'I see that the fee of plate {string} is now {string} and the exit is not charged yet',
  async ({ page, $testInfo }, plate: string, amount: string) => {
    await expect(page.getByRole('alert')).toHaveText(
      `No se ha cobrado: el importe ha cambiado. Ahora son ${shownAmount(amount)}. ` +
        'Díselo al conductor y vuelve a cobrar.',
    );
    await expect(chargePanel(page, plate).locator('.charge-panel__amount')).toHaveText(
      shownAmount(amount),
    );
    expect(chargedExits($testInfo, plate)).toEqual([]);
  },
);

Then('I see that plate {string} is not inside', async ({ page }, plate: string) => {
  await expect(plateField(page)).toHaveAccessibleDescription(`${plate} no está dentro.`);
  await expect(plateField(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('region')).toHaveCount(0);
});

Then('nothing is charged', async ({ page, $testInfo }) => {
  await expect(page.getByRole('status')).toBeEmpty();
  expect(withDatabase($testInfo, (db) => db.prepare('SELECT id FROM exits').all())).toEqual([]);
});

async function calculateFee(
  request: APIRequestContext,
  testInfo: TestInfo,
  plate: string,
  lostTicket: boolean,
) {
  const response = await request.get('/api/exits/fee', {
    params: { plate, lostTicket: String(lostTicket) },
  });
  expect(response.status()).toBe(200);
  const { amountCents }: { amountCents: number } = await response.json();
  calculatedFees.set(testInfo.testId, amountCents);
}

When(
  'the exit fee of plate {string} is calculated',
  async ({ request, $testInfo }, plate: string) => {
    await calculateFee(request, $testInfo, plate, false);
  },
);

When(
  'the exit fee of plate {string} is calculated with the ticket lost',
  async ({ request, $testInfo }, plate: string) => {
    await calculateFee(request, $testInfo, plate, true);
  },
);

Then('the fee is {string}', ({ $testInfo }, fee: string) => {
  expect(calculatedFees.get($testInfo.testId)).toBe(centsOf(fee));
});
