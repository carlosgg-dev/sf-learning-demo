import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';

export interface AppDependencies {
  readonly db: DatabaseSync;
  readonly webRoot: string;
  readonly logger: boolean;
}

export function buildApp({ db, webRoot, logger }: AppDependencies): FastifyInstance {
  const app = Fastify({ logger });

  app.get('/api/health', () => {
    db.prepare('SELECT 1').get();
    return { status: 'ok' };
  });

  app.register(fastifyStatic, { root: webRoot });

  return app;
}
