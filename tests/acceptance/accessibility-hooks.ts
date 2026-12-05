import { createBdd } from 'playwright-bdd';
import { recordAudit } from '../accessibility/report.ts';

const { AfterStep } = createBdd();

// Audits each state of a screen the scenarios reach. Scenarios that only use the API never open a page.
AfterStep(async ({ page, $step, $testInfo }) => {
  if (page.url().startsWith('http')) {
    await recordAudit(page, `${$testInfo.title} › ${$step.title}`);
  }
});
