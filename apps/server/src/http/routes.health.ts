import type { FastifyInstance } from 'fastify';
import { version } from '../version.js';

export async function registerHealthRoutes(app: FastifyInstance) {
  app.get('/health', async () => ({ ok: true, version, ts: Date.now() }));
}
