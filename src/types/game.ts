import type { PartyMatchMode, WagerEntry } from './social';

export type RoomStatus = 'lobby' | 'playing' | 'round_end';

export type MinigameId =
  | 'hot_potato'
  | 'smash_brawl'
  | 'lights_out'
  | 'blender'
  | 'falling_floor'
  | 'red_light'
  | 'paint_jam'
  | 'zero_safety';

export interface MinigameDefinition {
  id: MinigameId;
  name: string;
  emoji: string;
  tag: string;
  description: string;
  accent: string;
}

export const MINIGAME_CATALOG: MinigameDefinition[] = [
  {
    id: 'hot_potato',
    name: 'El Gato Kamikaze',
    emoji: '🐱',
    tag: 'Supervivencia',
    description:
      'Un gato-bomba persigue al jugador más cercano y se aferra a él. ¡Lánzalo a otro peluche antes de que explote!',
    accent: '#FF6B8B',
  },
  {
    id: 'smash_brawl',
    name: '¡A Volar! (Smash)',
    emoji: '🥊',
    tag: 'Pelea · 3 Vidas',
    description:
      'Acumula % de daño, recoge armas que caen del cielo y saca volando a tus rivales fuera de la plataforma.',
    accent: '#FF9F68',
  },
  {
    id: 'lights_out',
    name: '¡Apaguen las Luces!',
    emoji: '🔦',
    tag: 'Tensión Psicológica',
    description:
      'Reconoce el cuadrilátero, quédate a oscuras con 1 solo disparo a ciegas y sobrevive a la revelación de Moxter.',
    accent: '#9D4EDD',
  },
  {
    id: 'blender',
    name: 'La Licuadora',
    emoji: '🌀',
    tag: 'Supervivencia',
    description:
      'Plataforma circular que se encoge y gira con cuchillas y caramelos gigantes que te empujan al vacío.',
    accent: '#C76BFF',
  },
  {
    id: 'falling_floor',
    name: 'Piso Traicionero',
    emoji: '🕳️',
    tag: 'Supervivencia',
    description:
      'Las baldosas se desintegran tras pisarlas mientras Moxter altera la gravedad. ¡No caigas!',
    accent: '#FFCF48',
  },
  {
    id: 'red_light',
    name: '¡Quédate Quieto!',
    emoji: '👁️',
    tag: 'Sigilo & Empujones',
    description:
      'Avanza hacia la meta cuando el Ojo de Moxter duerme. ¡Si te mueves cuando mira, explotas!',
    accent: '#C5F846',
  },
  {
    id: 'paint_jam',
    name: 'Pintura de Jalea',
    emoji: '🍓',
    tag: 'Territorio',
    description:
      'Pinta más baldosas de tu color que nadie y choca rivales para hacerlos explotar en mermelada.',
    accent: '#FF4D6D',
  },
  {
    id: 'zero_safety',
    name: 'Seguridad Cero',
    emoji: '🔨',
    tag: 'Carrera',
    description:
      'Carrera en línea recta con martillos acolchados giratorios y puertas falsas hacia la meta.',
    accent: '#5CE1E6',
  },
];

export type PlushieSpecies =
  | 'raccoon'
  | 'bunny'
  | 'axolotl'
  | 'frog'
  | 'bear'
  | 'fox'
  | 'dog'
  | 'mouse'
  | 'skunk'
  | 'beaver'
  | 'cat';

export type OutfitId =
  | 'none'
  | 'punk_vest'
  | 'patched_sweater'
  | 'welder_apron'
  | 'pirate_coat'
  | 'striped_sweater';

export type AccessoryId =
  | 'none'
  | 'punk_cap'
  | 'goggles'
  | 'party_hat'
  | 'pirate_hat'
  | 'beanie'
  | 'star_chain';

export type EmoteId = 'rock' | 'smug' | 'crazy' | 'cheer';

export type MoxterSpellType =
  | 'turbo_rent_evasion'
  | 'portal_swap'
  | 'fuse_tamper'
  | 'cheap_resurrection'
  | 'portal_bumpers';

export interface MoxterChaosEvent {
  spell: MoxterSpellType;
  title: string;
  quote: string;
  triggeredAt: number;
  expiresAt: number;
  revivedUid?: string;
}

export interface PlayerCustomization {
  name: string;
  color: string;
  species: PlushieSpecies;
  outfit: OutfitId;
  accessory: AccessoryId;
  emote: EmoteId;
}

export interface PlayerState {
  name: string;
  color: string;
  species?: PlushieSpecies;
  outfit?: OutfitId;
  accessory?: AccessoryId;
  emote?: EmoteId;
  ready?: boolean;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  facingX?: number;
  facingY?: number;
  alive: boolean;
  score: number;
  isBomb: boolean;
  isBot?: boolean;
}

export interface ExplosionEvent {
  uid: string;
  name: string;
  color: string;
  species?: PlushieSpecies;
  x: number;
  y: number;
  at: number;
}

export interface BombTransferEvent {
  fromUid: string;
  toUid: string;
  x: number;
  y: number;
  at: number;
}

export interface KamikazeCatState {
  mode: 'chasing' | 'attached' | 'thrown';
  x: number;
  y: number;
  vx: number;
  vy: number;
  attachedToUid: string | null;
  ignoreUid?: string | null;
  ignoreUntil?: number;
  thrownUntil?: number;
}

export type SmashItemKind = 'hammer' | 'bat' | 'bomb' | 'heal' | 'speed';

export interface SmashDropItem {
  id: string;
  kind: SmashItemKind;
  x: number;
  y: number;
}

export interface MinigameRuntimeState {
  // ¡A Volar! (Smash)
  smashStocks?: Record<string, number>;
  smashDamage?: Record<string, number>;
  smashWeapons?: Record<string, { kind: 'hammer' | 'bat' | 'bomb'; uses: number }>;
  smashSpeedUntil?: Record<string, number>;
  smashDrops?: SmashDropItem[];
  smashPendingAttack?: {
    uid: string;
    x: number;
    y: number;
    angle: number;
    at: number;
  } | null;
  smashKnockbackEvent?: {
    attackerUid: string;
    targetUid: string;
    vx: number;
    vy: number;
    x: number;
    y: number;
    label: string;
    at: number;
  } | null;
  // El Gato Kamikaze
  kamikazeCat?: KamikazeCatState | null;
  // La Licuadora
  blenderRadius?: number;
  blenderStartedAt?: number;
  // Piso Traicionero (clave = "col_row", valor = timestamp de colapso)
  brokenTiles?: Record<string, number>;
  // Quédate Quieto
  eyePhase?: 'green' | 'warning' | 'red';
  eyeSwitchAt?: number;
  // Pintura de Jalea (clave = "col_row", valor = uid)
  paintTiles?: Record<string, string>;
  // Seguridad Cero (índice de puerta falsa por columna, 0..2)
  doorFakeMask?: number[];
  // ¡Apaguen las Luces!
  lightsPhase?: 'recon' | 'darkness' | 'reveal';
  lightsPhaseEndsAt?: number;
  lightsShots?: Record<string, { x: number; y: number; angle: number; at: number }>;
  lightsRevealOrder?: string[];
  lightsRevealIndex?: number;
  lightsHits?: Record<string, string>;
  lightsTrajectories?: Record<
    string,
    {
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      hitUid: string | null;
    }
  >;
  lightsRoundNum?: number;
}

export interface RoomData {
  status: RoomStatus;
  hostId: string;
  minigame: MinigameId;
  matchMode?: PartyMatchMode;
  isPublicSummon?: boolean;
  roundsTotal?: number;
  wagers?: Record<string, WagerEntry>;
  stealModeAccepted?: boolean;
  countdownEndsAt?: number;
  roundEndsAt: number;
  winnerId: string | null;
  rewardGrantedForRound?: number;
  moxterMagicEnabled?: boolean;
  moxterChaos?: MoxterChaosEvent | null;
  minigameState?: MinigameRuntimeState | null;
  bombTransferredAt?: number;
  lastExplosion?: ExplosionEvent | null;
  lastTransfer?: BombTransferEvent | null;
  players: Record<string, PlayerState>;
}

export interface ArenaObstacle {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'bumper' | 'crate' | 'donut' | 'portal';
  label?: string;
}

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 600;
export const PLAYER_RADIUS = 26;
export const BOMB_COOLDOWN_MS = 1000;
export const NETWORK_SYNC_INTERVAL_MS = 75;

export const PLUSHIE_PALETTE: { name: string; hex: string }[] = [
  { name: 'Menta Mapache', hex: '#8CE0C5' },
  { name: 'Crema Vainilla', hex: '#F6E4C4' },
  { name: 'Rosa Punk', hex: '#FF85A1' },
  { name: 'Lila Portal', hex: '#C39BE8' },
  { name: 'Azul Chatarra', hex: '#6BA6C1' },
  { name: 'Cian Soldador', hex: '#5CE1E6' },
  { name: 'Verde Rana', hex: '#9AD94B' },
  { name: 'Durazno Ajolote', hex: '#FFA686' },
];

export const PLUSHIE_SPECIES_LIST: {
  id: PlushieSpecies;
  label: string;
  emoji: string;
  coat: string;
  bio: string;
}[] = [
  { id: 'raccoon', label: 'El Tramposo', emoji: '🦝', coat: '#AF918B', bio: 'Mapache sinvergüenza. Hasta cuando pierde parece que te ganó.' },
  { id: 'bunny', label: 'Rabit el Rabit', emoji: '🐰', coat: '#FFDF58', bio: 'Conejo malvado. Esos dientes nunca anuncian nada bueno.' },
  { id: 'fox', label: 'La Zorrikueta', emoji: '🦊', coat: '#FF9047', bio: 'Zorra coqueta. Se enamora antes de que termine la cuenta atrás.' },
  { id: 'frog', label: 'Zapito Pito', emoji: '🐸', coat: '#B5E63D', bio: 'Rana de mirada perdida. Vive a medio salto de otra dimensión.' },
  { id: 'bear', label: 'Asom Broso', emoji: '🐻', coat: '#BC723B', bio: 'Oso rabioso. Lo despertaron a mitad de la hibernación.' },
  { id: 'cat', label: 'Gaturry', emoji: '🐱', coat: '#DDA4F3', bio: 'Gata astuta y asustadiza. Calcula la salida antes de entrar.' },
  { id: 'beaver', label: 'Casti el Castigador', emoji: '🦫', coat: '#D18341', bio: 'Castor de pura fachada. Se hace el rudo y tiembla por dentro.' },
  { id: 'skunk', label: 'Edi la Dionda', emoji: '🦨', coat: '#534153', bio: 'Mofeta de mirada inocente. Coquetea sin darse cuenta.' },
  { id: 'mouse', label: 'Ratero Malas Pulgas', emoji: '🐭', coat: '#FFC1AA', bio: 'Ratón de mecha corta. Siempre encuentra algo que reclamar.' },
  { id: 'dog', label: 'Dora', emoji: '🐶', coat: '#51404B', bio: 'Border collie despistada. Todavía está buscando la pelota.' },
  { id: 'axolotl', label: 'Ajolote', emoji: '🦎', coat: '#FDA4BA', bio: 'Invitado del taller original.' },
];

export const OUTFIT_CATALOG: {
  id: OutfitId;
  label: string;
  color: string;
  price?: number;
}[] = [
  { id: 'punk_vest', label: 'Chaleco Punk', color: '#FF6B9D' },
  { id: 'welder_apron', label: 'Delantal Chatarra', color: '#F4B942' },
  { id: 'pirate_coat', label: 'Casaca Pirata', color: '#8D3B4C' },
  { id: 'striped_sweater', label: 'Suéter Rayado', color: '#C84B31' },
  { id: 'patched_sweater', label: 'Suéter Remendado', color: '#9DB496' },
  { id: 'none', label: 'Pelaje Libre', color: '#E9D5FF' },
];

export const ACCESSORY_CATALOG: {
  id: AccessoryId;
  label: string;
  price?: number;
}[] = [
  { id: 'punk_cap', label: 'Gorra Estrella' },
  { id: 'goggles', label: 'Gafas Chatarra' },
  { id: 'pirate_hat', label: 'Tricornio Pirata' },
  { id: 'beanie', label: 'Gorro Tejido' },
  { id: 'party_hat', label: 'Cono de Fiesta' },
  { id: 'star_chain', label: 'Medallón Estrella' },
  { id: 'none', label: 'Sin Accesorio' },
];

export const EMOTE_CATALOG: {
  id: EmoteId;
  label: string;
  subtitle: string;
}[] = [
  { id: 'rock', label: '🤘 Rock & Caos', subtitle: 'Actitud punk de escenario' },
  { id: 'smug', label: '😏 Sobrado', subtitle: 'Mirada sarcástica de Moxter' },
  { id: 'crazy', label: '🤪 Desquiciado', subtitle: 'Risa antes de explotar' },
  { id: 'cheer', label: '🎉 Fiestero', subtitle: 'Brazos arriba sin miedo' },
];

export const ARENA_OBSTACLES: ArenaObstacle[] = [
  { id: 'center_donut', x: 480, y: 300, radius: 52, kind: 'donut' },
  { id: 'tl_bumper', x: 230, y: 175, radius: 36, kind: 'bumper' },
  { id: 'tr_bumper', x: 730, y: 175, radius: 36, kind: 'bumper' },
  { id: 'bl_bumper', x: 230, y: 425, radius: 36, kind: 'bumper' },
  { id: 'br_bumper', x: 730, y: 425, radius: 36, kind: 'bumper' },
];

export const EXTRA_PORTAL_OBSTACLES: ArenaObstacle[] = [
  { id: 'portal_left', x: 335, y: 300, radius: 32, kind: 'portal' },
  { id: 'portal_right', x: 625, y: 300, radius: 32, kind: 'portal' },
];
