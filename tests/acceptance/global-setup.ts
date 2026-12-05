import { rmSync } from 'node:fs';
import { ACCESSIBILITY_REPORT_DIR } from '../accessibility/report.ts';

// The accessibility gate reads what this run records, never the result of an earlier run.
export default function globalSetup(): void {
  rmSync(ACCESSIBILITY_REPORT_DIR, { recursive: true, force: true });
}
