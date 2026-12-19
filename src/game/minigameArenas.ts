import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  type MinigameRuntimeState,
  type PlayerState,
  type SmashDropItem,
  type SmashItemKind,
} from '../types/game';
import { drawStarShape } from './cartoonRenderer';

const INK = '#1E1B24';

export const FALL_COLS = 12;
export const FALL_ROWS = 7;
export const FALL_PAD_X = 48;
export const FALL_PAD_Y = 44;
export const FALL_TILE_W = (ARENA_WIDTH - FALL_PAD_X * 2) / FALL_COLS;
export const FALL_TILE_H = (ARENA_HEIGHT - FALL_PAD_Y * 2) / FALL_ROWS;

export const PAINT_COLS = 12;
export const PAINT_ROWS = 8;
export const PAINT_PAD_X = 36;
export const PAINT_PAD_Y = 36;
export const PAINT_TILE_W = (ARENA_WIDTH - PAINT_PAD_X * 2) / PAINT_COLS;
export const PAINT_TILE_H = (ARENA_HEIGHT - PAINT_PAD_Y * 2) / PAINT_ROWS;

export const ZERO_HAMMERS = [
  { x: 280, y: 300, armLen: 120, speed: 2.3 },
  { x: 640, y: 300, armLen: 130, speed: -2.8 },
];

export const ZERO_DOOR_XS = [455, 785];
export const ZERO_FINISH_X = 895;
export const RED_LIGHT_FINISH_X = 875;

/**
 * 1. LA LICUADORA: Plataforma circular giratoria sobre el vacío con brazos de caramelos/sierras.
 */
export function drawBlenderArena(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  currentRadius: number,
  bladeAngle: number
): void {
  // Vacío cósmico exterior
  ctx.fillStyle = '#1E0D2B';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;

  // Anillo de peligro rojo pulsante en el borde
  ctx.save();
  ctx.strokeStyle = '#FF2A55';
  ctx.lineWidth = 8;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, currentRadius + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Disco giratorio de la licuadora
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(timeSec * 0.45);

  ctx.fillStyle = '#FFF5E4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, currentRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sectores pastel de feria
  const slices = 8;
  for (let i = 0; i < slices; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      currentRadius - 4,
      (i * Math.PI * 2) / slices,
      ((i + 1) * Math.PI * 2) / slices
    );
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#F3E8FF' : '#FFE5EC';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,27,36,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Brazos giratorios con caramelos gigantes / sierras de peluche
  ctx.save();
  ctx.translate(cx, cy);
  for (let b = 0; b < 2; b++) {
    const ang = bladeAngle + b * Math.PI;
    ctx.save();
    ctx.rotate(ang);

    // Barra metálica
    ctx.fillStyle = '#A84CF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(0, -10, currentRadius * 0.92, 20, 10);
    ctx.fill();
    ctx.stroke();

    // Caramelo gigante / sierra en la punta
    const tipX = currentRadius * 0.85;
    ctx.fillStyle = '#FF2A55';
    ctx.beginPath();
    ctx.arc(tipX, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawStarShape(ctx, tipX, 0, 6, 13, 6, '#FFCF48');
    ctx.restore();
  }

  // Eje central
  ctx.fillStyle = '#FFCF48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * 2. PISO TRAICIONERO: Cuadrícula de baldosas que tiemblan y caen al vacío tras pisarlas.
 */
export function drawFallingFloorArena(
  ctx: CanvasRenderingContext2D,
  nowEpoch: number,
  brokenTiles: Record<string, number>
): void {
  // Abismo oscuro debajo
  ctx.fillStyle = '#180B24';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  for (let row = 0; row < FALL_ROWS; row++) {
    for (let col = 0; col < FALL_COLS; col++) {
      const key = `${col}_${row}`;
      const stepAt = brokenTiles[key];
      const elapsed = stepAt ? nowEpoch - stepAt : -1;

      // Si ya pasaron 700ms desde el pisotón, la baldosa desapareció en el abismo
      if (elapsed >= 700) {
        continue;
      }

      const tx = FALL_PAD_X + col * FALL_TILE_W + 2;
      const ty = FALL_PAD_Y + row * FALL_TILE_H + 2;
      const tw = FALL_TILE_W - 4;
      const th = FALL_TILE_H - 4;

      let shakeX = 0;
      let fill = (col + row) % 2 === 0 ? '#FFF7EC' : '#E9D5FF';

      if (elapsed >= 0) {
        shakeX = Math.sin(nowEpoch * 0.08 + col) * 4;
        fill = elapsed > 350 ? '#FF4D6D' : '#FFCF48';
      }

      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(tx + shakeX, ty, tw, th, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

/**
 * 3. ¡QUÉDATE QUIETO!: Pista con el Ojo Invocado de Moxter vigilando el movimiento.
 */
export function drawRedLightArena(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  eyePhase: 'green' | 'warning' | 'red'
): void {
  ctx.fillStyle = '#3B1E3E';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Pista central
  ctx.fillStyle = '#FFF5E4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(24, 24, ARENA_WIDTH - 48, ARENA_HEIGHT - 48, 24);
  ctx.fill();
  ctx.stroke();

  // Zona de salida
  ctx.fillStyle = '#E0FBF8';
  ctx.fillRect(28, 28, 86, ARENA_HEIGHT - 56);

  // Línea de Meta a cuadros a la derecha
  const squareSize = 26;
  for (let y = 28; y < ARENA_HEIGHT - 28; y += squareSize) {
    const idx = Math.floor(y / squareSize);
    ctx.fillStyle = idx % 2 === 0 ? INK : '#FFFFFF';
    ctx.fillRect(RED_LIGHT_FINISH_X, y, 22, squareSize);
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : INK;
    ctx.fillRect(RED_LIGHT_FINISH_X + 22, y, 22, squareSize);
  }

  // Ojo Gigante Invocado de Moxter en la parte superior derecha
  const eyeX = ARENA_WIDTH - 125;
  const eyeY = 90;
  ctx.save();
  ctx.translate(eyeX, eyeY);

  // Aura del ojo según fase
  ctx.fillStyle =
    eyePhase === 'red'
      ? 'rgba(255, 42, 85, 0.25)'
      : eyePhase === 'warning'
      ? 'rgba(255, 207, 72, 0.35)'
      : 'rgba(197, 248, 70, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 58 + Math.sin(timeSec * 8) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Globo ocular
  ctx.fillStyle = eyePhase === 'red' ? '#FFE3E8' : '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, eyePhase === 'green' ? 10 : 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (eyePhase !== 'green') {
    ctx.fillStyle = eyePhase === 'red' ? '#FF2A55' : '#FFCF48';
    ctx.beginPath();
    ctx.arc(-6, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-8, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cartel de estado
  ctx.font = '800 13px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText(
    eyePhase === 'red'
      ? '👁️ ¡NO TE MUEVAS!'
      : eyePhase === 'warning'
      ? '⚠️ ¡VA A MIRAR!'
      : '💤 ¡CORRE!',
    0,
    52
  );
  ctx.restore();
}

/**
 * 4. PINTURA DE JALEA: Cuadrícula pintable tipo Splatoon de mermelada.
 */
export function drawPaintJamArena(
  ctx: CanvasRenderingContext2D,
  paintTiles: Record<string, string>,
  players: Record<string, PlayerState>
): void {
  ctx.fillStyle = '#3A1F3D';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.fillStyle = '#FFF8EE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(24, 24, ARENA_WIDTH - 48, ARENA_HEIGHT - 48, 24);
  ctx.fill();
  ctx.stroke();

  for (let row = 0; row < PAINT_ROWS; row++) {
    for (let col = 0; col < PAINT_COLS; col++) {
      const key = `${col}_${row}`;
      const ownerUid = paintTiles[key];
      const ownerColor = ownerUid ? players[ownerUid]?.color : null;

      const tx = PAINT_PAD_X + col * PAINT_TILE_W + 2;
      const ty = PAINT_PAD_Y + row * PAINT_TILE_H + 2;
      const tw = PAINT_TILE_W - 4;
      const th = PAINT_TILE_H - 4;

      ctx.fillStyle = ownerColor ?? '#F3ECE4';
      ctx.strokeStyle = ownerColor ? INK : 'rgba(30,27,36,0.12)';
      ctx.lineWidth = ownerColor ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 8);
      ctx.fill();
      ctx.stroke();
    }
  }
}

/**
 * 5. SEGURIDAD CERO: Carrera recta con martillos acolchados giratorios y puertas falsas.
 */
export function drawZeroSafetyArena(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  state: MinigameRuntimeState | null | undefined
): void {
  ctx.fillStyle = '#3A1F3D';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Pista principal
  ctx.fillStyle = '#FFF5E4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(24, 24, ARENA_WIDTH - 48, ARENA_HEIGHT - 48, 24);
  ctx.fill();
  ctx.stroke();

  // Carriles punteados
  ctx.strokeStyle = 'rgba(30,27,36,0.12)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  [210, 390].forEach((ly) => {
    ctx.beginPath();
    ctx.moveTo(30, ly);
    ctx.lineTo(ARENA_WIDTH - 30, ly);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Meta a la derecha
  const squareSize = 26;
  for (let y = 28; y < ARENA_HEIGHT - 28; y += squareSize) {
    const idx = Math.floor(y / squareSize);
    ctx.fillStyle = idx % 2 === 0 ? INK : '#FFFFFF';
    ctx.fillRect(ZERO_FINISH_X, y, 22, squareSize);
  }

  // Filas de puertas (2 columnas, 3 puertas cada una)
  const fakeMask = state?.doorFakeMask ?? [1, 2];
  const doorHeight = 148;
  const doorYs = [64, 226, 388];

  ZERO_DOOR_XS.forEach((dx, colIdx) => {
    doorYs.forEach((dy, rowIdx) => {
      const isFake = fakeMask[colIdx] === rowIdx;
      ctx.save();
      ctx.fillStyle = isFake ? '#FF85A1' : '#94E8B4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(dx - 16, dy, 32, doorHeight, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 18px "Fredoka", sans-serif';
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚪', dx, dy + doorHeight / 2);
      ctx.restore();
    });
  });

  // Martillos acolchados giratorios
  ZERO_HAMMERS.forEach((h) => {
    const ang = timeSec * h.speed;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(ang);

    ctx.fillStyle = '#FFCF48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-10, -h.armLen, 20, h.armLen * 2, 10);
    ctx.fill();
    ctx.stroke();

    // Cabezas acolchadas rojas en ambos extremos
    [-h.armLen, h.armLen].forEach((hy) => {
      ctx.fillStyle = '#FF2A55';
      ctx.beginPath();
      ctx.roundRect(-26, hy - 18, 52, 36, 12);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#A84CF5';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

export const SMASH_STAGE_BOUNDS = {
  minX: 165,
  maxX: 795,
  minY: 110,
  maxY: 490,
};

export const SMASH_ITEM_META: Record<
  SmashItemKind,
  { emoji: string; label: string; bg: string }
> = {
  hammer: { emoji: '🔨', label: 'Martillo x1.8', bg: '#FFCF48' },
  bat: { emoji: '🏏', label: 'Bate Cósmico', bg: '#5CE1E6' },
  bomb: { emoji: '💣', label: 'Bomba Área', bg: '#FF6B8B' },
  heal: { emoji: '🍓', label: '-35% Daño', bg: '#94E8B4' },
  speed: { emoji: '⚡', label: 'Turbo 6s', bg: '#C5F846' },
};

/**
 * 7. ¡A VOLAR! (SMASH): Plataforma flotante sobre el abismo con armas y objetos caídos.
 */
export function drawSmashArena(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  drops: SmashDropItem[]
): void {
  // Abismo cósmico alrededor de la plataforma
  ctx.fillStyle = '#1B0D2A';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Estrellitas flotantes del vacío
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 173 + timeSec * 12) % ARENA_WIDTH);
    const sy = ((i * 97) % ARENA_HEIGHT);
    ctx.fillRect(sx, sy, 3, 3);
  }

  const { minX, maxX, minY, maxY } = SMASH_STAGE_BOUNDS;
  const w = maxX - minX;
  const h = maxY - minY;

  // Sombra 3D gruesa debajo de la plataforma flotante
  ctx.fillStyle = '#4B2354';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(minX, minY + 18, w, h, 28);
  ctx.fill();
  ctx.stroke();

  // Superficie de combate estilo arena Smash
  ctx.fillStyle = '#FFF5E4';
  ctx.strokeStyle = '#FFCF48';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(minX, minY, w, h, 28);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Emblema Smash en el centro de la plataforma
  ctx.save();
  ctx.strokeStyle = 'rgba(168, 76, 245, 0.22)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 95, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ARENA_WIDTH / 2 - 22, ARENA_HEIGHT / 2 - 95);
  ctx.lineTo(ARENA_WIDTH / 2 - 22, ARENA_HEIGHT / 2 + 95);
  ctx.moveTo(ARENA_WIDTH / 2 - 95, ARENA_HEIGHT / 2 + 24);
  ctx.lineTo(ARENA_WIDTH / 2 + 95, ARENA_HEIGHT / 2 + 24);
  ctx.stroke();
  ctx.restore();

  // Dibujar armas y objetos caídos del cielo
  for (const item of drops) {
    const meta = SMASH_ITEM_META[item.kind];
    const bob = Math.sin(timeSec * 5 + item.x) * 4;
    ctx.save();
    ctx.translate(item.x, item.y + bob);

    ctx.fillStyle = 'rgba(30,27,36,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 18 - bob, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = meta.bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.emoji, 0, 1);
    ctx.restore();
  }
}

/**
 * Dibuja las tarjetas inferiores de Smash con 3 vidas (corazones) y % de daño acumulado.
 */
export function drawSmashHudBadges(
  ctx: CanvasRenderingContext2D,
  players: Record<string, PlayerState>,
  stocks: Record<string, number>,
  damage: Record<string, number>,
  weapons: Record<string, { kind: 'hammer' | 'bat' | 'bomb'; uses: number }>
): void {
  const entries = Object.entries(players);
  if (entries.length === 0) return;

  const cardW = 152;
  const gap = 12;
  const totalW = entries.length * cardW + (entries.length - 1) * gap;
  const startX = Math.max(20, (ARENA_WIDTH - totalW) / 2);
  const y = ARENA_HEIGHT - 64;

  entries.forEach(([uid, p], idx) => {
    const x = startX + idx * (cardW + gap);
    const st = stocks[uid] ?? (p.alive ? 3 : 0);
    const dmg = damage[uid] ?? 0;
    const wep = weapons[uid];

    ctx.save();
    ctx.fillStyle = st > 0 ? 'rgba(30, 27, 36, 0.92)' : 'rgba(30, 27, 36, 0.55)';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 54, 12);
    ctx.fill();
    ctx.stroke();

    // Nombre + arma equipada
    ctx.font = '800 11px "Fredoka", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    const wepText = wep ? ` ${SMASH_ITEM_META[wep.kind].emoji}x${wep.uses}` : '';
    ctx.fillText(`${p.name.slice(0, 10)}${wepText}`, x + 8, y + 16);

    // 3 Vidas (corazones)
    ctx.font = '700 12px sans-serif';
    let hearts = '';
    for (let h = 0; h < 3; h++) {
      hearts += h < st ? '❤️' : '🖤';
    }
    ctx.fillText(hearts, x + 8, y + 38);

    // % de Daño acumulado (blanco -> amarillo -> rojo intenso)
    ctx.font = '900 18px "Fredoka", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle =
      dmg >= 120 ? '#FF2A55' : dmg >= 60 ? '#FFCF48' : '#FFFFFF';
    ctx.fillText(`${dmg}%`, x + cardW - 8, y + 40);
    ctx.restore();
  });
}

export interface LightsBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export const LIGHTS_ARENA_BOUNDS: LightsBounds = {
  minX: 160,
  maxX: 800,
  minY: 60,
  maxY: 540,
};

/**
 * El cuadrilátero de "¡Apaguen las Luces!" se va achicando progresivamente en cada ronda.
 */
export function getLightsOutBounds(roundNum = 1): LightsBounds {
  const shrink = Math.min(140, Math.max(0, roundNum - 1) * 45);
  return {
    minX: LIGHTS_ARENA_BOUNDS.minX + shrink,
    maxX: LIGHTS_ARENA_BOUNDS.maxX - shrink,
    minY: LIGHTS_ARENA_BOUNDS.minY + Math.round(shrink * 0.72),
    maxY: LIGHTS_ARENA_BOUNDS.maxY - Math.round(shrink * 0.72),
  };
}

export const LIGHTS_OBSTACLES = [
  { id: 'pillar_c', x: 480, y: 300, radius: 42 },
  { id: 'pillar_nw', x: 325, y: 185, radius: 32 },
  { id: 'pillar_ne', x: 635, y: 185, radius: 32 },
  { id: 'pillar_sw', x: 325, y: 415, radius: 32 },
  { id: 'pillar_se', x: 635, y: 415, radius: 32 },
];

/**
 * Traza la bala paso a paso desde el tirador para detectar si impacta primero
 * en un obstáculo, una pared del cuadrilátero o en un jugador adversario.
 */
export function castLightsOutBullet(
  shooterUid: string,
  startX: number,
  startY: number,
  angle: number,
  players: Record<string, { x: number; y: number; alive: boolean }>,
  bounds: LightsBounds = LIGHTS_ARENA_BOUNDS
): { endX: number; endY: number; hitUid: string | null } {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const step = 6;
  const maxDist = 900;

  for (let d = 24; d <= maxDist; d += step) {
    const px = startX + dx * d;
    const py = startY + dy * d;

    if (
      px <= bounds.minX ||
      px >= bounds.maxX ||
      py <= bounds.minY ||
      py >= bounds.maxY
    ) {
      return { endX: px, endY: py, hitUid: null };
    }

    for (const obs of LIGHTS_OBSTACLES) {
      if (Math.hypot(px - obs.x, py - obs.y) <= obs.radius) {
        return { endX: px, endY: py, hitUid: null };
      }
    }

    for (const [uid, p] of Object.entries(players)) {
      if (uid === shooterUid || !p.alive) continue;
      if (Math.hypot(px - p.x, py - p.y) <= 28) {
        return { endX: px, endY: py, hitUid: uid };
      }
    }
  }

  return {
    endX: startX + dx * maxDist,
    endY: startY + dy * maxDist,
    hitUid: null,
  };
}

/**
 * 6. ¡APAGUEN LAS LUCES!: Cuadrilátero cenital 2D que se achica cada ronda.
 */
export function drawLightsOutArena(
  ctx: CanvasRenderingContext2D,
  bounds: LightsBounds = LIGHTS_ARENA_BOUNDS
): void {
  ctx.fillStyle = '#180E22';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  const { minX, maxX, minY, maxY } = bounds;
  const w = maxX - minX;
  const h = maxY - minY;

  // Borde exterior de peligro rojo si el mapa ya se achicó
  if (minX > LIGHTS_ARENA_BOUNDS.minX) {
    ctx.strokeStyle = 'rgba(255, 42, 85, 0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(
      LIGHTS_ARENA_BOUNDS.minX,
      LIGHTS_ARENA_BOUNDS.minY,
      LIGHTS_ARENA_BOUNDS.maxX - LIGHTS_ARENA_BOUNDS.minX,
      LIGHTS_ARENA_BOUNDS.maxY - LIGHTS_ARENA_BOUNDS.minY
    );
    ctx.setLineDash([]);
  }

  // Suelo del cuadrilátero
  ctx.fillStyle = '#EFE6DD';
  ctx.strokeStyle = '#FFCF48';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(minX, minY, w, h, 18);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cuadrícula táctica cenital
  ctx.strokeStyle = 'rgba(30,27,36,0.08)';
  ctx.lineWidth = 2;
  for (let gx = minX + 66; gx < maxX; gx += 66) {
    ctx.beginPath();
    ctx.moveTo(gx, minY);
    ctx.lineTo(gx, maxY);
    ctx.stroke();
  }
  for (let gy = minY + 60; gy < maxY; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(minX, gy);
    ctx.lineTo(maxX, gy);
    ctx.stroke();
  }

  // Pilares / Cajas de cobertura cenitales dentro o tocando el cuadrilátero
  for (const obs of LIGHTS_OBSTACLES) {
    if (
      obs.x + obs.radius < minX ||
      obs.x - obs.radius > maxX ||
      obs.y + obs.radius < minY ||
      obs.y - obs.radius > maxY
    ) {
      continue;
    }
    ctx.fillStyle = 'rgba(30,27,36,0.22)';
    ctx.beginPath();
    ctx.arc(obs.x + 4, obs.y + 6, obs.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7B2CBF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#A84CF5';
    ctx.beginPath();
    ctx.arc(obs.x, obs.y, obs.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

export interface BulletTrajectory {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  hitUid: string | null;
}

/**
 * Capa de oscuridad total o foco individual de Moxter con trayectorias de bala visibles.
 */
export function drawLightsOutOverlay(
  ctx: CanvasRenderingContext2D,
  phase: 'recon' | 'darkness' | 'reveal',
  localPos: { x: number; y: number } | null,
  localAlive: boolean,
  hasShot: boolean,
  roundNum: number,
  spotlightTarget: {
    x: number;
    y: number;
    name: string;
    wasHit: boolean;
  } | null,
  trajectoriesToShow: BulletTrajectory[],
  timeSec: number
): void {
  if (phase === 'recon') {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 27, 36, 0.85)';
    ctx.strokeStyle = '#FFCF48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ARENA_WIDTH / 2 - 245, 14, 490, 36, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 14px "Fredoka", sans-serif';
    ctx.fillStyle = '#FFCF48';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      roundNum > 1
        ? `🔥 ¡RONDA ${roundNum}! EL MAPA SE ACHICÓ • ¡MEMORIZA!`
        : '👀 ¡MEMORIZA EL CUADRILÁTERO! SE APAGAN LAS LUCES...',
      ARENA_WIDTH / 2,
      32
    );
    ctx.restore();
    return;
  }

  if (phase === 'darkness') {
    ctx.fillStyle = '#07040C';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    if (localPos && localAlive) {
      const pulse = 5 + Math.sin(timeSec * 6) * 1.2;
      ctx.save();
      ctx.fillStyle = hasShot ? 'rgba(197, 248, 70, 0.65)' : '#FFFFFF';
      ctx.shadowColor = hasShot ? '#C5F846' : '#FFFFFF';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(localPos.x, localPos.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.font = '800 15px "Fredoka", sans-serif';
    ctx.fillStyle = hasShot ? '#C5F846' : '#FFCF48';
    ctx.textAlign = 'center';
    ctx.fillText(
      !localAlive
        ? '💀 Estás fuera... espera en la oscuridad.'
        : hasShot
        ? '🔒 ¡DISPARO REALIZADO! Quieto hasta que Moxter encienda la luz...'
        : '🌑 OSCURIDAD • Muévete y haz CLIC o ESPACIO para disparar (te quedarás quieto al disparar)',
      ARENA_WIDTH / 2,
      30
    );
    ctx.restore();
    return;
  }

  if (phase === 'reveal' && spotlightTarget) {
    // 1. Máscara oscura con foco circular sobre el participante iluminado
    ctx.save();
    ctx.fillStyle = 'rgba(7, 4, 12, 0.9)';
    ctx.beginPath();
    ctx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.arc(spotlightTarget.x, spotlightTarget.y, 102, 0, Math.PI * 2, true);
    ctx.fill();

    // 2. Trayectorias reales de las balas reveladas por Moxter
    for (const tr of trajectoriesToShow) {
      ctx.save();
      ctx.strokeStyle = tr.hitUid ? '#FF2A55' : '#FFCF48';
      ctx.lineWidth = tr.hitUid ? 4.5 : 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(tr.startX, tr.startY);
      ctx.lineTo(tr.endX, tr.endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Destello en la boca del arma
      drawStarShape(ctx, tr.startX, tr.startY, 5, 10, 4.5, '#FFCF48');

      // Impacto final de la bala
      ctx.fillStyle = tr.hitUid ? '#FF2A55' : '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tr.endX, tr.endY, tr.hitUid ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Anillo del foco de Moxter
    ctx.strokeStyle = spotlightTarget.wasHit ? '#FF2A55' : '#C5F846';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(spotlightTarget.x, spotlightTarget.y, 102, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Cartel de veredicto en la parte superior
    ctx.fillStyle = '#1E1B24';
    ctx.strokeStyle = spotlightTarget.wasHit ? '#FF2A55' : '#C5F846';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ARENA_WIDTH / 2 - 235, 14, 470, 40, 14);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 16px "Fredoka", sans-serif';
    ctx.fillStyle = spotlightTarget.wasHit ? '#FF4D6D' : '#C5F846';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      spotlightTarget.wasHit
        ? `🔦 ¡${spotlightTarget.name} RECIBIÓ UN BALAZO! 🍓💥`
        : `🔦 ${spotlightTarget.name} SOBREVIVIÓ EN LA OSCURIDAD 😌`,
      ARENA_WIDTH / 2,
      34
    );
    ctx.restore();
  }
}
