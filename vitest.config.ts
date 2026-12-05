import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/**/*.integration.test.ts'],
        },
      },
      {
        test: {
          name: 'integration',
          include: ['src/**/*.integration.test.ts'],
        },
      },
    ],
    // Each gate run writes its raw report; scripts/check-coverage.ts merges them and applies the
    // threshold, so the unit and integration gates fail only on their own tests.
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts', 'src/server/**/*.ts', 'src/web/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/server/main.ts', 'src/server/seed.ts'],
      reporter: ['json'],
      reportOnFailure: true,
      clean: true,
    },
  },
});
