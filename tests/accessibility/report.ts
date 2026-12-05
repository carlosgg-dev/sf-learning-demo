import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { auditPage } from './audit.ts';

export const ACCESSIBILITY_REPORT_DIR = 'reports/accessibility';

/** Records the audit of the current state without failing: the accessibility gate judges it. */
export async function recordAudit(page: Page, state: string): Promise<void> {
  const audits = await auditPage(page);
  mkdirSync(ACCESSIBILITY_REPORT_DIR, { recursive: true });
  writeFileSync(
    join(ACCESSIBILITY_REPORT_DIR, `${randomUUID()}.json`),
    JSON.stringify({ state, url: page.url(), audits }, null, 2),
  );
}
