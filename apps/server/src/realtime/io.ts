import type { FastifyInstance } from 'fastify';
import { createServer } from 'http';
import { Server as IOServer } from 'socket.io';
import { allowedOrigins } from '../utils/env.js';
import { registerPlayerNamespace } from './namespaces/player.js';

export function createHttpAndIo(app: FastifyInstance) {
  const httpServer = createServer(app.server);

  const io = new IOServer(httpServer, {
    cors: { origin: allowedOrigins }
  });

  // Namespaces
  registerPlayerNamespace(io.of('/player'));

  return { httpServer, io };
}
