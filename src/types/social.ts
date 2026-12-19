export type ItemOrigin = 'starter' | 'gameplay' | 'premium';

export type HomeRoomExpansion =
  | 'pocket_attic'
  | 'astral_garden'
  | 'secret_toilet_room';

export type HomeArtifactCatalogId =
  | 'tattered_rug'
  | 'talking_fridge'
  | 'dimensional_tv'
  | 'portal_toilet'
  | 'scrap_arcade'
  | 'jam_trophy'
  | 'pet_rubber_duck'
  | 'carnival_sofa'
  | 'golden_antler_throne';

export interface ArtifactDefinition {
  id: HomeArtifactCatalogId;
  name: string;
  emoji: string;
  category: 'mueble' | 'artefacto' | 'trofeo' | 'mascota' | 'arcade';
  origin: ItemOrigin;
  rarity: 'común' | 'raro' | 'caótico' | 'premium';
  description: string;
  interactiveHint?: string;
}

export interface InventoryEntry {
  instanceId: string;
  catalogId: HomeArtifactCatalogId;
  origin: ItemOrigin;
  acquiredAt: number;
}

export interface PlacedFurniture {
  instanceId: string;
  catalogId: HomeArtifactCatalogId;
  x: number;
  y: number;
  room: HomeRoomExpansion;
}

export interface PersistentUserProfile {
  uid: string;
  coins: number;
  wins: number;
  matchesPlayed: number;
  unlockedRooms: HomeRoomExpansion[];
  inventory: InventoryEntry[];
  placedFurniture: PlacedFurniture[];
  mutedUids?: string[];
  blockedUids?: string[];
}

export type PartyMatchMode = '1v1' | '2v2' | '3v3' | '4v4' | 'ffa';

export interface WagerEntry {
  uid: string;
  playerName: string;
  instanceId: string;
  catalogId: HomeArtifactCatalogId;
}

export const MATCH_MODE_LIST: {
  id: PartyMatchMode;
  label: string;
  participants: string;
  maxPlayers: number;
}[] = [
  { id: 'ffa', label: 'Todos contra todos', participants: 'Variable (2-10)', maxPlayers: 10 },
  { id: '1v1', label: 'Duelo', participants: '1 vs. 1', maxPlayers: 2 },
  { id: '2v2', label: 'Parejas', participants: '2 vs. 2', maxPlayers: 4 },
  { id: '3v3', label: 'Tríos', participants: '3 vs. 3', maxPlayers: 6 },
  { id: '4v4', label: 'Equipos', participants: '4 vs. 4', maxPlayers: 8 },
];

export const ARTIFACT_CATALOG: Record<HomeArtifactCatalogId, ArtifactDefinition> = {
  tattered_rug: {
    id: 'tattered_rug',
    name: 'Alfombra de Feria Sospechosa',
    emoji: '🧶',
    category: 'mueble',
    origin: 'starter',
    rarity: 'común',
    description: 'Moxter te la regaló para tapar un agujero hacia el vacío.',
    interactiveHint: '«Debajo hay polvo estelar y recibos de alquiler vencidos.»',
  },
  carnival_sofa: {
    id: 'carnival_sofa',
    name: 'Sofá con Resortes Saltarines',
    emoji: '🛋️',
    category: 'mueble',
    origin: 'gameplay',
    rarity: 'común',
    description: 'Cómodo hasta que el tercer cojín intenta morderte.',
    interactiveHint: '¡BOING! Encontraste 5 fichas olvidadas entre los cojines.',
  },
  talking_fridge: {
    id: 'talking_fridge',
    name: 'Refrigerador Parlante',
    emoji: '🧊',
    category: 'artefacto',
    origin: 'gameplay',
    rarity: 'caótico',
    description: 'Juzga tus hábitos alimenticios a las 3 AM y escupe frascos de mermelada.',
    interactiveHint: '«¿Otra vez abriéndome sin hambre? Toma un sándwich interdimensional y cierra la puerta.»',
  },
  dimensional_tv: {
    id: 'dimensional_tv',
    name: 'Televisor de Otras Dimensiones',
    emoji: '📺',
    category: 'artefacto',
    origin: 'gameplay',
    rarity: 'caótico',
    description: 'Sintoniza telenovelas de universos donde los alces gobiernan la bolsa.',
    interactiveHint: '📺 Canal ∞: «Noticias Astrales: Alce con chaleco buscado en 14 galaxias por deber la renta.»',
  },
  portal_toilet: {
    id: 'portal_toilet',
    name: 'Inodoro-Portal Secreto',
    emoji: '🚽',
    category: 'artefacto',
    origin: 'gameplay',
    rarity: 'caótico',
    description: 'Tirar de la cadena te teletransporta a una habitación secreta oculta.',
    interactiveHint: '🌀 ¡FLUSH DIMENSIONAL! Te absorbió hacia la Bóveda Secreta del Inodoro.',
  },
  scrap_arcade: {
    id: 'scrap_arcade',
    name: 'Arcade «Atrapa al Patito»',
    emoji: '🕹️',
    category: 'arcade',
    origin: 'gameplay',
    rarity: 'raro',
    description: 'Máquina recreativa casera para jugar minijuegos dentro de tu hogar.',
    interactiveHint: '🕹️ ¡Iniciando minijuego casero de reflejos!',
  },
  jam_trophy: {
    id: 'jam_trophy',
    name: 'Copa Sobreviviente de Mermelada',
    emoji: '🏆',
    category: 'trofeo',
    origin: 'gameplay',
    rarity: 'raro',
    description: 'Trofeo exclusivo ganado al sobrevivir a los experimentos de Moxter.',
    interactiveHint: '✨ Brilla con orgullo y huele ligeramente a fresa explosiva.',
  },
  pet_rubber_duck: {
    id: 'pet_rubber_duck',
    name: 'Patito Astral Invocado',
    emoji: '🦆',
    category: 'mascota',
    origin: 'gameplay',
    rarity: 'raro',
    description: 'Criatura invocada que grazna en cuatro idiomas muertos.',
    interactiveHint: '🦆 «¡CUAC CÓSMICO!» (Parece aprobarte como dueño).',
  },
  golden_antler_throne: {
    id: 'golden_antler_throne',
    name: 'Trono Dorado de Fundador (VIP)',
    emoji: '👑',
    category: 'mueble',
    origin: 'premium',
    rarity: 'premium',
    description: 'Objeto adquirido en tienda real. Protegido: jamás puede apostarse ni robarse.',
    interactiveHint: '🔒 Objeto Premium Protegido: «Ni siquiera Moxter tiene permiso legal para robarte este trono.»',
  },
};

/**
 * Regla de integridad económica:
 * Los objetos comprados con dinero real (`premium`) o iniciales básicos (`starter`)
 * NO pueden apostarse ni perderse por robo. Solo los obtenidos jugando (`gameplay`).
 */
export function isItemWagerable(entry: InventoryEntry): boolean {
  return entry.origin === 'gameplay';
}
