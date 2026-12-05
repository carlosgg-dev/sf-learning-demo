// Gate "coverage": merges the coverage of the unit and integration runs and applies the threshold.
import { readFileSync } from 'node:fs';
import libCoverage from 'istanbul-lib-coverage';

const THRESHOLD_PERCENT = 90;
const REPORTS = [
  'reports/coverage/unit/coverage-final.json',
  'reports/coverage/integration/coverage-final.json',
];

const coverage = libCoverage.createCoverageMap({});
for (const report of REPORTS) {
  coverage.merge(JSON.parse(readFileSync(report, 'utf8')));
}

if (coverage.files().length === 0) {
  console.error('coverage: no files measured');
  process.exit(1);
}

const summary = coverage.getCoverageSummary();
const failures = (['lines', 'branches'] as const)
  .filter((metric) => summary[metric].pct < THRESHOLD_PERCENT)
  .map((metric) => `${metric}: ${summary[metric].pct}% < ${THRESHOLD_PERCENT}%`);

if (failures.length > 0) {
  const uncovered = coverage
    .files()
    .filter((file) => coverage.fileCoverageFor(file).toSummary().lines.pct < 100);
  console.error([...failures, 'Files with uncovered lines:', ...uncovered].join('\n'));
  process.exit(1);
}
console.log(`coverage: lines ${summary.lines.pct}%, branches ${summary.branches.pct}%`);
