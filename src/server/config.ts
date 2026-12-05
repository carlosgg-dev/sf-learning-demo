export interface Config {
  readonly port: number;
  readonly databasePath: string;
  readonly timezone: string;
}

const MAX_PORT = 65535;

export function readConfig(env: NodeJS.ProcessEnv): Config {
  return {
    port: readPort(env['PORT']),
    databasePath: readRequired(env, 'DATABASE_PATH'),
    timezone: readTimezone(readRequired(env, 'PARKING_TIMEZONE')),
  };
}

function readRequired(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function readPort(value: string | undefined): number {
  const port = Number(value);
  if (!value || !Number.isInteger(port) || port < 0 || port > MAX_PORT) {
    throw new Error(`PORT must be an integer between 0 and ${MAX_PORT}, got "${value ?? ''}"`);
  }
  return port;
}

function readTimezone(value: string): string {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    throw new Error(`PARKING_TIMEZONE is not a valid IANA time zone: "${value}"`);
  }
}
