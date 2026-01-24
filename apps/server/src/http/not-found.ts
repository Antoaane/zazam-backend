import type { FastifyInstance } from 'fastify';

export async function registerNotFound(app: FastifyInstance) {
  app.setNotFoundHandler((req, reply) => {
    reply.code(404).send({
      ok: false,
      error: 'ROUTE_NOT_FOUND',
      method: req.method,
      url: req.url
    });
  });
}
