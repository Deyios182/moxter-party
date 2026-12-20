import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  linkWithPopup,
  type User,
} from 'firebase/auth';
import {
  ref,
  set,
  get,
  update,
  remove,
  onValue,
  onDisconnect,
  type OnDisconnect,
} from 'firebase/database';
import { auth, db, googleProvider, isFirebaseConfigured } from './config';
import { localRtdb } from './localFallback';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOMB_COOLDOWN_MS,
  OUTFIT_CATALOG,
  ACCESSORY_CATALOG,
  EMOTE_CATALOG,
  PLUSHIE_PALETTE,
  PLUSHIE_SPECIES_LIST,
  type KamikazeCatState,
  type MinigameId,
  type MinigameRuntimeState,
  type MoxterChaosEvent,
  type MoxterSpellType,
  type PlayerCustomization,
  type PlayerState,
  type RoomData,
} from '../types/game';
import type { PartyMatchMode, WagerEntry } from '../types/social';

export interface AuthSession {
  uid: string;
  isAnonymous: boolean;
  displayName: string | null;
  mode: 'firebase' | 'local_fallback';
}

let serverTimeOffsetMs = 0;

if (isFirebaseConfigured && db) {
  try {
    onValue(ref(db, '.info/serverTimeOffset'), (snap) => {
      const val = snap.val();
      if (typeof val === 'number' && Number.isFinite(val)) {
        serverTimeOffsetMs = val;
      }
    });
  } catch {
    // ignore
  }
}

/**
 * Devuelve la hora sincronizada con el servidor de Firebase (ms) para evitar
 * desfases de reloj entre las PCs/celulares de distintos jugadores.
 */
export function getServerNow(): number {
  return Date.now() + serverTimeOffsetMs;
}

const activeDisconnectRefs = new Map<string, OnDisconnect>();



export async function ensureAuthSession(): Promise<AuthSession> {
  if (!isFirebaseConfigured || !auth) {
    return {
      uid: localRtdb.getSessionUid(),
      isAnonymous: true,
      displayName: null,
      mode: 'local_fallback',
    };
  }

  const existingUser = await new Promise<User | null>((resolve) => {
    const unsub = onAuthStateChanged(auth!, (user) => {
      unsub();
      resolve(user);
    });
  });

  if (existingUser) {
    return {
      uid: existingUser.uid,
      isAnonymous: existingUser.isAnonymous,
      displayName: existingUser.displayName,
      mode: 'firebase',
    };
  }

  const credential = await signInAnonymously(auth);
  return {
    uid: credential.user.uid,
    isAnonymous: credential.user.isAnonymous,
    displayName: credential.user.displayName,
    mode: 'firebase',
  };
}

export async function upgradeToGoogleAuth(): Promise<AuthSession> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      'Configura tus variables VITE_FIREBASE_* en un archivo .env para habilitar Google Auth.'
    );
  }

  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      const linked = await linkWithPopup(auth.currentUser, googleProvider);
      return {
        uid: linked.user.uid,
        isAnonymous: false,
        displayName: linked.user.displayName,
        mode: 'firebase',
      };
    }
    const signed = await signInWithPopup(auth, googleProvider);
    return {
      uid: signed.user.uid,
      isAnonymous: false,
      displayName: signed.user.displayName,
      mode: 'firebase',
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/credential-already-in-use') {
      const signed = await signInWithPopup(auth, googleProvider);
      return {
        uid: signed.user.uid,
        isAnonymous: false,
        displayName: signed.user.displayName,
        mode: 'firebase',
      };
    }
    throw err;
  }
}

function randomFourLetterCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += letters[Math.floor(Math.random() * letters.length)];
  }
  return result;
}

function createInitialPlayerState(
  profile: PlayerCustomization,
  index = 0
): PlayerState {
  const angle = (index * Math.PI * 2) / 6;
  const spawnX = Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * 180);
  const spawnY = Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * 140);

  return {
    name: profile.name.trim().slice(0, 16) || 'Peluche',
    color: profile.color,
    species: profile.species,
    outfit: profile.outfit ?? 'punk_vest',
    accessory: profile.accessory ?? 'punk_cap',
    emote: profile.emote ?? 'rock',
    ready: true,
    x: spawnX,
    y: spawnY,
    facingX: 1,
    facingY: 0,
    alive: true,
    score: 0,
    isBomb: false,
  };
}

async function setupFirebaseDisconnect(code: string, uid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    localRtdb.registerDisconnectCleanup(code, uid);
    return;
  }

  const key = `${code}:${uid}`;
  const playerRef = ref(db, `rooms/${code}/players/${uid}`);
  const disconnectHandler = onDisconnect(playerRef);
  await disconnectHandler.remove();
  activeDisconnectRefs.set(key, disconnectHandler);
}

export async function createRoom(
  uid: string,
  profile: PlayerCustomization
): Promise<string> {
  let code = randomFourLetterCode();

  const initialRoom: RoomData = {
    status: 'lobby',
    hostId: uid,
    minigame: 'hot_potato',
    matchMode: 'ffa',
    isPublicSummon: false,
    wagers: {},
    stealModeAccepted: false,
    roundEndsAt: 0,
    winnerId: null,
    moxterMagicEnabled: true,
    moxterChaos: null,
    bombTransferredAt: 0,
    lastExplosion: null,
    lastTransfer: null,
    players: {
      [uid]: createInitialPlayerState(profile, 0),
    },
  };

  if (isFirebaseConfigured && db) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const snap = await get(ref(db, `rooms/${code}`));
      if (!snap.exists()) break;
      code = randomFourLetterCode();
    }
    await set(ref(db, `rooms/${code}`), initialRoom);
    await setupFirebaseDisconnect(code, uid);
    return code;
  }

  while (localRtdb.getRoom(code)) {
    code = randomFourLetterCode();
  }
  localRtdb.setRoom(code, initialRoom);
  await setupFirebaseDisconnect(code, uid);
  return code;
}

export async function joinRoom(
  rawCode: string,
  uid: string,
  profile: PlayerCustomization
): Promise<string> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) {
    throw new Error('El código del portal debe tener exactamente 4 letras.');
  }

  if (isFirebaseConfigured && db) {
    const roomSnap = await get(ref(db, `rooms/${code}`));
    if (!roomSnap.exists()) {
      throw new Error(`Moxter no encontró ningún portal abierto con "${code}".`);
    }

    const room = roomSnap.val() as RoomData;
    const existingCount = Object.keys(room.players ?? {}).length;
    if (existingCount >= 10 && !room.players?.[uid]) {
      throw new Error('¡El portal está lleno (máximo 10 peluches)!');
    }

    const playerState = createInitialPlayerState(profile, existingCount);
    if (room.status === 'playing') {
      playerState.alive = false;
    }

    await set(ref(db, `rooms/${code}/players/${uid}`), playerState);
    await setupFirebaseDisconnect(code, uid);
    return code;
  }

  const room = localRtdb.getRoom(code);
  if (!room) {
    throw new Error(`Moxter no encontró ningún portal abierto con "${code}".`);
  }
  const existingCount = Object.keys(room.players ?? {}).length;
  const playerState = createInitialPlayerState(profile, existingCount);
  if (room.status === 'playing') {
    playerState.alive = false;
  }
  localRtdb.mutateRoom(code, (r) => {
    r.players[uid] = playerState;
  });
  await setupFirebaseDisconnect(code, uid);
  return code;
}

export function subscribeToRoom(
  code: string,
  currentUid: string,
  onRoomChange: (room: RoomData | null) => void
): () => void {
  const handleSnapshot = (room: RoomData | null) => {
    if (!room || !room.players || Object.keys(room.players).length === 0) {
      onRoomChange(null);
      return;
    }

    if (!room.players[room.hostId]) {
      const humanIds = Object.entries(room.players)
        .filter(([, p]) => !p.isBot)
        .map(([id]) => id)
        .sort();

      if (humanIds.length === 0) {
        if (isFirebaseConfigured && db) {
          void remove(ref(db, `rooms/${code}`));
        } else {
          localRtdb.setRoom(code, null);
        }
        onRoomChange(null);
        return;
      }

      const nextHost = humanIds[0];
      if (nextHost === currentUid) {
        if (isFirebaseConfigured && db) {
          void update(ref(db, `rooms/${code}`), { hostId: nextHost });
        } else {
          localRtdb.mutateRoom(code, (r) => {
            r.hostId = nextHost;
          });
        }
      }
    }

    onRoomChange(room);
  };

  if (isFirebaseConfigured && db) {
    const roomRef = ref(db, `rooms/${code}`);
    return onValue(roomRef, (snapshot) => {
      handleSnapshot(snapshot.exists() ? (snapshot.val() as RoomData) : null);
    });
  }

  return localRtdb.subscribe(code, handleSnapshot);
}

export async function leaveRoom(code: string, uid: string): Promise<void> {
  const key = `${code}:${uid}`;
  const disconnectHandler = activeDisconnectRefs.get(key);
  if (disconnectHandler) {
    await disconnectHandler.cancel().catch(() => undefined);
    activeDisconnectRefs.delete(key);
  }
  localRtdb.cancelDisconnectCleanup(code, uid);

  if (isFirebaseConfigured && db) {
    await remove(ref(db, `rooms/${code}/players/${uid}`));
    const snap = await get(ref(db, `rooms/${code}`));
    if (snap.exists()) {
      const room = snap.val() as RoomData;
      const humansLeft = Object.values(room.players ?? {}).some((p) => !p.isBot);
      if (!humansLeft) {
        await remove(ref(db, `rooms/${code}`));
      }
    }
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    delete r.players[uid];
  });
  const after = localRtdb.getRoom(code);
  if (after) {
    const humansLeft = Object.values(after.players ?? {}).some((p) => !p.isBot);
    if (!humansLeft) {
      localRtdb.setRoom(code, null);
    }
  }
}

export async function addBotToRoom(code: string, room: RoomData): Promise<void> {
  const players = room.players ?? {};
  const count = Object.keys(players).length;
  if (count >= 8) return;

  const botId = `bot_${Math.random().toString(36).slice(2, 7)}`;
  const usedColors = new Set(Object.values(players).map((p) => p.color));
  const palettePick =
    PLUSHIE_PALETTE.find((c) => !usedColors.has(c.hex)) ??
    PLUSHIE_PALETTE[count % PLUSHIE_PALETTE.length];
  const cast = PLUSHIE_SPECIES_LIST.filter(sp => sp.id !== 'axolotl');
  const available = cast.filter(sp => !Object.values(players).some(p => p.species === sp.id));
  const pool = available.length ? available : cast;
  const star = pool[Math.floor(Math.random() * pool.length)];

  const botState: PlayerState = {
    ...createInitialPlayerState(
      {
        name: star.label,
        color: usedColors.has(star.coat) ? palettePick.hex : star.coat,
        species: star.id,
        outfit: OUTFIT_CATALOG[count % OUTFIT_CATALOG.length].id,
        accessory: ACCESSORY_CATALOG[count % ACCESSORY_CATALOG.length].id,
        emote: EMOTE_CATALOG[count % EMOTE_CATALOG.length].id,
      },
      count
    ),
    ready: true,
    isBot: true,
  };

  if (isFirebaseConfigured && db) {
    await set(ref(db, `rooms/${code}/players/${botId}`), botState);
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    r.players[botId] = botState;
  });
}

export async function removeBotFromRoom(code: string, botId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `rooms/${code}/players/${botId}`));
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    delete r.players[botId];
  });
}

export async function updateRoomMinigame(
  code: string,
  minigame: MinigameId
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), { minigame });
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    r.minigame = minigame;
  });
}

export async function toggleMoxterMagic(
  code: string,
  enabled: boolean
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), { moxterMagicEnabled: enabled });
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    r.moxterMagicEnabled = enabled;
  });
}

export async function togglePlayerReady(
  code: string,
  uid: string,
  ready: boolean
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}/players/${uid}`), { ready });
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    if (r.players[uid]) r.players[uid].ready = ready;
  });
}

export async function syncPlayerCustomizationInRoom(
  code: string,
  uid: string,
  profile: PlayerCustomization
): Promise<void> {
  const patch = {
    name: profile.name.trim().slice(0, 16) || 'Peluche',
    color: profile.color,
    species: profile.species,
    outfit: profile.outfit,
    accessory: profile.accessory,
    emote: profile.emote,
  };
  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}/players/${uid}`), patch);
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    if (r.players[uid]) Object.assign(r.players[uid], patch);
  });
}

export async function updateRoomMatchMode(
  code: string,
  matchMode: PartyMatchMode
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), { matchMode });
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    r.matchMode = matchMode;
  });
}

export async function setPlayerRoomWager(
  code: string,
  uid: string,
  wager: WagerEntry | null
): Promise<void> {
  if (isFirebaseConfigured && db) {
    if (wager) {
      await set(ref(db, `rooms/${code}/wagers/${uid}`), wager);
    } else {
      await remove(ref(db, `rooms/${code}/wagers/${uid}`));
    }
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    if (!r.wagers) r.wagers = {};
    if (wager) {
      r.wagers[uid] = wager;
    } else {
      delete r.wagers[uid];
    }
  });
}

/**
 * Une o abre automáticamente una sala pública de Convocatoria de Moxter (8 jugadores)
 * usando códigos públicos reservados bajo `rooms/` para conectar desconocidos en tiempo real.
 */
export async function joinPublicConvocatoriaRoom(
  uid: string,
  profile: PlayerCustomization
): Promise<string> {
  const publicCodes = ['MOXT', 'CAOS', 'PUMX'];

  if (isFirebaseConfigured && db) {
    for (const pubCode of publicCodes) {
      const snap = await get(ref(db, `rooms/${pubCode}`));
      if (!snap.exists()) {
        const publicRoom: RoomData = {
          status: 'lobby',
          hostId: uid,
          minigame: 'hot_potato',
          matchMode: 'ffa',
          isPublicSummon: true,
          roundsTotal: 3,
          wagers: {},
          roundEndsAt: 0,
          winnerId: null,
          moxterMagicEnabled: true,
          moxterChaos: null,
          bombTransferredAt: 0,
          lastExplosion: null,
          lastTransfer: null,
          players: {
            [uid]: createInitialPlayerState(profile, 0),
          },
        };
        await set(ref(db, `rooms/${pubCode}`), publicRoom);
        await setupFirebaseDisconnect(pubCode, uid);
        return pubCode;
      }

      const existing = snap.val() as RoomData;
      const count = Object.keys(existing.players ?? {}).length;
      if (existing.status === 'lobby' && count < 8) {
        return joinRoom(pubCode, uid, profile);
      }
    }
  }

  return createRoom(uid, profile);
}

function computeFuseDurationMs(aliveCount: number): number {
  // La mecha pertenece a la ronda, no al portador.
  return aliveCount > 4 ? 5500 : aliveCount > 2 ? 7000 : 6000;
}

export async function startHotPotatoGame(
  code: string,
  room: RoomData
): Promise<void> {
  const playerIds = Object.keys(room.players ?? {});
  if (playerIds.length === 0) return;

  const minigame = room.minigame ?? 'hot_potato';
  const now = getServerNow();
  const countdownMs = 3200;
  const startAt = now + countdownMs;
  const updatedPlayers: Record<string, PlayerState> = {};

  let roundEndsAt = startAt + computeFuseDurationMs(playerIds.length);
  let minigameState: MinigameRuntimeState | null = null;

  if (minigame === 'hot_potato') {
    minigameState = {
      kamikazeCat: {
        mode: 'chasing',
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT / 2,
        vx: 0,
        vy: 0,
        attachedToUid: null,
      },
    };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const angle = (idx / Math.max(1, playerIds.length)) * Math.PI * 2;
      const spawnRadiusX = playerIds.length === 1 ? 0 : 270;
      const spawnRadiusY = playerIds.length === 1 ? 0 : 190;
      updatedPlayers[id] = {
        ...prev,
        x: Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * spawnRadiusX),
        y: Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * spawnRadiusY),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'blender') {
    roundEndsAt = startAt + 45000;
    minigameState = {
      blenderRadius: 255,
      blenderStartedAt: startAt,
    };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const angle = (idx / Math.max(1, playerIds.length)) * Math.PI * 2;
      const r = playerIds.length === 1 ? 0 : 135;
      updatedPlayers[id] = {
        ...prev,
        x: Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * r),
        y: Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * r),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'falling_floor') {
    roundEndsAt = startAt + 45000;
    minigameState = { brokenTiles: {} };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const angle = (idx / Math.max(1, playerIds.length)) * Math.PI * 2;
      const r = playerIds.length === 1 ? 0 : 170;
      updatedPlayers[id] = {
        ...prev,
        x: Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * r),
        y: Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * r),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'red_light') {
    roundEndsAt = startAt + 45000;
    minigameState = {
      eyePhase: 'green',
      eyeSwitchAt: startAt + 1450,
    };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const spacing = (ARENA_HEIGHT - 160) / Math.max(1, playerIds.length);
      updatedPlayers[id] = {
        ...prev,
        x: 78,
        y: Math.round(95 + spacing * (idx + 0.5)),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'paint_jam') {
    roundEndsAt = startAt + 30000;
    minigameState = { paintTiles: {} };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const angle = (idx / Math.max(1, playerIds.length)) * Math.PI * 2;
      const r = playerIds.length === 1 ? 0 : 210;
      updatedPlayers[id] = {
        ...prev,
        x: Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * r),
        y: Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * r),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'zero_safety') {
    roundEndsAt = startAt + 40000;
    // Dos filas de puertas (cada fila tiene 3 puertas, 1 o 2 falsas aleatorias)
    minigameState = {
      doorFakeMask: [
        Math.floor(Math.random() * 3),
        Math.floor(Math.random() * 3),
      ],
    };
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const spacing = (ARENA_HEIGHT - 150) / Math.max(1, playerIds.length);
      updatedPlayers[id] = {
        ...prev,
        x: 74,
        y: Math.round(90 + spacing * (idx + 0.5)),
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'lights_out') {
    roundEndsAt = startAt + 90000;
    minigameState = {
      lightsPhase: 'recon',
      lightsPhaseEndsAt: startAt + 3800,
      lightsShots: {},
      lightsRevealOrder: [],
      lightsRevealIndex: 0,
      lightsHits: {},
      lightsRoundNum: 1,
    };
    const corners = [
      { x: 250, y: 145 },
      { x: 710, y: 145 },
      { x: 250, y: 455 },
      { x: 710, y: 455 },
      { x: 480, y: 120 },
      { x: 480, y: 480 },
      { x: 150, y: 300 },
      { x: 810, y: 300 },
    ];
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const c = corners[idx % corners.length];
      updatedPlayers[id] = {
        ...prev,
        x: c.x,
        y: c.y,
        alive: true,
        isBomb: false,
      };
    });
  } else if (minigame === 'smash_brawl') {
    roundEndsAt = startAt + 95000;
    const smashStocks: Record<string, number> = {};
    const smashDamage: Record<string, number> = {};
    playerIds.forEach((id, idx) => {
      const prev = room.players[id];
      const angle = (idx / Math.max(1, playerIds.length)) * Math.PI * 2;
      const r = playerIds.length === 1 ? 0 : 135;
      smashStocks[id] = 3;
      smashDamage[id] = 0;
      updatedPlayers[id] = {
        ...prev,
        x: Math.round(ARENA_WIDTH / 2 + Math.cos(angle) * r),
        y: Math.round(ARENA_HEIGHT / 2 + Math.sin(angle) * r),
        alive: true,
        isBomb: false,
      };
    });
    minigameState = {
      smashStocks,
      smashDamage,
      smashWeapons: {},
      smashSpeedUntil: {},
      smashDrops: [
        { id: 'drop_init_1', kind: 'hammer', x: 370, y: 240 },
        { id: 'drop_init_2', kind: 'bat', x: 590, y: 360 },
      ],
      smashPendingAttack: null,
      smashKnockbackEvent: null,
    };
  }

  const patch: Partial<RoomData> = {
    status: 'playing',
    winnerId: null,
    countdownEndsAt: startAt,
    roundEndsAt,
    moxterChaos: null,
    minigameState,
    bombTransferredAt: startAt,
    lastExplosion: null,
    lastTransfer: null,
    players: updatedPlayers,
  };

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), patch);
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    Object.assign(r, patch);
  });
}

export async function submitSmashAttack(
  code: string,
  uid: string,
  x: number,
  y: number,
  angle: number
): Promise<void> {
  const atk = {
    uid,
    x: Math.round(x),
    y: Math.round(y),
    angle: Math.round(angle * 1000) / 1000,
    at: Date.now(),
  };
  if (isFirebaseConfigured && db) {
    await set(ref(db, `rooms/${code}/minigameState/smashPendingAttack`), atk);
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    if (!r.minigameState) r.minigameState = {};
    r.minigameState.smashPendingAttack = atk;
  });
}

/**
 * [HOST] Descuenta 1 vida al caer fuera de la plataforma Smash.
 * Si le quedan vidas, reinicia su % de daño a 0 y reaparece en el centro;
 * si llega a 0 vidas, queda eliminado y si solo queda 1 sobreviviente, termina la partida.
 */
export async function handleSmashRingOutAuthoritative(
  code: string,
  room: RoomData,
  victimUid: string,
  x: number,
  y: number
): Promise<void> {
  const victim = room.players?.[victimUid];
  if (!victim || !victim.alive || room.status !== 'playing') return;

  const now = getServerNow();
  const prevStocks = room.minigameState?.smashStocks?.[victimUid] ?? 3;
  const nextStocks = Math.max(0, prevStocks - 1);

  const explosionEvent = {
    uid: victimUid,
    name: victim.name,
    color: victim.color,
    species: victim.species,
    x: Math.round(x),
    y: Math.round(y),
    at: now,
  };

  if (nextStocks > 0) {
    // Pierde 1 vida, reinicia daño a 0% y reaparece en el centro de la plataforma
    if (isFirebaseConfigured && db) {
      await update(ref(db, `rooms/${code}`), {
        [`minigameState/smashStocks/${victimUid}`]: nextStocks,
        [`minigameState/smashDamage/${victimUid}`]: 0,
        [`minigameState/smashWeapons/${victimUid}`]: null,
        [`players/${victimUid}/x`]: ARENA_WIDTH / 2,
        [`players/${victimUid}/y`]: ARENA_HEIGHT / 2,
        lastExplosion: explosionEvent,
      });
    } else {
      localRtdb.mutateRoom(code, (r) => {
        if (!r.minigameState) r.minigameState = {};
        if (!r.minigameState.smashStocks) r.minigameState.smashStocks = {};
        if (!r.minigameState.smashDamage) r.minigameState.smashDamage = {};
        if (!r.minigameState.smashWeapons) r.minigameState.smashWeapons = {};
        r.minigameState.smashStocks[victimUid] = nextStocks;
        r.minigameState.smashDamage[victimUid] = 0;
        delete r.minigameState.smashWeapons[victimUid];
        if (r.players[victimUid]) {
          r.players[victimUid].x = ARENA_WIDTH / 2;
          r.players[victimUid].y = ARENA_HEIGHT / 2;
        }
        r.lastExplosion = explosionEvent;
      });
    }
    return;
  }

  // 0 vidas -> K.O. definitivo
  const remainingSurvivors = Object.entries(room.players ?? {}).filter(
    ([id, p]) => p.alive && id !== victimUid
  );

  if (remainingSurvivors.length <= 1) {
    const winnerId = remainingSurvivors[0]?.[0] ?? null;
    if (isFirebaseConfigured && db) {
      const multi: Record<string, unknown> = {
        [`minigameState/smashStocks/${victimUid}`]: 0,
        [`players/${victimUid}/alive`]: false,
        lastExplosion: explosionEvent,
        moxterChaos: null,
        status: 'round_end',
        winnerId,
        roundEndsAt: 0,
      };
      if (winnerId && room.players[winnerId]) {
        multi[`players/${winnerId}/score`] =
          (room.players[winnerId].score ?? 0) + 1;
      }
      await update(ref(db, `rooms/${code}`), multi);
    } else {
      localRtdb.mutateRoom(code, (r) => {
        if (!r.minigameState) r.minigameState = {};
        if (!r.minigameState.smashStocks) r.minigameState.smashStocks = {};
        r.minigameState.smashStocks[victimUid] = 0;
        if (r.players[victimUid]) r.players[victimUid].alive = false;
        r.lastExplosion = explosionEvent;
        r.moxterChaos = null;
        r.status = 'round_end';
        r.winnerId = winnerId;
        r.roundEndsAt = 0;
        if (winnerId && r.players[winnerId]) {
          r.players[winnerId].score = (r.players[winnerId].score ?? 0) + 1;
        }
      });
    }
    return;
  }

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`minigameState/smashStocks/${victimUid}`]: 0,
      [`players/${victimUid}/alive`]: false,
      lastExplosion: explosionEvent,
    });
  } else {
    localRtdb.mutateRoom(code, (r) => {
      if (!r.minigameState) r.minigameState = {};
      if (!r.minigameState.smashStocks) r.minigameState.smashStocks = {};
      r.minigameState.smashStocks[victimUid] = 0;
      if (r.players[victimUid]) r.players[victimUid].alive = false;
      r.lastExplosion = explosionEvent;
    });
  }
}

export async function syncMinigameRuntimeState(
  code: string,
  patch: Partial<MinigameRuntimeState>
): Promise<void> {
  if (isFirebaseConfigured && db) {
    const multi: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(patch)) {
      multi[`minigameState/${k}`] = v;
    }
    await update(ref(db, `rooms/${code}`), multi);
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    r.minigameState = { ...(r.minigameState ?? {}), ...patch };
  });
}

/**
 * Registra el único disparo a ciegas de un jugador durante la oscuridad de "¡Apaguen las Luces!".
 */
export async function submitLightsOutShot(
  code: string,
  uid: string,
  x: number,
  y: number,
  angle: number
): Promise<void> {
  const shot = {
    x: Math.round(x),
    y: Math.round(y),
    angle: Math.round(angle * 1000) / 1000,
    at: Date.now(),
  };
  if (isFirebaseConfigured && db) {
    await set(ref(db, `rooms/${code}/minigameState/lightsShots/${uid}`), shot);
    return;
  }
  localRtdb.mutateRoom(code, (r) => {
    if (!r.minigameState) r.minigameState = {};
    if (!r.minigameState.lightsShots) r.minigameState.lightsShots = {};
    r.minigameState.lightsShots[uid] = shot;
  });
}

/**
 * [HOST] Elimina a un jugador (por caer al vacío, ser atrapado por el Ojo o tocar cuchilla fatal).
 * Si queda <= 1 sobreviviente, finaliza la ronda y otorga la victoria.
 */
export async function eliminatePlayerAuthoritative(
  code: string,
  room: RoomData,
  victimUid: string,
  x: number,
  y: number
): Promise<void> {
  const victim = room.players?.[victimUid];
  if (!victim || !victim.alive || room.status !== 'playing') return;

  const now = getServerNow();
  const explosionEvent = {
    uid: victimUid,
    name: victim.name,
    color: victim.color,
    species: victim.species,
    x: Math.round(x),
    y: Math.round(y),
    at: now,
  };

  const remainingSurvivors = Object.entries(room.players ?? {}).filter(
    ([id, p]) => p.alive && id !== victimUid
  );

  if (remainingSurvivors.length <= 1) {
    const winnerId = remainingSurvivors[0]?.[0] ?? null;
    if (isFirebaseConfigured && db) {
      const multi: Record<string, unknown> = {
        [`players/${victimUid}/alive`]: false,
        [`players/${victimUid}/isBomb`]: false,
        lastExplosion: explosionEvent,
        moxterChaos: null,
        status: 'round_end',
        winnerId,
        roundEndsAt: 0,
      };
      if (winnerId && room.players[winnerId]) {
        multi[`players/${winnerId}/score`] =
          (room.players[winnerId].score ?? 0) + 1;
      }
      await update(ref(db, `rooms/${code}`), multi);
    } else {
      localRtdb.mutateRoom(code, (r) => {
        if (r.players[victimUid]) {
          r.players[victimUid].alive = false;
          r.players[victimUid].isBomb = false;
        }
        r.lastExplosion = explosionEvent;
        r.moxterChaos = null;
        r.status = 'round_end';
        r.winnerId = winnerId;
        r.roundEndsAt = 0;
        if (winnerId && r.players[winnerId]) {
          r.players[winnerId].score = (r.players[winnerId].score ?? 0) + 1;
        }
      });
    }
    return;
  }

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`players/${victimUid}/alive`]: false,
      lastExplosion: explosionEvent,
    });
  } else {
    localRtdb.mutateRoom(code, (r) => {
      if (r.players[victimUid]) r.players[victimUid].alive = false;
      r.lastExplosion = explosionEvent;
    });
  }
}

/**
 * [HOST] Declara un ganador directo (ej. cruzar la meta en Seguridad Cero / Quédate Quieto,
 * o mayor cantidad de baldosas pintadas en Pintura de Jalea).
 */
export async function declareWinnerAuthoritative(
  code: string,
  room: RoomData,
  winnerUid: string | null
): Promise<void> {
  if (room.status !== 'playing') return;

  if (isFirebaseConfigured && db) {
    const multi: Record<string, unknown> = {
      status: 'round_end',
      winnerId: winnerUid,
      roundEndsAt: 0,
      moxterChaos: null,
    };
    if (winnerUid && room.players[winnerUid]) {
      multi[`players/${winnerUid}/score`] =
        (room.players[winnerUid].score ?? 0) + 1;
    }
    await update(ref(db, `rooms/${code}`), multi);
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    r.status = 'round_end';
    r.winnerId = winnerUid;
    r.roundEndsAt = 0;
    r.moxterChaos = null;
    if (winnerUid && r.players[winnerUid]) {
      r.players[winnerUid].score = (r.players[winnerUid].score ?? 0) + 1;
    }
  });
}

/**
 * [HOST] Moxter — The Dealer altera irresponsablemente las reglas de la partida en vivo:
 * - turbo_rent_evasion: 1.45x velocidad general
 * - portal_bumpers: invoca 2 portales rebotadores extra en la arena
 * - portal_swap: permuta las coordenadas de los jugadores vivos a través de portales
 * - fuse_tamper: recorta la mecha por accidente
 * - cheap_resurrection: resucita por capricho a un peluche eliminado
 */
export async function triggerMoxterChaosAuthoritative(
  code: string,
  room: RoomData,
  latestPositions?: Record<string, { x: number; y: number }>
): Promise<void> {
  if (room.status !== 'playing') return;
  const now = getServerNow();
  const entries = Object.entries(room.players ?? {});
  const aliveEntries = entries.filter(([, p]) => p.alive);
  const deadEntries = entries.filter(([, p]) => !p.alive);

  const candidates: MoxterSpellType[] = [
    'turbo_rent_evasion',
    'portal_bumpers',
  ];

  if (aliveEntries.length >= 2) {
    candidates.push('portal_swap');
  }
  if (room.minigame === 'hot_potato' && room.roundEndsAt - now > 5500) {
    candidates.push('fuse_tamper');
  }
  if (room.minigame !== 'hot_potato' && room.minigame !== 'lights_out' && room.minigame !== 'smash_brawl' && deadEntries.length >= 1 && aliveEntries.length >= 2) {
    candidates.push('cheap_resurrection');
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const multiUpdate: Record<string, unknown> = {};
  let chaosEvent: MoxterChaosEvent;

  if (chosen === 'cheap_resurrection') {
    const [revivedUid, revivedPlayer] =
      deadEntries[Math.floor(Math.random() * deadEntries.length)];
    chaosEvent = {
      spell: 'cheap_resurrection',
      title: '¡Resurrección con Intereses!',
      quote: `«¡Levántate, ${revivedPlayer.name}! Todavía me debes cinco billetes para el alquiler.»`,
      triggeredAt: now,
      expiresAt: now + 4500,
      revivedUid,
    };
    multiUpdate[`players/${revivedUid}/alive`] = true;
    multiUpdate[`players/${revivedUid}/x`] = ARENA_WIDTH / 2;
    multiUpdate[`players/${revivedUid}/y`] = 110;
  } else if (chosen === 'portal_swap' && aliveEntries.length >= 2) {
    chaosEvent = {
      spell: 'portal_swap',
      title: '¡Permuta Dimensional!',
      quote: '«Me aburrí de verlos ahí. ¡Cambio de lugar por arte de magia barata!»',
      triggeredAt: now,
      expiresAt: now + 4200,
    };
    // Rotar las posiciones entre los jugadores vivos
    const coords = aliveEntries.map(([id, p]) => ({
      x: Math.round(latestPositions?.[id]?.x ?? p.x),
      y: Math.round(latestPositions?.[id]?.y ?? p.y),
    }));
    aliveEntries.forEach(([id], idx) => {
      const nextCoord = coords[(idx + 1) % coords.length];
      multiUpdate[`players/${id}/x`] = nextCoord.x;
      multiUpdate[`players/${id}/y`] = nextCoord.y;
    });
  } else if (chosen === 'fuse_tamper') {
    const nextEndsAt = Math.max(now + 2600, room.roundEndsAt - 2300);
    chaosEvent = {
      spell: 'fuse_tamper',
      title: '¡Mecha Adulterada!',
      quote: '«Ups... se me cayó licor interdimensional en la mecha. ¡Va más rápido!»',
      triggeredAt: now,
      expiresAt: now + 4200,
    };
    multiUpdate.roundEndsAt = nextEndsAt;
  } else if (chosen === 'portal_bumpers') {
    chaosEvent = {
      spell: 'portal_bumpers',
      title: '¡Vórtices de Feria Barata!',
      quote: '«Saqué estos dos portales de un universo que dejé a medias. ¡Cuidado al rebotar!»',
      triggeredAt: now,
      expiresAt: now + 6800,
    };
  } else {
    chaosEvent = {
      spell: 'turbo_rent_evasion',
      title: '¡Huida del Casero!',
      quote: '«¡Viene el dueño a cobrarme la renta! ¡CORRAN TODOS A VELOCIDAD TURBO!»',
      triggeredAt: now,
      expiresAt: now + 5800,
    };
  }

  multiUpdate.moxterChaos = chaosEvent;

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), multiUpdate);
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    r.moxterChaos = chaosEvent;
    if (chosen === 'cheap_resurrection' && chaosEvent.revivedUid) {
      const rp = r.players[chaosEvent.revivedUid];
      if (rp) {
        rp.alive = true;
        rp.x = ARENA_WIDTH / 2;
        rp.y = 110;
      }
    } else if (chosen === 'portal_swap') {
      const coords = aliveEntries.map(([id, p]) => ({
        x: Math.round(latestPositions?.[id]?.x ?? p.x),
        y: Math.round(latestPositions?.[id]?.y ?? p.y),
      }));
      aliveEntries.forEach(([id], idx) => {
        const nextCoord = coords[(idx + 1) % coords.length];
        if (r.players[id]) {
          r.players[id].x = nextCoord.x;
          r.players[id].y = nextCoord.y;
        }
      });
    } else if (chosen === 'fuse_tamper' && typeof multiUpdate.roundEndsAt === 'number') {
      r.roundEndsAt = multiUpdate.roundEndsAt;
    }
  });
}

export async function syncLocalPlayerPosition(
  code: string,
  uid: string,
  x: number,
  y: number,
  facingX: number,
  facingY: number
): Promise<void> {
  const roundedX = Math.round(x * 10) / 10;
  const roundedY = Math.round(y * 10) / 10;
  const fX = Math.round(facingX * 100) / 100;
  const fY = Math.round(facingY * 100) / 100;

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}/players/${uid}`), {
      x: roundedX,
      y: roundedY,
      facingX: fX,
      facingY: fY,
    });
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    const p = r.players[uid];
    if (p) {
      p.x = roundedX;
      p.y = roundedY;
      p.facingX = fX;
      p.facingY = fY;
    }
  });
}

export async function syncBotPositionsBatch(
  code: string,
  bots: Record<string, { x: number; y: number; facingX: number; facingY: number }>
): Promise<void> {
  const botEntries = Object.entries(bots);
  if (botEntries.length === 0) return;

  if (isFirebaseConfigured && db) {
    const multiPath: Record<string, number> = {};
    for (const [botId, pos] of botEntries) {
      multiPath[`players/${botId}/x`] = Math.round(pos.x * 10) / 10;
      multiPath[`players/${botId}/y`] = Math.round(pos.y * 10) / 10;
      multiPath[`players/${botId}/facingX`] = Math.round(pos.facingX * 100) / 100;
      multiPath[`players/${botId}/facingY`] = Math.round(pos.facingY * 100) / 100;
    }
    await update(ref(db, `rooms/${code}`), multiPath);
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    for (const [botId, pos] of botEntries) {
      const p = r.players[botId];
      if (p) {
        p.x = Math.round(pos.x * 10) / 10;
        p.y = Math.round(pos.y * 10) / 10;
        p.facingX = Math.round(pos.facingX * 100) / 100;
        p.facingY = Math.round(pos.facingY * 100) / 100;
      }
    }
  });
}

export async function attachKamikazeCat(
  code: string,
  targetUid: string,
  x: number,
  y: number
): Promise<void> {
  const now = getServerNow();
  const catState: KamikazeCatState = {
    mode: 'attached',
    x: Math.round(x),
    y: Math.round(y),
    vx: 0,
    vy: 0,
    attachedToUid: targetUid,
  };
  const transferEvent = {
    fromUid: 'cat',
    toUid: targetUid,
    x: Math.round(x),
    y: Math.round(y),
    at: now,
  };

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`players/${targetUid}/isBomb`]: true,
      'minigameState/kamikazeCat': catState,
      bombTransferredAt: now,
      lastTransfer: transferEvent,
    });
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    if (r.players[targetUid]) r.players[targetUid].isBomb = true;
    r.minigameState = { ...(r.minigameState ?? {}), kamikazeCat: catState };
    r.bombTransferredAt = now;
    r.lastTransfer = transferEvent;
  });
}

export async function throwKamikazeCat(
  code: string,
  fromUid: string,
  x: number,
  y: number,
  angle: number
): Promise<void> {
  const now = getServerNow();
  const speed = 680;
  const catState: KamikazeCatState = {
    mode: 'thrown',
    x: Math.round(x),
    y: Math.round(y),
    vx: Math.round(Math.cos(angle) * speed),
    vy: Math.round(Math.sin(angle) * speed),
    attachedToUid: null,
    ignoreUid: fromUid,
    ignoreUntil: now + 480,
    thrownUntil: now + 780,
  };

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`players/${fromUid}/isBomb`]: false,
      'minigameState/kamikazeCat': catState,
      bombTransferredAt: now,
    });
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    if (r.players[fromUid]) r.players[fromUid].isBomb = false;
    r.minigameState = { ...(r.minigameState ?? {}), kamikazeCat: catState };
    r.bombTransferredAt = now;
  });
}

export async function transferBombAuthoritative(
  code: string,
  fromUid: string,
  toUid: string,
  collisionX: number,
  collisionY: number,
  lastTransferredAt = 0
): Promise<boolean> {
  const now = getServerNow();
  if (now - lastTransferredAt < BOMB_COOLDOWN_MS) {
    return false;
  }

  const transferEvent = {
    fromUid,
    toUid,
    x: Math.round(collisionX),
    y: Math.round(collisionY),
    at: now,
  };
  const catState: KamikazeCatState = {
    mode: 'attached',
    x: Math.round(collisionX),
    y: Math.round(collisionY),
    vx: 0,
    vy: 0,
    attachedToUid: toUid,
  };

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`players/${fromUid}/isBomb`]: false,
      [`players/${toUid}/isBomb`]: true,
      'minigameState/kamikazeCat': catState,
      bombTransferredAt: now,
      lastTransfer: transferEvent,
    });
    return true;
  }

  localRtdb.mutateRoom(code, (r) => {
    if (r.players[fromUid]) r.players[fromUid].isBomb = false;
    if (r.players[toUid]) r.players[toUid].isBomb = true;
    r.minigameState = { ...(r.minigameState ?? {}), kamikazeCat: catState };
    r.bombTransferredAt = now;
    r.lastTransfer = transferEvent;
  });
  return true;
}

export async function detonateBombAuthoritative(
  code: string,
  room: RoomData,
  latestPositions?: Record<string, { x: number; y: number }>
): Promise<void> {
  const entries = Object.entries(room.players ?? {});
  let bombEntry = entries.find(([, p]) => p.alive && p.isBomb);
  const now = getServerNow();

  // Si el gato estaba suelto/volando al llegar a 0s, explota al jugador vivo más cercano al gato
  if (!bombEntry) {
    const aliveEntries = entries.filter(([, p]) => p.alive);
    if (aliveEntries.length === 0) return;
    const catPos = latestPositions?.__cat ?? room.minigameState?.kamikazeCat ?? {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
    };
    let closest = aliveEntries[0];
    let bestD = Infinity;
    for (const entry of aliveEntries) {
      const pPos = latestPositions?.[entry[0]] ?? entry[1];
      const d = Math.hypot(pPos.x - catPos.x, pPos.y - catPos.y);
      if (d < bestD) {
        bestD = d;
        closest = entry;
      }
    }
    bombEntry = closest;
  }

  const [victimUid, victim] = bombEntry;
  const victimPos = latestPositions?.[victimUid] ?? { x: victim.x, y: victim.y };
  const explosionEvent = {
    uid: victimUid,
    name: victim.name,
    color: victim.color,
    species: victim.species,
    x: Math.round(victimPos.x),
    y: Math.round(victimPos.y),
    at: now,
  };

  const remainingSurvivors = entries.filter(
    ([id, p]) => p.alive && id !== victimUid
  );

  if (remainingSurvivors.length <= 1) {
    const winnerId = remainingSurvivors[0]?.[0] ?? null;
    if (isFirebaseConfigured && db) {
      const multi: Record<string, unknown> = {
        [`players/${victimUid}/alive`]: false,
        [`players/${victimUid}/isBomb`]: false,
        lastExplosion: explosionEvent,
        moxterChaos: null,
        status: 'round_end',
        winnerId,
        roundEndsAt: 0,
      };
      if (winnerId && room.players[winnerId]) {
        multi[`players/${winnerId}/score`] = (room.players[winnerId].score ?? 0) + 1;
        multi[`players/${winnerId}/isBomb`] = false;
      }
      await update(ref(db, `rooms/${code}`), multi);
    } else {
      localRtdb.mutateRoom(code, (r) => {
        if (r.players[victimUid]) {
          r.players[victimUid].alive = false;
          r.players[victimUid].isBomb = false;
        }
        r.lastExplosion = explosionEvent;
        r.moxterChaos = null;
        r.status = 'round_end';
        r.winnerId = winnerId;
        r.roundEndsAt = 0;
        if (winnerId && r.players[winnerId]) {
          r.players[winnerId].score = (r.players[winnerId].score ?? 0) + 1;
          r.players[winnerId].isBomb = false;
        }
      });
    }
    return;
  }

  // Invocar un nuevo Gato Kamikaze persiguiendo desde el centro
  const nextFuseMs = computeFuseDurationMs(remainingSurvivors.length);
  const nextCat: KamikazeCatState = {
    mode: 'chasing',
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    vx: 0,
    vy: 0,
    attachedToUid: null,
  };

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      [`players/${victimUid}/alive`]: false,
      [`players/${victimUid}/isBomb`]: false,
      'minigameState/kamikazeCat': nextCat,
      lastExplosion: explosionEvent,
      roundEndsAt: now + nextFuseMs,
      bombTransferredAt: now,
    });
  } else {
    localRtdb.mutateRoom(code, (r) => {
      if (r.players[victimUid]) {
        r.players[victimUid].alive = false;
        r.players[victimUid].isBomb = false;
      }
      r.minigameState = { ...(r.minigameState ?? {}), kamikazeCat: nextCat };
      r.lastExplosion = explosionEvent;
      r.roundEndsAt = now + nextFuseMs;
      r.bombTransferredAt = now;
    });
  }
}

export async function returnRoomToLobby(
  code: string,
  room: RoomData
): Promise<void> {
  const updatedPlayers: Record<string, PlayerState> = {};
  Object.entries(room.players ?? {}).forEach(([id, p]) => {
    updatedPlayers[id] = {
      ...p,
      alive: true,
      isBomb: false,
    };
  });

  if (isFirebaseConfigured && db) {
    await update(ref(db, `rooms/${code}`), {
      status: 'lobby',
      roundEndsAt: 0,
      winnerId: null,
      moxterChaos: null,
      lastExplosion: null,
      lastTransfer: null,
      players: updatedPlayers,
    });
    return;
  }

  localRtdb.mutateRoom(code, (r) => {
    r.status = 'lobby';
    r.roundEndsAt = 0;
    r.winnerId = null;
    r.moxterChaos = null;
    r.lastExplosion = null;
    r.lastTransfer = null;
    r.players = updatedPlayers;
  });
}
