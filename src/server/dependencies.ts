import type { DatabaseSync } from 'node:sqlite';
import type { Clock } from './clock.ts';

export interface RouteDependencies {
  readonly db: DatabaseSync;
  readonly timezone: string;
  readonly now: Clock;
}
