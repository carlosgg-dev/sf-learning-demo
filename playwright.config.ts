import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { freePort } from './tests/support/free-port.ts';

// Workers load this file again: they inherit the port the main process picked.
process.env['ACCEPTANCE_PORT'] ??= String(await freePort());
const port = process.env['ACCEPTANCE_PORT'];
const baseURL = `http://127.0.0.1:${port}`;

const scenariosDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['features/steps/**/*.ts', 'tests/acceptance/accessibility-hooks.ts'],
  outputDir: '.features-gen',
  missingSteps: 'fail-on-gen',
});

export default defineConfig({
  forbidOnly: true,
  reporter: 'list',
  outputDir: 'test-results',
  globalSetup: './tests/acceptance/global-setup.ts',
  use: { ...devices['Desktop Chrome'], baseURL },
  projects: [
    { name: 'scenarios', testDir: scenariosDir },
    { name: 'start-screen', testDir: 'tests/accessibility', testMatch: 'start-screen.spec.ts' },
  ],
  webServer: {
    command: 'node --env-file=.env src/server/seed.ts && node --env-file=.env src/server/main.ts',
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    env: { PORT: port, DATABASE_PATH: '.tmp/acceptance/parking.db' },
  },
});
