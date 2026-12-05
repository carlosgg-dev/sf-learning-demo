// Gate "accessibility": fails on any finding the acceptance run recorded, or when it recorded none.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ViewportAudit } from './audit.ts';
import { ACCESSIBILITY_REPORT_DIR } from './report.ts';

interface Recorded {
  readonly state: string;
  readonly url: string;
  readonly audits: readonly ViewportAudit[];
}

const files = existsSync(ACCESSIBILITY_REPORT_DIR) ? readdirSync(ACCESSIBILITY_REPORT_DIR) : [];
if (files.length === 0) {
  console.error(
    `accessibility: nothing recorded in ${ACCESSIBILITY_REPORT_DIR}; run acceptance first`,
  );
  process.exit(1);
}

const problems = files.flatMap((file) => {
  const recorded: Recorded = JSON.parse(readFileSync(join(ACCESSIBILITY_REPORT_DIR, file), 'utf8'));
  return recorded.audits.flatMap(({ viewport, findings }) =>
    findings.map((f) => `${recorded.state} [${viewport}] ${f.rule} at ${f.target}: ${f.detail}`),
  );
});

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`accessibility: ${files.length} state(s) audited, no findings`);
