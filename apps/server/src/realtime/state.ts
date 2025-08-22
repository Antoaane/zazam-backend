type UserId = string;
type RoomId = string;

export type QueueItem = { uri: string; addedBy: UserId; };
export type RoomState = {
  queue: QueueItem[];
  members: Set<UserId>;
};

const rooms = new Map<RoomId, RoomState>();

export function ensureRoom(roomId: RoomId): RoomState {
  let r = rooms.get(roomId);
  if (!r) {
    r = { queue: [], members: new Set<UserId>() };
    rooms.set(roomId, r);
  }
  return r;
}

export function getRoom(roomId: RoomId) {
  return rooms.get(roomId);
}

export function joinRoom(roomId: RoomId, userId: UserId) {
  const r = ensureRoom(roomId);
  r.members.add(userId);
  return r;
}

export function leaveRoom(roomId: RoomId, userId: UserId) {
  const r = rooms.get(roomId);
  if (!r) return;
  r.members.delete(userId);
  // option: cleanup si plus personne
  if (r.members.size === 0) rooms.delete(roomId);
}
