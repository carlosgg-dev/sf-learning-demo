import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { RouteDependencies } from './dependencies.ts';
import { registerEntryRoutes } from './entries.ts';
import { registerExitRoutes } from './exits.ts';
import { registerVehiclesInsideRoutes } from './vehicles-inside.ts';

/** The addresses of the screens other than the start one. */
const SCREENS = new Set(['/salida', '/dentro']);

export interface AppDependencies extends RouteDependencies {
  readonly webRoot: string;
  readonly logger: boolean;
}

export function buildApp({ db, webRoot, logger, timezone, now }: AppDependencies): FastifyInstance {
  // Each screen of the interface has its own address; the interface picks the screen to show.
  const app = Fastify({
    logger,
    rewriteUrl: ({ url }) => (SCREENS.has(String(url)) ? '/' : String(url)),
  });

  app.get('/api/health', () => {
    db.prepare('SELECT 1').get();
    return { status: 'ok' };
  });

  registerEntryRoutes(app, { db, timezone, now });
  registerExitRoutes(app, { db, timezone, now });
  registerVehiclesInsideRoutes(app, { db, timezone, now });

  app.register(fastifyStatic, { root: webRoot });

  return app;
}
