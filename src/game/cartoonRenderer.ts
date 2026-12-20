import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  PLAYER_RADIUS,
  type AccessoryId,
  type ArenaObstacle,
  type EmoteId,
  type OutfitId,
  type PlushieSpecies,
} from '../types/game';

const INK = '#1E1B24';

export interface FloorJamSplat {
  x: number;
  y: number;
  color: string;
  blobs: { dx: number; dy: number; r: number }[];
  victimName: string;
}

export interface CartoonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  kind: 'jam' | 'cotton' | 'confetti' | 'star' | 'bandaid';
  life: number;
  maxLife: number;
}

export interface ComicCallout {
  x: number;
  y: number;
  text: string;
  bgColor: string;
  life: number;
  maxLife: number;
}

export interface DrawPlushieOptions {
  x: number;
  y: number;
  radius?: number;
  color: string;
  species?: PlushieSpecies;
  outfit?: OutfitId;
  accessory?: AccessoryId;
  emote?: EmoteId;
  name?: string;
  isLocal?: boolean;
  isHost?: boolean;
  isBomb?: boolean;
  alive?: boolean;
  facingX?: number;
  facingY?: number;
  speed?: number;
  timeSec: number;
  fuseRemainingSec?: number;
  cooldownActive?: boolean;
  turboAura?: boolean;
  podiumPose?: boolean;
}

export function createFloorJamSplat(
  x: number,
  y: number,
  victimName: string,
  plushColor: string
): FloorJamSplat {
  const blobs: { dx: number; dy: number; r: number }[] = [
    { dx: 0, dy: 0, r: 28 },
  ];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 18 + Math.random() * 24;
    blobs.push({
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist * 0.78,
      r: 7 + Math.random() * 11,
    });
  }
  return {
    x,
    y,
    color: Math.random() > 0.25 ? '#E62E5C' : plushColor,
    blobs,
    victimName,
  };
}

export function spawnPortalMagicParticles(x: number, y: number): CartoonParticle[] {
  const out: CartoonParticle[] = [];
  const colors = ['#A84CF5', '#C5F846', '#FFCF48', '#E0AAFF'];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + Math.random() * 0.3;
    const spd = 80 + Math.random() * 210;
    out.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      size: 9 + Math.random() * 7,
      rotation: ang,
      vRot: (Math.random() - 0.5) * 12,
      color: colors[i % colors.length],
      kind: i % 2 === 0 ? 'star' : 'confetti',
      life: 0.9,
      maxLife: 0.9,
    });
  }
  return out;
}

export function spawnComicExplosionParticles(
  x: number,
  y: number,
  plushColor: string
): CartoonParticle[] {
  const out: CartoonParticle[] = [];
  const confettiColors = [
    '#FF6B8B',
    '#FFD166',
    '#C5F846',
    '#A84CF5',
    '#5BC0EB',
    plushColor,
  ];

  for (let i = 0; i < 22; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 90 + Math.random() * 310;
    out.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: 7 + Math.random() * 10,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 8,
      color: i % 3 === 0 ? '#D90429' : '#FF4D6D',
      kind: 'jam',
      life: 1.15,
      maxLife: 1.15,
    });
  }

  for (let i = 0; i < 16; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 60 + Math.random() * 240;
    out.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 50,
      size: 9 + Math.random() * 9,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      color: '#FFFFFF',
      kind: 'cotton',
      life: 1.25,
      maxLife: 1.25,
    });
  }

  for (let i = 0; i < 24; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 120 + Math.random() * 340;
    out.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 60,
      size: 7 + Math.random() * 6,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 14,
      color: confettiColors[i % confettiColors.length],
      kind: 'confetti',
      life: 1.3,
      maxLife: 1.3,
    });
  }

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const spd = 170 + Math.random() * 140;
    out.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 30,
      size: 13,
      rotation: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 9,
      color: i % 2 === 0 ? '#FFD166' : '#F4A261',
      kind: i % 2 === 0 ? 'star' : 'bandaid',
      life: 1.2,
      maxLife: 1.2,
    });
  }

  return out;
}

export function drawCartoonArena(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  obstacles: ArenaObstacle[],
  jamSplats: FloorJamSplat[],
  chaosActive = false
): void {
  // Marco exterior de madera teatral rosada/ciruela estilo escenario de Moxter
  ctx.fillStyle = '#5E2750';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  const pad = 22;
  const innerW = ARENA_WIDTH - pad * 2;
  const innerH = ARENA_HEIGHT - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, innerW, innerH, 32);
  ctx.clip();

  // Tablones de madera cálida de escenario de feria
  const plankH = 48;
  for (let gy = pad; gy < ARENA_HEIGHT - pad; gy += plankH) {
    const idx = Math.floor((gy - pad) / plankH);
    ctx.fillStyle = idx % 2 === 0 ? '#F7D6C4' : '#F1C6B3';
    ctx.fillRect(pad, gy, innerW, plankH);

    ctx.strokeStyle = 'rgba(110, 48, 75, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, gy);
    ctx.lineTo(ARENA_WIDTH - pad, gy);
    ctx.stroke();
  }

  // Sello dimensional de Moxter en el piso
  ctx.save();
  ctx.translate(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
  ctx.rotate(timeSec * (chaosActive ? 0.8 : 0.2));
  ctx.strokeStyle = chaosActive
    ? 'rgba(168, 76, 245, 0.55)'
    : 'rgba(168, 76, 245, 0.26)';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = chaosActive
    ? 'rgba(197, 248, 70, 0.75)'
    : 'rgba(255, 207, 72, 0.45)';
  ctx.lineWidth = 4;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const splat of jamSplats) {
    ctx.save();
    ctx.fillStyle = splat.color;
    ctx.globalAlpha = 0.78;
    for (const b of splat.blobs) {
      ctx.beginPath();
      ctx.ellipse(
        splat.x + b.dx,
        splat.y + b.dy,
        b.r,
        b.r * 0.8,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(splat.x - 9, splat.y - 7, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.88;
    drawMiniBandaid(ctx, splat.x + 8, splat.y + 5, 0.45);
    ctx.restore();
  }

  ctx.restore();

  ctx.save();
  ctx.lineWidth = 8;
  ctx.strokeStyle = chaosActive ? '#C5F846' : INK;
  ctx.beginPath();
  ctx.roundRect(pad, pad, innerW, innerH, 32);
  ctx.stroke();
  if (chaosActive) {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();

  for (const obs of obstacles) {
    drawObstacle(ctx, obs, timeSec);
  }
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ArenaObstacle,
  timeSec: number
): void {
  const pulse = 1 + Math.sin(timeSec * 4 + obs.x) * 0.03;
  const r = obs.radius * pulse;

  ctx.save();
  ctx.translate(obs.x, obs.y);

  ctx.fillStyle = 'rgba(30, 27, 36, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 8, r * 1.02, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (obs.kind === 'portal') {
    ctx.save();
    ctx.rotate(timeSec * 4.5);
    ctx.fillStyle = '#8B2CF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#C5F846';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0.3, Math.PI * 1.55);
    ctx.stroke();

    ctx.strokeStyle = '#E0AAFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, Math.PI, Math.PI * 2.3);
    ctx.stroke();
    ctx.restore();
  } else if (obs.kind === 'donut') {
    // Trampilla / tambor de circo central estilo escenario de Moxter
    ctx.fillStyle = '#C98A5B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#A84CF5';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.stroke();

    drawStarShape(ctx, 0, 0, 5, r * 0.48, r * 0.22, '#FFCF48');
  } else {
    ctx.fillStyle = '#8CE0C5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFCF48';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.stroke();

    drawStarShape(ctx, 0, 0, 5, r * 0.34, r * 0.16, '#FF6B9D');
  }

  ctx.restore();
}

/**
 * Renderiza el personaje antropomórfico cartoon completo (cuerpo, botas impares, cola,
 * ropa punk/pirata/soldador, gorras/gafas, especie Mapache/Conejo/Ajolote/Rana/Oso/Michi y gestos).
 */
export function drawPlushieCharacter(
  ctx: CanvasRenderingContext2D,
  opts: DrawPlushieOptions
): void {
  const {
    x,
    y,
    radius = PLAYER_RADIUS,
    color,
    species = 'raccoon',
    outfit = 'punk_vest',
    accessory = 'punk_cap',
    emote = 'rock',
    name,
    isLocal = false,
    isHost = false,
    isBomb = false,
    alive = true,
    facingX = 0,
    facingY = 1,
    speed = 0,
    timeSec,
    fuseRemainingSec,
    cooldownActive = false,
    turboAura = false,
    podiumPose = false,
  } = opts;

  // Escala uniforme basada en PLAYER_RADIUS (26 = 1.0x en arena, ~54 = ~2.08x en podios)
  const s = radius / 26;

  ctx.save();
  ctx.translate(x, y);

  if (!alive) {
    const floatY = Math.sin(timeSec * 3 + x * 0.05) * 5;
    ctx.translate(0, floatY);
    ctx.save();
    ctx.scale(s, s);
    ctx.globalAlpha = 0.5;

    drawSpeciesEars(ctx, species, 17, color, timeSec, false);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -6, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    [-6.5, 6.5].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, -9);
      ctx.lineTo(ex + 3.5, -2);
      ctx.moveTo(ex + 3.5, -9);
      ctx.lineTo(ex - 3.5, -2);
      ctx.stroke();
    });

    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -28, 12, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (name) {
      drawNameplate(ctx, `${name} 💀`, radius, false, false);
    }
    ctx.restore();
    return;
  }

  if (turboAura) {
    ctx.save();
    ctx.strokeStyle = '#C5F846';
    ctx.lineWidth = 3.5 * s;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, -2 * s, radius * 1.32 + Math.sin(timeSec * 20) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sombra en el suelo (bajo los tenis)
  if (!podiumPose) {
    ctx.fillStyle = 'rgba(30, 27, 36, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 24 * s, 21 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isLocal && !podiumPose) {
    const ringPulse = 1 + Math.sin(timeSec * 6) * 0.05;
    ctx.save();
    ctx.strokeStyle = isBomb ? '#FF2A55' : '#C5F846';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(
      0,
      23 * s,
      27 * s * ringPulse,
      11 * s * ringPulse,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  if (cooldownActive && isBomb && !podiumPose) {
    ctx.save();
    ctx.strokeStyle = '#FF2A55';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -2 * s, radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Entrar al espacio local del personaje antropomórfico (pies en y=+24, cabeza en y=-12)
  ctx.save();
  ctx.scale(s, s);

  const moving = podiumPose ? 0.18 : Math.min(1, speed / 210);
  const walkCycle = timeSec * (isBomb ? 18 : podiumPose ? 4.5 : 13);
  const bobY = podiumPose
    ? Math.sin(timeSec * 3.5) * -1.8
    : moving * Math.abs(Math.sin(walkCycle)) * -3.5;
  const panicJitterX = isBomb ? Math.sin(timeSec * 48) * 1.4 : 0;

  ctx.translate(panicJitterX, bobY);

  // 1. Cola detrás del cuerpo (Mapache rayada, Ajolote aleta, Conejo pompón, Michi larga)
  drawSpeciesTail(ctx, species, color, timeSec);

  // 2. Piernas, shorts rotos y zapatillas impares (roja con curita + bota oliva estilo concept art)
  const legSwing = podiumPose ? 0 : moving * Math.sin(walkCycle) * 5.5;
  drawCartoonLegsAndBoots(ctx, color, legSwing);

  // 3. Torso + Ropa equipada (Chaleco Punk, Delantal Soldador, Casaca Pirata, Suéter Rayado...)
  drawTorsoAndOutfit(ctx, color, outfit);

  // Collar estrella si lleva `star_chain` o `punk_vest`
  if (accessory === 'star_chain' || outfit === 'punk_vest') {
    ctx.strokeStyle = '#FFCF48';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 6, 0.2, Math.PI - 0.2);
    ctx.stroke();
    drawStarShape(ctx, 0, 10, 5, 4.5, 2.1, '#FFCF48');
  }

  // 4. Brazos expresivos (según pánico de bomba, gesto en podio o braceo al correr)
  drawExpressiveArms(ctx, color, isBomb, podiumPose, emote, timeSec, walkCycle, moving);

  // 5. Cabeza expresiva según especie y gesto
  ctx.save();
  ctx.translate(0, -13);

  const headR = 16.5;
  drawSpeciesEars(ctx, species, headR, color, timeSec, isBomb);

  // Base de cabeza
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  if (species === 'raccoon' || species === 'cat' || species === 'fox' || species === 'skunk') {
    // Mejillas peludas puntiagudas estilo mapache punk
    ctx.moveTo(0, -headR);
    ctx.quadraticCurveTo(headR * 1.05, -headR * 0.7, headR * 1.22, 2);
    ctx.quadraticCurveTo(headR * 0.7, headR * 0.95, 0, headR * 0.92);
    ctx.quadraticCurveTo(-headR * 0.7, headR * 0.95, -headR * 1.22, 2);
    ctx.quadraticCurveTo(-headR * 1.05, -headR * 0.7, 0, -headR);
  } else {
    ctx.ellipse(0, 0, headR * 1.04, headR * 0.95, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Antifaz oscuro característico del Mapache
  if (species === 'raccoon') {
    ctx.fillStyle = '#FFF7EC';
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2F2C3B';
    ctx.beginPath();
    ctx.ellipse(-6.8, -1.5, 6.8, 5.2, -0.15, 0, Math.PI * 2);
    ctx.ellipse(6.8, -1.5, 6.8, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  if (species === 'dog' || species === 'skunk' || species === 'fox') {
    ctx.fillStyle = '#FFF2D9';
    ctx.beginPath();
    ctx.ellipse(0, 6, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (species !== 'fox') {
      ctx.beginPath();
      ctx.moveTo(-8, -13);
      ctx.quadraticCurveTo(0, -16, 8, -13);
      ctx.quadraticCurveTo(2, -9, 2, 4);
      ctx.lineTo(-2, 4);
      ctx.fill();
    }
  }

  // Dirección de mirada
  const fLen = Math.hypot(facingX, facingY) || 1;
  const lookX = podiumPose ? 0.5 : (facingX / fLen) * 2.0;
  const lookY = podiumPose ? 0.1 : (facingY / fLen) * 1.5;

  // Ojos y expresión facial (Pánico vs Emote)
  drawFacialExpression(ctx, species, emote, isBomb, lookX, lookY, timeSec);

  if (!isBomb) drawSignature(ctx, species, timeSec);

  // 6. Accesorio / Sombrero equipado sobre la cabeza
  drawHeadAccessory(ctx, accessory, headR);

  ctx.restore(); // fin cabeza

  ctx.restore(); // fin escala s

  // Corona si es Host (en arena cuando no lleva la bomba)
  if (isHost && !isBomb && !podiumPose) {
    drawCrown(ctx, 0, -39 * s);
  }

  // Dinamita encima si es el portador
  if (isBomb) {
    drawKamikazeCat(ctx, 0, -34 * s, timeSec, 'attached', fuseRemainingSec);
  }

  if (name && !podiumPose) {
    drawNameplate(ctx, name, 24 * s, isLocal, isBomb);
  }

  ctx.restore();
}

function drawSpeciesTail(
  ctx: CanvasRenderingContext2D,
  species: PlushieSpecies,
  color: string,
  timeSec: number
): void {
  const wag = Math.sin(timeSec * 5) * 0.14;
  ctx.save();
  ctx.translate(-10, 11);
  ctx.rotate(wag);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  if (species === 'mouse') {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.bezierCurveTo(-25, 12, -8, -25, -25, -15);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#FF94A4';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (species === 'beaver') {
    ctx.rotate(0.7);
    ctx.fillStyle = '#96545C';
    ctx.beginPath();
    ctx.ellipse(-12, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.clip();
    ctx.lineWidth = 1;
    for (let x = -36; x < 12; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x - 9, -9);
      ctx.lineTo(x + 9, 9);
      ctx.moveTo(x + 9, -9);
      ctx.lineTo(x - 9, 9);
      ctx.stroke();
    }
  } else if (species === 'fox' || species === 'skunk' || species === 'dog') {
    if (species === 'skunk') ctx.scale(1.08, 1.32);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(2, 4);
    ctx.bezierCurveTo(-22, 10, -33, -4, -20, -26);
    ctx.bezierCurveTo(-14, -12, -2, -19, 2, 4);
    ctx.fill();
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = '#FFF1D4';
    ctx.beginPath();
    ctx.moveTo(-29, -31);
    ctx.lineTo(-8, -20);
    ctx.lineTo(-16, -12);
    ctx.lineTo(-18, -16);
    if (species === 'skunk') ctx.quadraticCurveTo(-26, 2, 1, 1);
    ctx.lineTo(-30, -8);
    ctx.fill();
  } else if (species === 'raccoon') {
    // Cola grande esponjosa con anillos oscuros estilo mapache del concept art
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-11, 0, 13, 7.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2F2C3B';
    [-7, -15].forEach((tx) => {
      ctx.beginPath();
      ctx.ellipse(tx, -tx * 0.12, 2.8, 6.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (species === 'axolotl') {
    ctx.fillStyle = '#FF85A1';
    ctx.beginPath();
    ctx.ellipse(-10, 1, 12, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (species === 'bunny' || species === 'bear') {
    ctx.fillStyle = '#FFF7EC';
    ctx.beginPath();
    ctx.arc(-4, 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (species === 'cat') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(-14, -4, -15, -13);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCartoonLegsAndBoots(
  ctx: CanvasRenderingContext2D,
  furColor: string,
  legSwing: number
): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  // Shorts desgastados marrones
  ctx.fillStyle = '#6E503E';
  ctx.beginPath();
  ctx.roundRect(-11, 10, 22, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Pierna izquierda + calceta rayada + zapatilla roja con curita
  ctx.save();
  ctx.translate(-6.5, 17 + legSwing * 0.45);
  ctx.fillStyle = furColor;
  ctx.fillRect(-3, -1, 6, 5);
  ctx.fillStyle = '#FFF7EC';
  ctx.fillRect(-3.2, 2, 6.4, 4);
  ctx.strokeStyle = '#D90429';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3, 4);
  ctx.lineTo(3, 4);
  ctx.stroke();

  // Zapatilla roja izquierda
  ctx.fillStyle = '#D64045';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-6.5, 5, 11.5, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFF7EC';
  ctx.fillRect(-6.2, 9.5, 11, 2);
  ctx.restore();

  // Pierna derecha + bota oliva impar (sello visual de Moxter Party)
  ctx.save();
  ctx.translate(6.5, 17 - legSwing * 0.45);
  ctx.fillStyle = furColor;
  ctx.fillRect(-3, -1, 6, 5);
  ctx.fillStyle = '#8C734B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-5, 4.5, 11.5, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E6D5B8';
  ctx.fillRect(-4.8, 9.5, 11, 2);
  ctx.restore();
}

function drawTorsoAndOutfit(
  ctx: CanvasRenderingContext2D,
  furColor: string,
  outfit: OutfitId
): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  // Cuerpo base
  ctx.fillStyle = furColor;
  ctx.beginPath();
  ctx.roundRect(-11.5, -2, 23, 15, 6);
  ctx.fill();
  ctx.stroke();

  if (outfit === 'punk_vest') {
    // Camiseta interior crema + chaleco punk rosa con tachuelas y parche smiley
    ctx.fillStyle = '#FFF3DC';
    ctx.fillRect(-5, -1, 10, 13);

    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.roundRect(-12.5, -2, 8.5, 15, 2.5);
    ctx.roundRect(4, -2, 8.5, 15, 2.5);
    ctx.fill();
    ctx.stroke();

    // Tachuelas en hombros
    ctx.fillStyle = '#E9ECEF';
    [-11, -8, 8, 11].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx - 2, -2);
      ctx.lineTo(sx, -6);
      ctx.lineTo(sx + 2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Pin amarillo smiley
    ctx.fillStyle = '#FFCF48';
    ctx.beginPath();
    ctx.arc(-8, 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'welder_apron') {
    // Delantal amarillo chatarra con parche morado (estilo conejo soldador)
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.roundRect(-10.5, -1, 21, 14.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C76BFF';
    ctx.fillRect(-5, 4, 6, 5);
    ctx.strokeRect(-5, 4, 6, 5);
  } else if (outfit === 'pirate_coat') {
    // Casaca pirata burdeos con cinturón dorado
    ctx.fillStyle = '#8D3B4C';
    ctx.beginPath();
    ctx.roundRect(-12, -2, 8, 15, 2);
    ctx.roundRect(4, -2, 8, 15, 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6E3B2B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-10, -1);
    ctx.lineTo(9, 12);
    ctx.stroke();
    ctx.fillStyle = '#FFCF48';
    ctx.fillRect(-2.5, 4, 5, 4);
  } else if (outfit === 'striped_sweater') {
    // Suéter a rayas rojas y crema + morral cruzado (estilo mapache del lobby)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-12, -2, 24, 15, 5);
    ctx.clip();
    for (let sy = -2; sy < 14; sy += 4) {
      ctx.fillStyle = (sy + 2) % 8 === 0 ? '#C84B31' : '#F6E4C4';
      ctx.fillRect(-13, sy, 26, 4);
    }
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-12, -2, 24, 15, 5);
    ctx.stroke();
  } else if (outfit === 'patched_sweater') {
    ctx.fillStyle = '#9DB496';
    ctx.beginPath();
    ctx.roundRect(-12, -2, 24, 15, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C76BFF';
    ctx.fillRect(1, 3, 6.5, 6);
    ctx.strokeRect(1, 3, 6.5, 6);
  } else {
    // Pelaje natural con pancita clara
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 6.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExpressiveArms(
  ctx: CanvasRenderingContext2D,
  furColor: string,
  isBomb: boolean,
  podiumPose: boolean,
  emote: EmoteId,
  timeSec: number,
  walkCycle: number,
  moving: number
): void {
  ctx.fillStyle = furColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  if (isBomb) {
    const wave = Math.sin(timeSec * 24) * 0.35;
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(dir * 13, 1);
      ctx.rotate(dir * (-1.1 + wave));
      ctx.beginPath();
      ctx.ellipse(0, -5, 4, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    return;
  }

  // Brazo izquierdo
  ctx.save();
  ctx.translate(-13, 2);
  ctx.rotate(
    podiumPose && emote === 'cheer'
      ? -2.3
      : 0.35 + (podiumPose ? 0 : moving * Math.sin(walkCycle) * 0.5)
  );
  ctx.beginPath();
  ctx.ellipse(0, 4, 3.8, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Brazo derecho (en podio hace gesto rock 🤘 o saludo)
  ctx.save();
  ctx.translate(13, 2);
  if (podiumPose && (emote === 'rock' || emote === 'cheer')) {
    ctx.rotate(-2.15 + Math.sin(timeSec * 5) * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 5, 3.8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Guantelete / mano rockera 🤘
    ctx.fillStyle = '#3B3548';
    ctx.beginPath();
    ctx.arc(0, 11, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.rotate(-0.35 - (podiumPose ? 0 : moving * Math.sin(walkCycle) * 0.5));
    ctx.beginPath();
    ctx.ellipse(0, 4, 3.8, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFacialExpression(
  ctx: CanvasRenderingContext2D,
  species: PlushieSpecies,
  emote: EmoteId,
  isBomb: boolean,
  lookX: number,
  lookY: number,
  timeSec: number
): void {
  const eyeY = species === 'frog' ? -4.5 : -2;

  [-6.2, 6.2].forEach((ex, idx) => {
    ctx.fillStyle = emote === 'smug' && !isBomb ? '#FFE66D' : '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(
      ex + lookX * 0.3,
      eyeY,
      4.9,
      isBomb ? 5.8 : 5.3,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    // Pupila
    const pupilR = isBomb ? 2.0 : emote === 'crazy' && idx === 1 ? 1.8 : 2.7;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(
      ex + lookX * 0.7 + (isBomb ? Math.sin(timeSec * 45) * 0.8 : 0),
      eyeY + lookY * 0.5,
      pupilR,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Brillo ocular
    if (!isBomb) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 1.1 + lookX * 0.5, eyeY - 1.6, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Párpado sarcástico si emote === 'smug'
    if (emote === 'smug' && !isBomb) {
      ctx.fillStyle = species === 'raccoon' ? '#3E3A4D' : '#C39BE8';
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.3, eyeY, 4.9, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });

  // Hocico / Boca
  if (isBomb) {
    ctx.fillStyle = '#7A001E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 5, 4.2 + Math.sin(timeSec * 25) * 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Nariz oscura para mapache/oso/conejo/gato
  if (species !== 'frog' && species !== 'axolotl') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(lookX * 0.4, 2.2, 2.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sonrisa abierta con colmillito punk o dientes de conejo
  ctx.fillStyle = '#7A1C35';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(lookX * 0.3, 4.6, 5.2, 0.05, Math.PI - 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lengua rosada
  ctx.fillStyle = '#FF7096';
  ctx.beginPath();
  ctx.arc(lookX * 0.3, 8.2, 3, Math.PI, 0);
  ctx.fill();

  if (species === 'bunny') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.fillRect(-2.4 + lookX * 0.3, 4.8, 2.3, 3.2);
    ctx.strokeRect(-2.4 + lookX * 0.3, 4.8, 2.3, 3.2);
    ctx.fillRect(0.1 + lookX * 0.3, 4.8, 2.3, 3.2);
    ctx.strokeRect(0.1 + lookX * 0.3, 4.8, 2.3, 3.2);
  } else if (species === 'raccoon' || species === 'cat' || species === 'fox' || species === 'skunk') {
    // Colmillito blanco travieso
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-3.5, 5);
    ctx.lineTo(-2, 8);
    ctx.lineTo(-0.8, 5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHeadAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: AccessoryId,
  headR: number
): void {
  if (accessory === 'none' || accessory === 'star_chain') return;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  if (accessory === 'punk_cap') {
    // Gorra púrpura/rosa con visera y estrella dorada (Image 1)
    ctx.translate(0, -headR + 3);
    ctx.fillStyle = '#9D5CE6';
    ctx.beginPath();
    ctx.arc(0, 2, 13, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Visera inclinada
    ctx.fillStyle = '#C95B8B';
    ctx.beginPath();
    ctx.ellipse(7, 2, 10, 3.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawStarShape(ctx, -3, -3.5, 5, 4.6, 2.1, '#FFCF48');
  } else if (accessory === 'goggles') {
    // Gafas steampunk de latón sobre la frente
    ctx.translate(0, -headR + 6);
    ctx.strokeStyle = '#6E4726';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();

    [-5.5, 5.5].forEach((gx) => {
      ctx.fillStyle = '#E09F3E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(gx, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#70D6FF';
      ctx.beginPath();
      ctx.arc(gx, 0, 3.1, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (accessory === 'pirate_hat') {
    // Sombrero pirata negro con pluma roja y calavera (Image 2 Rana)
    ctx.translate(0, -headR + 2);
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.ellipse(-11, -7, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#24202E';
    ctx.beginPath();
    ctx.moveTo(-17, 3);
    ctx.quadraticCurveTo(-12, -12, 0, -9);
    ctx.quadraticCurveTo(12, -12, 17, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF7EC';
    ctx.beginPath();
    ctx.arc(1, -3, 2.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (accessory === 'beanie') {
    // Gorro tejido a rayas con pompón crema (Image 2 Mapache)
    ctx.translate(0, -headR + 3);
    ctx.fillStyle = '#D97B29';
    ctx.beginPath();
    ctx.arc(0, 3, 13.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8C4A27';
    ctx.beginPath();
    ctx.roundRect(-14, 0, 28, 5, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF3DC';
    ctx.beginPath();
    ctx.arc(0, -11.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'party_hat') {
    // Cono de fiesta con lunares y pompón rosa (Image 1 inventario)
    ctx.translate(0, -headR + 2);
    ctx.fillStyle = '#A84CF5';
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.lineTo(0, -16);
    ctx.lineTo(9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFCF48';
    ctx.beginPath();
    ctx.arc(-2, -4, 2, 0, Math.PI * 2);
    ctx.arc(3, -8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FF6B9D';
    ctx.beginPath();
    ctx.arc(0, -17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpeciesEars(
  ctx: CanvasRenderingContext2D,
  species: PlushieSpecies,
  radius: number,
  color: string,
  timeSec: number,
  isPanicking: boolean
): void {
  const wiggle = Math.sin(timeSec * (isPanicking ? 22 : 4.5)) * 0.08;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;

  if (species === 'raccoon' || species === 'cat' || species === 'fox' || species === 'skunk') {
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.fillStyle = species === 'raccoon' ? '#3B3748' : color;
      ctx.beginPath();
      ctx.moveTo(dir * 5, -radius * 0.8);
      ctx.lineTo(dir * 16, -radius * 1.38);
      ctx.lineTo(dir * 17, -radius * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = species === 'raccoon' ? '#FFF3DC' : '#FFB3C6';
      ctx.beginPath();
      ctx.moveTo(dir * 8, -radius * 0.78);
      ctx.lineTo(dir * 14.5, -radius * 1.15);
      ctx.lineTo(dir * 15, -radius * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  } else if (species === 'bunny') {
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(dir * 7, -radius * 0.82);
      ctx.rotate(dir * (dir === -1 ? -0.35 : 0.22) + wiggle * dir);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, -11, 5.2, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF99C8';
      ctx.beginPath();
      ctx.ellipse(0, -10, 2.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (species === 'dog' || species === 'mouse' || species === 'beaver') {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 15, -12);
      ctx.rotate(dir * (-0.45 + wiggle));
      const floppy = species === 'dog';
      const ear = species === 'mouse' ? 10 : 6;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, floppy ? 7 : 0, ear, floppy ? 14 : ear, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!floppy) {
        ctx.fillStyle = '#FF9BA9';
        ctx.beginPath();
        ctx.arc(0, 0, ear * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (species === 'bear') {
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(dir * 13, -radius * 0.74);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (species === 'frog') {
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(dir * 8, -radius * 0.82);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (species === 'axolotl') {
    [-1, 1].forEach((dir) => {
      [-0.42, 0, 0.42].forEach((angOffset) => {
        ctx.save();
        ctx.translate(dir * (radius * 0.92), -2 + angOffset * 12);
        ctx.rotate(dir * (0.25 + angOffset + wiggle));
        ctx.fillStyle = '#FF5D8F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(dir * 5.5, 0, 7.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    });
  }
}

export function drawKamikazeCat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  mode: 'chasing' | 'attached' | 'thrown',
  fuseRemainingSec?: number
): void {
  const urgent = fuseRemainingSec !== undefined && fuseRemainingSec <= 3.5;
  const pulse =
    1 + Math.sin(timeSec * (urgent ? 26 : 13)) * (urgent ? 0.14 : 0.06);
  const hop =
    mode === 'chasing'
      ? Math.abs(Math.sin(timeSec * 15)) * -7
      : mode === 'thrown'
      ? Math.sin(timeSec * 25) * 4
      : Math.sin(timeSec * 18) * 1.5;

  ctx.save();
  ctx.translate(x, y + hop);
  ctx.scale(pulse, pulse);

  if (mode === 'thrown') {
    ctx.rotate(timeSec * 12);
  }

  // Sombra si corre en el suelo
  if (mode === 'chasing') {
    ctx.fillStyle = 'rgba(30,27,36,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 16 - hop, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cartucho de dinamita amarrado al lomo del gato
  ctx.save();
  ctx.translate(0, -10);
  ctx.rotate(-0.15);
  ctx.fillStyle =
    urgent && Math.floor(timeSec * 14) % 2 === 0 ? '#FFE66D' : '#FF2A55';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-14, -6, 28, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Mecha chispeante
  ctx.strokeStyle = '#5C4033';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14, -1);
  ctx.quadraticCurveTo(21, -8, 24, -2);
  ctx.stroke();
  const sparkSize = 5.5 + Math.sin(timeSec * 40) * 2;
  drawStarShape(ctx, 24, -2, 6, sparkSize, sparkSize * 0.42, '#C5F846');
  ctx.restore();

  // Orejitas de gato
  ctx.fillStyle = '#FF9F68';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 5, -9);
    ctx.lineTo(dir * 14, -21);
    ctx.lineTo(dir * 15, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Cabeza/Cuerpo redondo de gato naranja loco
  ctx.fillStyle = '#FF9F68';
  ctx.beginPath();
  ctx.arc(0, 1, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Banda roja Kamikaze en la frente
  ctx.fillStyle = '#FF2A55';
  ctx.beginPath();
  ctx.roundRect(-14, -8, 28, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Ojos desorbitados locos
  [-5.2, 5.2].forEach((ex) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(ex, 0.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(
      ex + Math.sin(timeSec * 42) * 0.9,
      0.5,
      1.8,
      0,
      Math.PI * 2
    );
    ctx.fill();
  });

  // Boquita "¡MIAU!" con colmillos
  ctx.fillStyle = '#7A001E';
  ctx.beginPath();
  ctx.ellipse(0, 8, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bigotes
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 9, 4);
    ctx.lineTo(dir * 17, 2);
    ctx.moveTo(dir * 9, 7);
    ctx.lineTo(dir * 17, 8);
    ctx.stroke();
  });

  // Contador numérico sobre el gato
  if (fuseRemainingSec !== undefined) {
    const label = Math.max(0, fuseRemainingSec).toFixed(1) + 's';
    ctx.font = '800 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(label, 0, -24);
    ctx.fillStyle = urgent ? '#FF4D6D' : '#FFFDF7';
    ctx.fillText(label, 0, -24);
  }

  ctx.restore();
}

function drawCrown(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 5);
  ctx.lineTo(-11, -5);
  ctx.lineTo(-4, 0);
  ctx.lineTo(0, -8);
  ctx.lineTo(4, 0);
  ctx.lineTo(11, -5);
  ctx.lineTo(10, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniBandaid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#FFD6A5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-6.5, -2.8, 13, 5.6, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFE5D9';
  ctx.fillRect(-2.2, -2, 4.4, 4);
  ctx.restore();
}

function drawNameplate(
  ctx: CanvasRenderingContext2D,
  name: string,
  offsetBottom: number,
  isLocal: boolean,
  isBomb: boolean
): void {
  ctx.save();
  ctx.font = '700 12px "Fredoka", "Nunito", sans-serif';
  const metrics = ctx.measureText(name);
  const w = metrics.width + 14;
  const h = 20;
  const ny = offsetBottom + 14;

  ctx.fillStyle = isBomb
    ? '#FF2A55'
    : isLocal
    ? '#FFCF48'
    : 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-w / 2, ny - h / 2, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isBomb ? '#FFFFFF' : INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 0, ny + 0.5);
  ctx.restore();
}

export function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  fill: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function updateAndDrawEffects(
  ctx: CanvasRenderingContext2D,
  dt: number,
  particles: CartoonParticle[],
  callouts: ComicCallout[]
): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy = p.vy * 0.94 + 210 * dt;
    p.rotation += p.vRot * dt;

    const alpha = Math.min(1, (p.life / p.maxLife) * 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.kind === 'jam') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'cotton') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-3, 0, p.size * 0.45, 0, Math.PI * 2);
      ctx.arc(3, 0, p.size * 0.45, 0, Math.PI * 2);
      ctx.arc(0, -3, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    } else if (p.kind === 'star') {
      drawStarShape(ctx, 0, 0, 5, p.size * 0.75, p.size * 0.35, p.color);
    } else if (p.kind === 'bandaid') {
      drawMiniBandaid(ctx, 0, 0, 0);
    }

    ctx.restore();
  }

  for (let i = callouts.length - 1; i >= 0; i--) {
    const c = callouts[i];
    c.life -= dt;
    if (c.life <= 0) {
      callouts.splice(i, 1);
      continue;
    }
    c.y -= 28 * dt;
    const progress = 1 - c.life / c.maxLife;
    const popScale = progress < 0.15 ? 0.6 + (progress / 0.15) * 0.55 : 1.05;

    ctx.save();
    ctx.globalAlpha = Math.min(1, c.life * 2.2);
    ctx.translate(c.x, c.y);
    ctx.scale(popScale, popScale);
    ctx.font = '800 20px "Fredoka", sans-serif';
    const w = ctx.measureText(c.text).width + 24;
    ctx.fillStyle = c.bgColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -17, w, 34, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, 0, 1);
    ctx.restore();
  }
}

// Los rasgos son cosméticos: la silueta nunca modifica el radio de colisión.
function drawSignature(ctx: CanvasRenderingContext2D, species: PlushieSpecies, t: number) {
  ctx.save();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  const oval = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const d of [-1, 1]) {
    if (species === 'fox') {
      ctx.save();
      ctx.translate(d * 6, -2);
      const pulse = 1 + Math.sin(t * 5) * 0.07;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#FF438C';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-10, -3, -3, -7, 0, -3);
      ctx.bezierCurveTo(3, -7, 10, -3, 0, 4);
      ctx.fill();
      ctx.restore();
    }
    if (species === 'skunk' || species === 'fox') oval(d * 11, 5, 3, 1.6, '#FF8D96');
    if (species === 'bear' || species === 'bunny' || species === 'mouse' || species === 'raccoon') {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(d * 2, species === 'raccoon' && d === 1 ? -7 : -4);
      ctx.lineTo(d * 12, -9);
      ctx.stroke();
    }
    if (species === 'frog') {
      oval(d * 6, -7, 5, 2.8, '#ABC837');
      oval(d * 13, 2, 1.6, 2, '#769A28');
    }
  }
  if (species === 'dog') {
    oval(4, 10, 3, 4 + Math.sin(t * 8), '#FF7793');
    ctx.stroke();
  }
  if (species === 'beaver' || species === 'mouse') {
    ctx.fillStyle = '#FFFAE6';
    ctx.fillRect(-4, 5, 8, 6);
    ctx.strokeRect(-4, 5, 8, 6);
    ctx.fillStyle = INK;
    ctx.fillRect(-0.6, 5, 1.2, 6);
  }
  if (species === 'cat' || species === 'beaver') {
    oval(-14, 1 + Math.sin(t * 5) * 2, 2, 3, '#7CE4FF');
    ctx.stroke();
  }
  ctx.restore();
}
