import { get, ref, set } from 'firebase/database';
import { db, isFirebaseConfigured } from './config';
import {
  ARTIFACT_CATALOG,
  isItemWagerable,
  type HomeArtifactCatalogId,
  type HomeRoomExpansion,
  type InventoryEntry,
  type PersistentUserProfile,
  type PlacedFurniture,
} from '../types/social';

const LOCAL_PROFILE_PREFIX = 'moxter_social_profile_v1_';

function makeInstanceId(catalogId: string): string {
  return `${catalogId}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Hogar inicial que Moxter entrega a cada nuevo participante:
 * un pequeño espacio dimensional casi vacío con una alfombra sospechosa,
 * 1.250 fichas iniciales, un par de objetos ganados para probar duelos/decoración
 * y 1 objeto VIP protegido para demostrar la regla anti-apuesta de dinero real.
 */
export function createDefaultUserProfile(uid: string): PersistentUserProfile {
  const rugId = makeInstanceId('tattered_rug');
  const sofaId = makeInstanceId('carnival_sofa');
  const arcadeId = makeInstanceId('scrap_arcade');
  const vipThroneId = makeInstanceId('golden_antler_throne');

  return {
    uid,
    coins: 1250,
    wins: 0,
    matchesPlayed: 0,
    unlockedRooms: ['pocket_attic'],
    inventory: [
      {
        instanceId: rugId,
        catalogId: 'tattered_rug',
        origin: 'starter',
        acquiredAt: Date.now(),
      },
      {
        instanceId: sofaId,
        catalogId: 'carnival_sofa',
        origin: 'gameplay',
        acquiredAt: Date.now(),
      },
      {
        instanceId: arcadeId,
        catalogId: 'scrap_arcade',
        origin: 'gameplay',
        acquiredAt: Date.now(),
      },
      {
        instanceId: vipThroneId,
        catalogId: 'golden_antler_throne',
        origin: 'premium',
        acquiredAt: Date.now(),
      },
    ],
    placedFurniture: [
      {
        instanceId: rugId,
        catalogId: 'tattered_rug',
        x: 50,
        y: 62,
        room: 'pocket_attic',
      },
      {
        instanceId: sofaId,
        catalogId: 'carnival_sofa',
        x: 28,
        y: 47,
        room: 'pocket_attic',
      },
      {
        instanceId: arcadeId,
        catalogId: 'scrap_arcade',
        x: 80,
        y: 44,
        room: 'pocket_attic',
      },
    ],
    mutedUids: [],
    blockedUids: [],
  };
}

function readLocalProfile(uid: string): PersistentUserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_PREFIX + uid);
    return raw ? (JSON.parse(raw) as PersistentUserProfile) : null;
  } catch {
    return null;
  }
}

function writeLocalProfile(profile: PersistentUserProfile): void {
  try {
    localStorage.setItem(
      LOCAL_PROFILE_PREFIX + profile.uid,
      JSON.stringify(profile)
    );
  } catch {
    // ignore
  }
}

export async function loadUserProfile(
  uid: string
): Promise<PersistentUserProfile> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await get(ref(db, `users/${uid}`));
      if (snap.exists()) {
        const remote = snap.val() as PersistentUserProfile;
        const normalized: PersistentUserProfile = {
          ...createDefaultUserProfile(uid),
          ...remote,
          inventory: remote.inventory ?? [],
          placedFurniture: remote.placedFurniture ?? [],
          unlockedRooms: remote.unlockedRooms ?? ['pocket_attic'],
        };
        writeLocalProfile(normalized);
        return normalized;
      }
    } catch {
      // Si las reglas de RTDB solo cubren `rooms/`, usar persistencia local transparente
    }
  }

  const cached = readLocalProfile(uid);
  if (cached) return cached;

  const fresh = createDefaultUserProfile(uid);
  await saveUserProfile(fresh);
  return fresh;
}

export async function saveUserProfile(
  profile: PersistentUserProfile
): Promise<void> {
  writeLocalProfile(profile);
  if (isFirebaseConfigured && db) {
    try {
      await set(ref(db, `users/${profile.uid}`), profile);
    } catch {
      // Respaldo local ya guardado si las reglas RTDB restringen `users/`
    }
  }
}

/**
 * Otorga un nuevo objeto de juego (`origin: 'gameplay'`) al inventario del jugador.
 */
export async function grantGameplayArtifact(
  profile: PersistentUserProfile,
  catalogId: HomeArtifactCatalogId,
  bonusCoins = 0
): Promise<{ nextProfile: PersistentUserProfile; addedItem: InventoryEntry }> {
  const addedItem: InventoryEntry = {
    instanceId: makeInstanceId(catalogId),
    catalogId,
    origin: 'gameplay',
    acquiredAt: Date.now(),
  };

  const unlockedRooms = new Set<HomeRoomExpansion>(profile.unlockedRooms);
  if (catalogId === 'portal_toilet') {
    unlockedRooms.add('secret_toilet_room');
  }

  const nextProfile: PersistentUserProfile = {
    ...profile,
    coins: profile.coins + bonusCoins,
    unlockedRooms: Array.from(unlockedRooms),
    inventory: [...profile.inventory, addedItem],
  };

  await saveUserProfile(nextProfile);
  return { nextProfile, addedItem };
}

/**
 * Desbloquea una ampliación del hogar dimensional (ej. Jardín Astral) pagando fichas.
 */
export async function unlockHomeExpansion(
  profile: PersistentUserProfile,
  expansion: HomeRoomExpansion,
  cost: number
): Promise<PersistentUserProfile> {
  if (profile.unlockedRooms.includes(expansion)) return profile;
  if (profile.coins < cost) {
    throw new Error('No tienes suficientes fichas estelares para esta ampliación.');
  }
  const next: PersistentUserProfile = {
    ...profile,
    coins: profile.coins - cost,
    unlockedRooms: [...profile.unlockedRooms, expansion],
  };
  await saveUserProfile(next);
  return next;
}

/**
 * Compra un mueble/mascota en la tienda de juego usando fichas ganadas (`origin: 'gameplay'`).
 */
export async function buyHomeArtifactWithCoins(
  profile: PersistentUserProfile,
  catalogId: HomeArtifactCatalogId,
  cost: number
): Promise<PersistentUserProfile> {
  if (profile.coins < cost) {
    throw new Error('Te faltan fichas para comprar este artefacto.');
  }
  const def = ARTIFACT_CATALOG[catalogId];
  const entry: InventoryEntry = {
    instanceId: makeInstanceId(catalogId),
    catalogId,
    origin: def.origin === 'premium' ? 'premium' : 'gameplay',
    acquiredAt: Date.now(),
  };
  const next: PersistentUserProfile = {
    ...profile,
    coins: profile.coins - cost,
    inventory: [...profile.inventory, entry],
  };
  await saveUserProfile(next);
  return next;
}

/**
 * Remueve un objeto apostable (`origin: 'gameplay'`) si el jugador perdió una apuesta.
 * Jamás elimina objetos `premium` ni `starter`.
 */
export async function removeLostWagerItem(
  profile: PersistentUserProfile,
  instanceId: string
): Promise<PersistentUserProfile> {
  const item = profile.inventory.find((i) => i.instanceId === instanceId);
  if (!item || !isItemWagerable(item)) {
    return profile;
  }
  const next: PersistentUserProfile = {
    ...profile,
    inventory: profile.inventory.filter((i) => i.instanceId !== instanceId),
    placedFurniture: profile.placedFurniture.filter(
      (f) => f.instanceId !== instanceId
    ),
  };
  await saveUserProfile(next);
  return next;
}

export async function updatePlacedFurniture(
  profile: PersistentUserProfile,
  placedFurniture: PlacedFurniture[]
): Promise<PersistentUserProfile> {
  const next: PersistentUserProfile = {
    ...profile,
    placedFurniture,
  };
  await saveUserProfile(next);
  return next;
}
