/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.ts' },
  mutate: [
    'src/domain/**/*.ts',
    'src/server/**/*.ts',
    'src/web/**/*.ts',
    '!src/**/*.test.ts',
    '!src/server/main.ts',
    '!src/server/seed.ts',
  ],
  coverageAnalysis: 'perTest',
  thresholds: { high: 100, low: 100, break: 100 },
  reporters: ['clear-text'],
  tempDirName: '.stryker-tmp',
  cleanTempDir: 'always',
  // Stryker rewrites the tsconfig with the JavaScript API of TypeScript, which TypeScript 7 no longer
  // ships. A file that does not exist skips the rewrite; tsconfig.json has no extends or references.
  tsconfigFile: 'no-tsconfig-rewrite.json',
};
