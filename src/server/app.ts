import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { registerEntryRoutes, type EntryDependencies } from './entries.ts';

export interface AppDependencies extends EntryDependencies {
  readonly webRoot: string;
  readonly logger: boolean;
}

export function buildApp({ db, webRoot, logger, timezone, now }: AppDependencies): FastifyInstance {
  const app = Fastify({ logger });

  app.get('/api/health', () => {
    db.prepare('SELECT 1').get();
    return { status: 'ok' };
  });

  registerEntryRoutes(app, { db, timezone, now });

  app.register(fastifyStatic, { root: webRoot });

  return app;
}
