import type { RoomData } from '../types/game';

/**
 * Adaptador local en tiempo real (BroadcastChannel + localStorage) que replica
 * exactamente el árbol `rooms/{CODE}` de Firebase Realtime Database cuando el usuario
 * aún no ha creado su archivo `.env` con credenciales de Firebase.
 * Permite probar multijugador entre varias pestañas del navegador sin configuración previa.
 */
const STORAGE_KEY = 'monster_party_local_rooms_v1';
const CHANNEL_NAME = 'monster_party_rtdb_channel';

type RoomListener = (room: RoomData | null) => void;

const listeners = new Map<string, Set<RoomListener>>();
const activePresence = new Set<string>(); // `${code}:${uid}`

const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

function readAllRooms(): Record<string, RoomData> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, RoomData>) : {};
  } catch {
    return {};
  }
}

function writeAllRooms(rooms: Record<string, RoomData>, changedCode: string): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  notifyCode(changedCode, rooms[changedCode] ?? null);
  channel?.postMessage({ type: 'ROOM_UPDATED', code: changedCode });
}

function notifyCode(code: string, data: RoomData | null): void {
  const subs = listeners.get(code);
  if (!subs) return;
  subs.forEach((cb) => cb(data ? structuredClone(data) : null));
}

if (channel) {
  channel.onmessage = (ev: MessageEvent<{ type: string; code: string }>) => {
    if (ev.data?.type === 'ROOM_UPDATED' && ev.data.code) {
      const rooms = readAllRooms();
      notifyCode(ev.data.code, rooms[ev.data.code] ?? null);
    }
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY) {
      const rooms = readAllRooms();
      listeners.forEach((_, code) => {
        notifyCode(code, rooms[code] ?? null);
      });
    }
  });

  // Equivalente local a onDisconnect().remove() al cerrar pestaña
  window.addEventListener('beforeunload', () => {
    if (activePresence.size === 0) return;
    const rooms = readAllRooms();
    const touched = new Set<string>();
    activePresence.forEach((entry) => {
      const [code, uid] = entry.split(':');
      const room = rooms[code];
      if (room?.players?.[uid]) {
        delete room.players[uid];
        const humanLeft = Object.values(room.players).some((p) => !p.isBot);
        if (!humanLeft || Object.keys(room.players).length === 0) {
          delete rooms[code];
        }
        touched.add(code);
      }
    });
    if (touched.size > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
      touched.forEach((code) => channel?.postMessage({ type: 'ROOM_UPDATED', code }));
    }
  });
}

export const localRtdb = {
  getSessionUid(): string {
    const key = 'monster_party_anon_uid';
    let uid = sessionStorage.getItem(key);
    if (!uid) {
      uid = 'local_' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(key, uid);
    }
    return uid;
  },

  getRoom(code: string): RoomData | null {
    const rooms = readAllRooms();
    return rooms[code] ? structuredClone(rooms[code]) : null;
  },

  setRoom(code: string, data: RoomData | null): void {
    const rooms = readAllRooms();
    if (data === null) {
      delete rooms[code];
    } else {
      rooms[code] = data;
    }
    writeAllRooms(rooms, code);
  },

  mutateRoom(code: string, mutator: (room: RoomData) => void): void {
    const rooms = readAllRooms();
    const room = rooms[code];
    if (!room) return;
    mutator(room);
    writeAllRooms(rooms, code);
  },

  registerDisconnectCleanup(code: string, uid: string): void {
    activePresence.add(`${code}:${uid}`);
  },

  cancelDisconnectCleanup(code: string, uid: string): void {
    activePresence.delete(`${code}:${uid}`);
  },

  subscribe(code: string, callback: RoomListener): () => void {
    if (!listeners.has(code)) {
      listeners.set(code, new Set());
    }
    listeners.get(code)!.add(callback);
    callback(this.getRoom(code));
    return () => {
      listeners.get(code)?.delete(callback);
    };
  },
};
