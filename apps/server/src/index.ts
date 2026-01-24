import Fastify from 'fastify';
import cors from '@fastify/cors';
import { env, allowedOrigins } from './utils/env.js';
import { registerNotFound } from './http/not-found.js';
import { registerHealthRoutes } from './http/routes.health.js';
import { createHttpAndIo } from './realtime/io.js';
import { log } from './utils/logger.js';

const app = Fastify({ logger: false });

await app.register(cors, {
  origin: allowedOrigins,
  credentials: true
});

await registerHealthRoutes(app);
await registerNotFound(app); 

const { httpServer } = createHttpAndIo(app);

httpServer.listen(env.PORT, '0.0.0.0', () => {
  log.info(`HTTP+WS listening on http://localhost:${env.PORT}`);
});
