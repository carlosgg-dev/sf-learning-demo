import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

const validEnv = {
  PORT: '3000',
  DATABASE_PATH: 'data/parking.db',
  PARKING_TIMEZONE: 'Europe/Madrid',
};

describe('readConfig', () => {
  it('reads a valid environment', () => {
    expect(readConfig(validEnv)).toEqual({
      port: 3000,
      databasePath: 'data/parking.db',
      timezone: 'Europe/Madrid',
      clockOverridePath: undefined,
    });
  });

  it('reads the path of the clock override when it is set', () => {
    expect(
      readConfig({ ...validEnv, CLOCK_OVERRIDE_PATH: '.tmp/qa-clock' }).clockOverridePath,
    ).toBe('.tmp/qa-clock');
  });

  it.each(['0', '65535'])('accepts the boundary port %s', (port) => {
    expect(readConfig({ ...validEnv, PORT: port }).port).toBe(Number(port));
  });

  it.each([undefined, '', 'abc', '-1', '65536', '30.5'])('rejects the port %s', (port) => {
    expect(() => readConfig({ ...validEnv, PORT: port })).toThrow(
      `PORT must be an integer between 0 and 65535, got "${port ?? ''}"`,
    );
  });

  it.each(['DATABASE_PATH', 'PARKING_TIMEZONE'])('requires %s', (name) => {
    expect(() => readConfig({ ...validEnv, [name]: '' })).toThrow(`${name} is required`);
  });

  it('rejects an unknown time zone', () => {
    expect(() => readConfig({ ...validEnv, PARKING_TIMEZONE: 'Mars/Olympus' })).toThrow(
      'PARKING_TIMEZONE is not a valid IANA time zone: "Mars/Olympus"',
    );
  });
});
