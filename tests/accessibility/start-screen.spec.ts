import { test } from '@playwright/test';
import { recordAudit } from './report.ts';

test('start screen', async ({ page }) => {
  await page.goto('/');
  await recordAudit(page, 'start screen');
});
