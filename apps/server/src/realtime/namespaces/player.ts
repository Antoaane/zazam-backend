import type { Namespace, Socket } from 'socket.io';
import { allowedOrigins } from '../../utils/env.js';
import { ensureRoom, joinRoom, leaveRoom, type QueueItem } from '../state.js';

type AuthedSocket = Socket & { data: { userId: string } };

function authHandshake(socket: Socket): string {
  // Auth simple: reçoit userId en handshake.auth (tu peux passer un JWT et le vérifier ici)
  const userId = String(socket.handshake.auth?.userId || '');
  if (!userId) throw new Error('unauthorized');
  return userId;
}

export function registerPlayerNamespace(io: Namespace) {
  io.use((socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;
      if (origin && !allowedOrigins.includes(origin)) {
        return next(new Error('origin not allowed'));
      }
      (socket as AuthedSocket).data = { userId: authHandshake(socket) };
      next();
    } catch (e) { next(e as Error); }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const { userId } = socket.data;

    socket.on('join', (roomId: string) => {
      socket.join(roomId);
      joinRoom(roomId, userId);
      socket.to(roomId).emit('presence:join', { userId });
      const state = ensureRoom(roomId);
      socket.emit('queue:sync', state.queue); // renvoyer l’état actuel au nouveau
    });

    socket.on('leave', (roomId: string) => {
      socket.leave(roomId);
      leaveRoom(roomId, userId);
      socket.to(roomId).emit('presence:leave', { userId });
    });

    socket.on('queue:update', (payload: { roomId: string; queue: QueueItem[] }) => {
      const { roomId, queue } = payload;
      const state = ensureRoom(roomId);
      state.queue = queue;
      socket.to(roomId).emit('queue:updated', state.queue);
    });

    socket.on('player:command', (payload: { roomId: string; cmd: 'play'|'pause'|'next'|'prev'; data?: any }) => {
      // broadcast aux autres membres
      socket.to(payload.roomId).emit('player:command', { cmd: payload.cmd, data: payload.data, by: userId });
    });

    socket.on('disconnect', () => {
      // Option : si tu trackes la room courante de chacun, émettre presence:leave ici
    });
  });
}
