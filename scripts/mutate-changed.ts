// Gate "mutation" (incremental): mutates only the files of CHANGED_FILES within the "mutate" scope
// of stryker.config.mjs, and passes when none of them is in scope.
import { spawnSync } from 'node:child_process';
import { matchesGlob } from 'node:path';
import strykerConfig from '../stryker.config.mjs';

const mutate = strykerConfig.mutate ?? [];
const included = mutate.filter((pattern) => !pattern.startsWith('!'));
const excluded = mutate.filter((pattern) => pattern.startsWith('!')).map((p) => p.slice(1));

const inScope = (file: string) =>
  included.some((pattern) => matchesGlob(file, pattern)) &&
  !excluded.some((pattern) => matchesGlob(file, pattern));

const files = (process.env['CHANGED_FILES'] ?? '')
  .split('\n')
  .filter((file) => file && inScope(file));

if (files.length === 0) {
  console.log('mutation: no changed file in scope');
  process.exit(0);
}

const result = spawnSync('npx', ['stryker', 'run', '--mutate', files.join(',')], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
