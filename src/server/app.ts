import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { RouteDependencies } from './dependencies.ts';
import { registerEntryRoutes } from './entries.ts';
import { registerExitRoutes } from './exits.ts';

export interface AppDependencies extends RouteDependencies {
  readonly webRoot: string;
  readonly logger: boolean;
}

export function buildApp({ db, webRoot, logger, timezone, now }: AppDependencies): FastifyInstance {
  // Each screen of the interface has its own address; the interface picks the screen to show.
  const app = Fastify({
    logger,
    rewriteUrl: ({ url }) => (url === '/salida' ? '/' : String(url)),
  });

  app.get('/api/health', () => {
    db.prepare('SELECT 1').get();
    return { status: 'ok' };
  });

  registerEntryRoutes(app, { db, timezone, now });
  registerExitRoutes(app, { db, timezone, now });

  app.register(fastifyStatic, { root: webRoot });

  return app;
}
