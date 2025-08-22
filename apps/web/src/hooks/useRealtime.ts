import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';

type QueueItem = { uri: string; addedBy: string };

export function useRealtime(userId: string) {
  const s = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io('http://127.0.0.1:4000/player', {
      transports: ['websocket'],
      auth: { userId }
    });
    s.current = socket;
    return () => socket.disconnect();
  }, [userId]);

  function join(roomId: string) { s.current?.emit('join', roomId); }
  function leave(roomId: string) { s.current?.emit('leave', roomId); }

  // queue
  function updateQueue(roomId: string, queue: QueueItem[]) {
    s.current?.emit('queue:update', { roomId, queue });
  }
  function onQueueSync(cb: (q: QueueItem[]) => void) {
    s.current?.on('queue:sync', cb); return () => s.current?.off('queue:sync', cb);
  }
  function onQueueUpdated(cb: (q: QueueItem[]) => void) {
    s.current?.on('queue:updated', cb); return () => s.current?.off('queue:updated', cb);
  }

  // presence
  function onJoin(cb: (e: { userId: string }) => void) {
    s.current?.on('presence:join', cb); return () => s.current?.off('presence:join', cb);
  }
  function onLeave(cb: (e: { userId: string }) => void) {
    s.current?.on('presence:leave', cb); return () => s.current?.off('presence:leave', cb);
  }

  // player
  function sendCommand(roomId: string, cmd: 'play'|'pause'|'next'|'prev', data?: any) {
    s.current?.emit('player:command', { roomId, cmd, data });
  }
  function onCommand(cb: (e: { cmd: string; data?: any; by: string }) => void) {
    s.current?.on('player:command', cb); return () => s.current?.off('player:command', cb);
  }

  return { join, leave, updateQueue, onQueueSync, onQueueUpdated, onJoin, onLeave, sendCommand, onCommand };
}


// --------------- utilisation en composant ---------------

// const { join, sendQueue, onQueueUpdated } = useRealtime(currentUserId);

// useEffect(() => {
//   join(sessionId);
//   return onQueueUpdated(setQueueState);
// }, [join, onQueueUpdated, sessionId]);