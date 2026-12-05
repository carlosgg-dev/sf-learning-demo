import { AxeBuilder } from '@axe-core/playwright';
import type { ElementHandle, Page } from '@playwright/test';
import { judgeFocus, readFocusLook } from './focus.ts';

// WCAG level AA (ARCHITECTURE.md). The checker covers its rules, target size (2.5.8) included;
// focus visible (2.4.7) and reflow (1.4.10) are measured here.
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const VIEWPORTS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'desktop', width: 1280, height: 800 },
];
const REFLOW_VIEWPORT = { name: 'reflow 320px', width: 320, height: 640 };
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface Finding {
  readonly rule: string;
  readonly target: string;
  readonly detail: string;
}

export interface ViewportAudit {
  readonly viewport: string;
  readonly findings: readonly Finding[];
}

/** Audits the current state at phone and desktop width, then restores the page as it was. */
export async function auditPage(page: Page): Promise<ViewportAudit[]> {
  const original = page.viewportSize();
  const audits: ViewportAudit[] = [];
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    audits.push({
      viewport: viewport.name,
      findings: [...(await checkerFindings(page)), ...(await focusFindings(page))],
    });
  }
  await page.setViewportSize(REFLOW_VIEWPORT);
  audits.push({ viewport: REFLOW_VIEWPORT.name, findings: await reflowFindings(page) });
  if (original) {
    await page.setViewportSize(original);
  }
  return audits;
}

async function checkerFindings(page: Page): Promise<Finding[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      rule: violation.id,
      target: node.target.join(' '),
      detail: violation.help,
    })),
  );
}

async function reflowFindings(page: Page): Promise<Finding[]> {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  return overflows
    ? [{ rule: 'reflow', target: 'page', detail: 'needs horizontal scroll at 320 px wide' }]
    : [];
}

async function focusFindings(page: Page): Promise<Finding[]> {
  const previouslyFocused = await page.evaluateHandle(() => document.activeElement);
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  const elements = await page.$$(FOCUSABLE);
  const before = await Promise.all(elements.map((element) => element.evaluate(readFocusLook)));
  const findings: Finding[] = [];
  for (let step = 0; step < elements.length; step++) {
    await page.keyboard.press('Tab');
    const index = await page.evaluate(
      (all) => all.findIndex((candidate) => candidate === document.activeElement),
      elements,
    );
    const element = elements[index];
    const lookBefore = before[index];
    if (element && lookBefore) {
      const problem = judgeFocus(lookBefore, await element.evaluate(readFocusLook));
      if (problem) {
        findings.push({ rule: 'focus-visible', target: await describe(element), detail: problem });
      }
    }
  }
  await previouslyFocused.evaluate((element) => {
    if (element instanceof HTMLElement) {
      element.focus();
    }
  });
  return findings;
}

function describe(element: ElementHandle<Element>): Promise<string> {
  return element.evaluate((node) => node.outerHTML.slice(0, 120));
}
