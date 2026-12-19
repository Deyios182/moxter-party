import type { ArenaObstacle, MinigameId, RoomData } from '../types/game';
import { drawCartoonArena, type FloorJamSplat } from './cartoonRenderer';
import {
  drawBlenderArena, drawFallingFloorArena, drawLightsOutArena, drawPaintJamArena,
  drawRedLightArena, drawSmashArena, drawZeroSafetyArena, getLightsOutBounds,
} from './minigameArenas';

interface ArenaFrame {
  ctx: CanvasRenderingContext2D;
  room: RoomData;
  time: number;
  now: number;
  radius: number;
  angle: number;
  obstacles: ArenaObstacle[];
  splats: FloorJamSplat[];
  chaos: boolean;
  broken: Record<string, number>;
  paint: Record<string, string>;
}

interface Arena {
  draw: (frame: ArenaFrame) => void;
  hint: (room: RoomData) => string;
}

// Every new minigame must provide both its scene and its contextual instruction.
export const arenas: Record<MinigameId, Arena> = {
  hot_potato: {
    draw: f => drawCartoonArena(f.ctx, f.time, f.obstacles, f.splats, f.chaos),
    hint: () => '¡Pásale el gato a otro peluche!',
  },
  blender: {
    draw: f => drawBlenderArena(f.ctx, f.time, f.radius, f.angle),
    hint: () => 'Esquiva los caramelos y mantente dentro del círculo',
  },
  falling_floor: {
    draw: f => drawFallingFloorArena(f.ctx, f.now, f.broken),
    hint: () => 'Sigue corriendo. Las baldosas se hunden a tu paso',
  },
  red_light: {
    draw: f => drawRedLightArena(f.ctx, f.time, f.room.minigameState?.eyePhase ?? 'green'),
    hint: room => {
      const phase = room.minigameState?.eyePhase;
      return phase === 'red' ? '¡Quieto! Moxter te está mirando'
        : phase === 'warning' ? '¡Frena! El ojo se abre' : '¡Avanza hacia la meta!';
    },
  },
  paint_jam: {
    draw: f => drawPaintJamArena(f.ctx, f.paint, f.room.players),
    hint: () => 'Pisa las casillas rivales para robarles terreno',
  },
  zero_safety: {
    draw: f => drawZeroSafetyArena(f.ctx, f.time, f.room.minigameState),
    hint: () => 'Cruza las puertas y esquiva los martillos',
  },
  lights_out: {
    draw: f => drawLightsOutArena(f.ctx, getLightsOutBounds(f.room.minigameState?.lightsRoundNum ?? 1)),
    hint: room => {
      const ms = room.minigameState;
      if (ms?.lightsPhase === 'reveal') {
        const id = ms.lightsRevealOrder?.[ms.lightsRevealIndex ?? 0];
        return id && room.players[id] ? 'En el foco · ' + room.players[id].name : '¡Se encienden las luces!';
      }
      return ms?.lightsPhase === 'darkness' ? 'Un disparo a ciegas · clic o espacio' : 'Memoriza las posiciones';
    },
  },
  smash_brawl: {
    draw: f => drawSmashArena(f.ctx, f.time, f.room.minigameState?.smashDrops ?? []),
    hint: () => 'Apunta y golpea · clic o espacio',
  },
};
