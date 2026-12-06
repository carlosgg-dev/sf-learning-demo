import { fileURLToPath } from 'node:url';
import { buildApp } from './app.ts';
import { fileClock, systemClock } from './clock.ts';
import { readConfig } from './config.ts';
import { openDatabase } from './database.ts';

const config = readConfig(process.env);
const db = openDatabase(config.databasePath);
const webRoot = fileURLToPath(new URL('../../dist/web', import.meta.url));

const app = buildApp({
  db,
  webRoot,
  logger: true,
  timezone: config.timezone,
  now: config.clockOverridePath ? fileClock(config.clockOverridePath) : systemClock,
});
await app.listen({ port: config.port, host: '127.0.0.1' });
