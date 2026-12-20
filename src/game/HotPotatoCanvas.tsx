import { arenas } from './arenaRegistry';
import { aimPoint, bladeRotation, botPhase, elapsedSeconds, shuffled, uniqueLeader } from './frameMath';
import React, { useEffect, useRef, useState } from 'react';
import {
  ARENA_HEIGHT,
  ARENA_OBSTACLES,
  ARENA_WIDTH,
  BOMB_COOLDOWN_MS,
  EXTRA_PORTAL_OBSTACLES,
  NETWORK_SYNC_INTERVAL_MS,
  PLAYER_RADIUS,
  type ArenaObstacle,
  type RoomData,
} from '../types/game';
import {
  attachKamikazeCat,
  declareWinnerAuthoritative,
  detonateBombAuthoritative,
  eliminatePlayerAuthoritative,
  getServerNow,
  handleSmashRingOutAuthoritative,
  submitLightsOutShot,
  submitSmashAttack,
  syncBotPositionsBatch,
  syncLocalPlayerPosition,
  syncMinigameRuntimeState,
  throwKamikazeCat,
  transferBombAuthoritative,
  triggerMoxterChaosAuthoritative,
} from '../firebase/roomService';
import {
  createFloorJamSplat,
  drawKamikazeCat,
  drawPlushieCharacter,
  spawnComicExplosionParticles,
  spawnPortalMagicParticles,
  updateAndDrawEffects,
  type CartoonParticle,
  type ComicCallout,
  type FloorJamSplat,
} from './cartoonRenderer';
import {
  castLightsOutBullet,
  drawLightsOutOverlay,
  drawSmashHudBadges,
  FALL_COLS,
  FALL_PAD_X,
  FALL_PAD_Y,
  FALL_ROWS,
  FALL_TILE_H,
  FALL_TILE_W,
  getLightsOutBounds,
  LIGHTS_OBSTACLES,
  PAINT_COLS,
  PAINT_PAD_X,
  PAINT_PAD_Y,
  PAINT_ROWS,
  PAINT_TILE_H,
  PAINT_TILE_W,
  RED_LIGHT_FINISH_X,
  SMASH_ITEM_META,
  SMASH_STAGE_BOUNDS,
  ZERO_DOOR_XS,
  ZERO_FINISH_X,
  ZERO_HAMMERS,
  type BulletTrajectory,
} from './minigameArenas';
import { soundFx } from './soundEffects';
import { musicManager } from './musicManager';

interface HotPotatoCanvasProps {
  roomCode: string;
  room: RoomData;
  currentUid: string;
  showTouchControls: boolean;
}

interface InterpolatedPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  speed: number;
}

const EXPLOSION_QUIPS = [
  '¡PUM! ¡MERMELADA! 🍓',
  '¡CAOS DE MOXTER! 💥',
  '¡ALGODÓN VOLADOR! 🩹',
  '¡DESPELUCHADO! 🧨',
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const HotPotatoCanvas: React.FC<HotPotatoCanvasProps> = ({
  roomCode,
  room,
  currentUid,
  showTouchControls,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomRef = useRef<RoomData>(room);
  roomRef.current = room;

  const keysRef = useRef<Set<string>>(new Set());
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const joystickOriginRef = useRef<{ x: number; y: number } | null>(null);

  const renderPlayersRef = useRef<Map<string, InterpolatedPlayer>>(new Map());
  const localKnockbackRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const botKnockbackRef = useRef<Map<string, { vx: number; vy: number }>>(
    new Map()
  );

  const particlesRef = useRef<CartoonParticle[]>([]);
  const calloutsRef = useRef<ComicCallout[]>([]);
  const jamSplatsRef = useRef<FloorJamSplat[]>([]);
  const screenShakeRef = useRef<number>(0);

  const lastNetSyncRef = useRef<number>(0);
  const lastBotSyncRef = useRef<number>(0);
  const lastMinigameSyncRef = useRef<number>(0);
  const pendingTiles = useRef(false);
  const lastMoxterAutoCastRef = useRef<number>(Date.now());
  const lastSyncedPosRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });
  const transferInFlightRef = useRef<boolean>(false);
  const roundActionLockRef = useRef<boolean>(false);
  const catFlight = useRef(0);
  const catSpawn = useRef(0);
  const detonatedRoundAtRef = useRef<number>(0);
  const seenExplosionAtRef = useRef<number>(0);
  const seenTransferAtRef = useRef<number>(0);
  const seenChaosAtRef = useRef<number>(0);
  const lastTickSecondRef = useRef<number>(-1);
  const lastBumperSoundAtRef = useRef<number>(0);

  const brokenTilesRef = useRef<Record<string, number>>({});
  const paintTilesRef = useRef<Record<string, string>>({});
  const prevRedLightPosRef = useRef<Map<string, { x: number; y: number }>>(
    new Map()
  );
  const blindAimAngleRef = useRef<number>(Math.PI / 2);
  const localShotSentRef = useRef<number>(0);
  const botAimRef = useRef(new Map<string, number>());
  const botShotSentRef = useRef<Set<string>>(new Set());
  const seenRevealIdxRef = useRef<number>(-1);
  const catRenderRef = useRef<{ x: number; y: number; vx: number; vy: number }>({
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    vx: 0,
    vy: 0,
  });
  const lastCatSyncRef = useRef<number>(0);
  const lastMeowAtRef = useRef<number>(0);

  const lastSmashAttackAtRef = useRef<number>(0);
  const seenSmashHitAtRef = useRef<number>(0);
  const processedSmashAtkAtRef = useRef<number>(0);
  const lastSmashDropSpawnAtRef = useRef<number>(Date.now());
  const botSmashAttackAtRef = useRef<Map<string, number>>(new Map());
  const prevSmashStocksRef = useRef<Record<string, number>>({});
  const smashRespawnGraceRef = useRef<Map<string, number>>(new Map());
  const lastCountdownSecRef = useRef<number>(-1);

  useEffect(() => {
    if (room.status === 'playing' && !room.lastExplosion) {
      jamSplatsRef.current = [];
      catFlight.current = 0;
      catSpawn.current = 0;
      detonatedRoundAtRef.current = 0;
      pendingTiles.current = false;
      lastMinigameSyncRef.current = 0;
      lastMoxterAutoCastRef.current = Date.now();
      roundActionLockRef.current = false;
      brokenTilesRef.current = { ...(room.minigameState?.brokenTiles ?? {}) };
      paintTilesRef.current = { ...(room.minigameState?.paintTiles ?? {}) };
      prevRedLightPosRef.current.clear();
      localShotSentRef.current = 0;
      botShotSentRef.current.clear();
      seenRevealIdxRef.current = -1;
      lastSmashDropSpawnAtRef.current = Date.now();
      processedSmashAtkAtRef.current = 0;
      seenSmashHitAtRef.current = 0;
      lastCountdownSecRef.current = -1;

      // Encajar a TODOS los jugadores en sus nuevas coordenadas de spawn al iniciar ronda
      localKnockbackRef.current = { vx: 0, vy: 0 };
      botKnockbackRef.current.clear();
      smashRespawnGraceRef.current.clear();
      catRenderRef.current = {
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT / 2,
        vx: 0,
        vy: 0,
      };
      const stocksSnap: Record<string, number> = {};
      Object.entries(room.players ?? {}).forEach(([uid, p]) => {
        renderPlayersRef.current.set(uid, {
          x: p.x,
          y: p.y,
          vx: 0,
          vy: 0,
          facingX: p.facingX ?? 0,
          facingY: p.facingY ?? 1,
          speed: 0,
        });
        stocksSnap[uid] = room.minigameState?.smashStocks?.[uid] ?? 3;
      });
      prevSmashStocksRef.current = stocksSnap;
      const myP = room.players?.[currentUid];
      if (myP) {
        lastSyncedPosRef.current = { x: myP.x, y: myP.y };
      }
    }
  }, [room.status, room.countdownEndsAt, room.minigame]);

  // Reubicar inmediatamente al centro cuando un jugador pierde 1 vida en Smash
  useEffect(() => {
    if (room.minigame !== 'smash_brawl' || !room.minigameState?.smashStocks) {
      return;
    }
    const nextStocks = room.minigameState.smashStocks;
    Object.entries(nextStocks).forEach(([uid, st]) => {
      const prev = prevSmashStocksRef.current[uid] ?? 3;
      if (st < prev && st > 0) {
        const rp = renderPlayersRef.current.get(uid);
        if (rp) {
          rp.x = ARENA_WIDTH / 2;
          rp.y = ARENA_HEIGHT / 2;
          rp.speed = 0;
        }
        if (uid === currentUid) {
          localKnockbackRef.current = { vx: 0, vy: 0 };
          lastSyncedPosRef.current = {
            x: ARENA_WIDTH / 2,
            y: ARENA_HEIGHT / 2,
          };
        } else {
          botKnockbackRef.current.set(uid, { vx: 0, vy: 0 });
        }
        smashRespawnGraceRef.current.set(uid, getServerNow() + 1400);
      }
      prevSmashStocksRef.current[uid] = st;
    });
  }, [room.minigame, room.minigameState?.smashStocks, currentUid]);

  useEffect(() => {
    return () => {
      musicManager.setSpeed(1.0);
      musicManager.setDucking(1.0);
    };
  }, []);

  useEffect(() => {
    if (room.status !== 'playing' || room.minigame !== 'lights_out') {
      musicManager.setDucking(1.0);
      return;
    }

    const phase = room.minigameState?.lightsPhase ?? 'recon';
    if (phase === 'darkness') {
      localShotSentRef.current = 0;
      botShotSentRef.current.clear();
      seenRevealIdxRef.current = -1;
      soundFx.playLightsOut();
      musicManager.setDucking(0.08);

      const hbTimer = window.setInterval(() => {
        soundFx.playTensionHeartbeat();
      }, 2200);
      return () => {
        window.clearInterval(hbTimer);
      };
    }

    musicManager.setDucking(1.0);
  }, [
    room.status,
    room.minigame,
    room.minigameState?.lightsPhase,
    room.minigameState?.lightsRoundNum,
  ]);

  useEffect(() => {
    if (room.status !== 'playing' || room.minigame !== 'hot_potato') {
      musicManager.setSpeed(1.0);
      return;
    }

    const updateSpeed = () => {
      const r = roomRef.current;
      const aliveCount = Object.values(r.players ?? {}).filter(
        (p) => p.alive
      ).length;
      const totalCount = Object.keys(r.players ?? {}).length;
      const remSec =
        r.roundEndsAt > 0 ? (r.roundEndsAt - getServerNow()) / 1000 : 99;
      const urgent =
        (remSec > 0 && remSec <= 10) || (totalCount > 2 && aliveCount <= 2);
      musicManager.setSpeed(urgent ? 1.2 : 1.0);
    };

    updateSpeed();
    const timer = window.setInterval(updateSpeed, 400);
    return () => {
      window.clearInterval(timer);
      musicManager.setSpeed(1.0);
    };
  }, [room.status, room.minigame]);

  useEffect(() => {
    if (
      room.minigame !== 'lights_out' ||
      room.minigameState?.lightsPhase !== 'reveal'
    ) {
      return;
    }
    const idx = room.minigameState.lightsRevealIndex ?? 0;
    if (idx === seenRevealIdxRef.current) return;
    seenRevealIdxRef.current = idx;
    const order = room.minigameState.lightsRevealOrder ?? [];
    const targetUid = order[idx];
    if (!targetUid) return;
    const wasHit = Boolean(room.minigameState.lightsHits?.[targetUid]);
    soundFx.playSpotlightClunk();
    if (wasHit) {
      soundFx.playCartoonExplosion();
      screenShakeRef.current = 12;
    } else {
      soundFx.playMoxterSpell();
    }
  }, [
    room.minigame,
    room.minigameState?.lightsPhase,
    room.minigameState?.lightsRevealIndex,
    room.minigameState?.lightsRevealOrder,
    room.minigameState?.lightsHits,
  ]);

  useEffect(() => {
    const hit = room.minigameState?.smashKnockbackEvent;
    if (!hit || hit.at === seenSmashHitAtRef.current) return;
    seenSmashHitAtRef.current = hit.at;

    soundFx.playBoing();
    screenShakeRef.current = Math.max(screenShakeRef.current, 10);
    calloutsRef.current.push({
      x: hit.x,
      y: hit.y - 34,
      text: hit.label,
      bgColor: '#FFCF48',
      life: 0.9,
      maxLife: 0.9,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      particlesRef.current.push({
        x: hit.x,
        y: hit.y,
        vx: Math.cos(ang) * 180,
        vy: Math.sin(ang) * 180,
        size: 10,
        rotation: ang,
        vRot: 8,
        color: '#FF6B8B',
        kind: 'star',
        life: 0.45,
        maxLife: 0.45,
      });
    }

    if (hit.targetUid === currentUid) {
      localKnockbackRef.current = { vx: hit.vx, vy: hit.vy };
    } else if (room.players?.[hit.targetUid]?.isBot) {
      botKnockbackRef.current.set(hit.targetUid, { vx: hit.vx, vy: hit.vy });
    }
  }, [room.minigameState?.smashKnockbackEvent, currentUid, room.players]);

  useEffect(() => {
    if (room.hostId !== currentUid && room.minigameState) {
      if (room.minigameState.brokenTiles) {
        brokenTilesRef.current = room.minigameState.brokenTiles;
      }
      if (room.minigameState.paintTiles) {
        paintTilesRef.current = room.minigameState.paintTiles;
      }
    }
  }, [room.minigameState, room.hostId, currentUid]);

  useEffect(() => {
    const chaos = room.moxterChaos;
    if (!chaos || chaos.triggeredAt === seenChaosAtRef.current) return;
    seenChaosAtRef.current = chaos.triggeredAt;

    soundFx.playMoxterSpell();
    screenShakeRef.current = Math.max(screenShakeRef.current, 8);

    calloutsRef.current.push({
      x: ARENA_WIDTH / 2,
      y: 86,
      text: `✨ ${chaos.title}`,
      bgColor: '#C5F846',
      life: 1.8,
      maxLife: 1.8,
    });

    if (chaos.spell === 'portal_swap') {
      const myTarget = room.players?.[currentUid];
      const myRender = renderPlayersRef.current.get(currentUid);
      if (myTarget && myRender) {
        particlesRef.current.push(
          ...spawnPortalMagicParticles(myRender.x, myRender.y)
        );
        myRender.x = myTarget.x;
        myRender.y = myTarget.y;
      }
      Object.values(room.players ?? {}).forEach((p) => {
        if (p.alive) {
          particlesRef.current.push(...spawnPortalMagicParticles(p.x, p.y));
        }
      });
    } else if (chaos.spell === 'cheap_resurrection' && chaos.revivedUid) {
      const rp = room.players?.[chaos.revivedUid];
      if (rp) {
        const localR = renderPlayersRef.current.get(chaos.revivedUid);
        if (localR) {
          localR.x = rp.x;
          localR.y = rp.y;
        }
        particlesRef.current.push(...spawnPortalMagicParticles(rp.x, rp.y));
      }
    } else if (chaos.spell === 'portal_bumpers') {
      EXTRA_PORTAL_OBSTACLES.forEach((po) => {
        particlesRef.current.push(...spawnPortalMagicParticles(po.x, po.y));
      });
    } else {
      particlesRef.current.push(
        ...spawnPortalMagicParticles(ARENA_WIDTH / 2, ARENA_HEIGHT / 2)
      );
    }
  }, [room.moxterChaos, room.players, currentUid]);

  useEffect(() => {
    const tr = room.lastTransfer;
    if (!tr || tr.at === seenTransferAtRef.current) return;
    seenTransferAtRef.current = tr.at;

    soundFx.playKamikazeMeow();
    calloutsRef.current.push({
      x: tr.x,
      y: tr.y - 36,
      text: tr.fromUid === 'cat' ? '¡SE AFERRÓ! 🐱' : '¡MIAU! ¡TOMA! 🐱💣',
      bgColor: '#FFCF48',
      life: 0.9,
      maxLife: 0.9,
    });

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      particlesRef.current.push({
        x: tr.x,
        y: tr.y,
        vx: Math.cos(ang) * 150,
        vy: Math.sin(ang) * 150,
        size: 11,
        rotation: ang,
        vRot: 6,
        color: '#C5F846',
        kind: 'star',
        life: 0.45,
        maxLife: 0.45,
      });
    }

    if (tr.fromUid === currentUid || tr.toUid === currentUid) {
      const me = renderPlayersRef.current.get(currentUid);
      if (me) {
        const dx = me.x - tr.x || (Math.random() - 0.5);
        const dy = me.y - tr.y || (Math.random() - 0.5);
        const len = Math.hypot(dx, dy) || 1;
        localKnockbackRef.current = {
          vx: (dx / len) * 290,
          vy: (dy / len) * 290,
        };
      }
    }
  }, [room.lastTransfer, currentUid]);

  useEffect(() => {
    const ex = room.lastExplosion;
    if (!ex || ex.at === seenExplosionAtRef.current) return;
    seenExplosionAtRef.current = ex.at;

    soundFx.playCartoonExplosion();
    screenShakeRef.current = 15;

    const myRender = renderPlayersRef.current.get(currentUid);
    const myPlayer = roomRef.current.players?.[currentUid];
    if (myPlayer?.alive && myRender && ex.uid !== currentUid) {
      const dist = Math.hypot(myRender.x - ex.x, myRender.y - ex.y);
      if (dist <= 190) {
        soundFx.playNearMissWhoosh();
      }
    }

    jamSplatsRef.current.push(
      createFloorJamSplat(ex.x, ex.y, ex.name, ex.color)
    );
    particlesRef.current.push(
      ...spawnComicExplosionParticles(ex.x, ex.y, ex.color)
    );

    const quip =
      EXPLOSION_QUIPS[Math.floor(Math.random() * EXPLOSION_QUIPS.length)];
    calloutsRef.current.push({
      x: Math.min(ARENA_WIDTH - 130, Math.max(130, ex.x)),
      y: Math.max(70, ex.y - 34),
      text: quip,
      bgColor: '#FF6B8B',
      life: 1.45,
      maxLife: 1.45,
    });
  }, [room.lastExplosion]);

  const handlePrimaryAction = () => {
    const r = roomRef.current;
    if (r.status !== 'playing' || (r.roundEndsAt > 0 && getServerNow() >= r.roundEndsAt && r.minigame !== 'lights_out')) return;
    if ((r.countdownEndsAt ?? 0) > getServerNow()) return;

    if (r.minigame === 'hot_potato') {
      const me = r.players?.[currentUid];
      const rp = renderPlayersRef.current.get(currentUid);
      if (me?.alive && me.isBomb && rp && !transferInFlightRef.current) {
        transferInFlightRef.current = true;
        soundFx.playKamikazeMeow();
        const angle = blindAimAngleRef.current;
        catRenderRef.current = {
          x: rp.x,
          y: rp.y,
          vx: Math.cos(angle) * 680,
          vy: Math.sin(angle) * 680,
        };
        void throwKamikazeCat(roomCode, currentUid, rp.x, rp.y, angle).finally(
          () => {
            transferInFlightRef.current = false;
          }
        );
      }
      return;
    }

    if (r.minigame === 'smash_brawl') {
      const me = r.players?.[currentUid];
      const rp = renderPlayersRef.current.get(currentUid);
      const now = Date.now();
      if (me?.alive && rp && now - lastSmashAttackAtRef.current >= 360) {
        lastSmashAttackAtRef.current = now;
        soundFx.playTick(false);
        const angle = blindAimAngleRef.current;
        calloutsRef.current.push({
          x: rp.x + Math.cos(angle) * 32,
          y: rp.y + Math.sin(angle) * 32,
          text: '👊',
          bgColor: '#FFCF48',
          life: 0.25,
          maxLife: 0.25,
        });
        void submitSmashAttack(roomCode, currentUid, rp.x, rp.y, angle);
      }
      return;
    }

    if (
      r.minigame !== 'lights_out' ||
      r.minigameState?.lightsPhase !== 'darkness'
    ) {
      return;
    }
    const me = r.players?.[currentUid];
    const rp = renderPlayersRef.current.get(currentUid);
    const roundNum = r.minigameState?.lightsRoundNum ?? 1;
    if (!me?.alive || !rp || localShotSentRef.current === roundNum) return;
    if (r.minigameState?.lightsShots?.[currentUid]) return;

    localShotSentRef.current = roundNum;
    soundFx.playGunshotDark();
    void submitLightsOutShot(
      roomCode,
      currentUid,
      rp.x,
      rp.y,
      blindAimAngleRef.current
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
          (e.target as HTMLElement | null)?.isContentEditable) return;
      if (tag === 'BUTTON' && e.code === 'Space') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        handlePrimaryAction();
        return;
      }
      const key = e.key.toLowerCase();
      if (
        [
          'w',
          'a',
          's',
          'd',
          'arrowup',
          'arrowdown',
          'arrowleft',
          'arrowright',
        ].includes(key)
      ) {
        e.preventDefault();
        keysRef.current.add(key);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
      joystickOriginRef.current = null;
      joystickVecRef.current = { x: 0, y: 0 };
      setJoystickKnob({ x: 0, y: 0 });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const applyPhysicsForMinigame = (
    pos: { x: number; y: number },
    knockback: { vx: number; vy: number },
    minigame: RoomData['minigame'],
    obstacles: ArenaObstacle[],
    timeSec: number,
    currentRoom: RoomData,
    blenderRadius: number,
    bladeAngle: number,
    playSound: boolean
  ) => {
    if (minigame === 'smash_brawl') {
      return;
    }

    const minX = 26 + PLAYER_RADIUS;
    const maxX = ARENA_WIDTH - 26 - PLAYER_RADIUS;
    const minY = 26 + PLAYER_RADIUS;
    const maxY = ARENA_HEIGHT - 26 - PLAYER_RADIUS;

    if (pos.x < minX) {
      pos.x = minX;
      knockback.vx = Math.abs(knockback.vx) * 0.5;
    } else if (pos.x > maxX) {
      pos.x = maxX;
      knockback.vx = -Math.abs(knockback.vx) * 0.5;
    }

    if (pos.y < minY) {
      pos.y = minY;
      knockback.vy = Math.abs(knockback.vy) * 0.5;
    } else if (pos.y > maxY) {
      pos.y = maxY;
      knockback.vy = -Math.abs(knockback.vy) * 0.5;
    }

    if (minigame === 'hot_potato') {
      for (const obs of obstacles) {
        const dx = pos.x - obs.x;
        const dy = pos.y - obs.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = PLAYER_RADIUS + obs.radius;
        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          pos.x = obs.x + nx * (minDist + 1);
          pos.y = obs.y + ny * (minDist + 1);

          const bounceStrength =
            obs.kind === 'portal' ? 360 : obs.kind === 'bumper' ? 270 : 190;
          knockback.vx = nx * bounceStrength;
          knockback.vy = ny * bounceStrength;

          if (playSound && performance.now() - lastBumperSoundAtRef.current > 160) {
            lastBumperSoundAtRef.current = performance.now();
            soundFx.playBoing();
          }
        }
      }
    } else if (minigame === 'blender') {
      const cx = ARENA_WIDTH / 2;
      const cy = ARENA_HEIGHT / 2;
      for (let b = 0; b < 2; b++) {
        const ang = bladeAngle + b * Math.PI;
        const axisX = Math.cos(ang), axisY = Math.sin(ang);
        const projection = ((pos.x - cx) * axisX + (pos.y - cy) * axisY) / blenderRadius;
        for (const frac of [Math.max(0.14, Math.min(projection, 0.91)), 0.85]) {
          const hx = cx + Math.cos(ang) * (blenderRadius * frac);
          const hy = cy + Math.sin(ang) * (blenderRadius * frac);
          const hitR = frac === 0.85 ? 22 : 10;
          const dx = pos.x - hx;
          const dy = pos.y - hy;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < PLAYER_RADIUS + hitR) {
            const nx = dx / dist;
            const ny = dy / dist;
            pos.x = hx + nx * (PLAYER_RADIUS + hitR + 2);
            pos.y = hy + ny * (PLAYER_RADIUS + hitR + 2);
            knockback.vx = nx * 315;
            knockback.vy = ny * 315;
            if (playSound && performance.now() - lastBumperSoundAtRef.current > 160) {
              lastBumperSoundAtRef.current = performance.now();
              soundFx.playBoing();
            }
          }
        }
      }
    } else if (minigame === 'zero_safety') {
      ZERO_HAMMERS.forEach((h) => {
        const ang = timeSec * h.speed;
        [-h.armLen, h.armLen].forEach((offset) => {
          const hx = h.x - Math.sin(ang) * offset;
          const hy = h.y + Math.cos(ang) * offset;
          const dx = pos.x - hx;
          const dy = pos.y - hy;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < PLAYER_RADIUS + 24) {
            const nx = dx / dist;
            const ny = dy / dist;
            pos.x = hx + nx * (PLAYER_RADIUS + 26);
            pos.y = hy + ny * (PLAYER_RADIUS + 26);
            knockback.vx = -380;
            knockback.vy = ny * 260;
            if (playSound && performance.now() - lastBumperSoundAtRef.current > 160) {
              lastBumperSoundAtRef.current = performance.now();
              soundFx.playBoing();
            }
          }
        });
      });

      const fakeMask = currentRoom.minigameState?.doorFakeMask ?? [1, 2];
      const doorYs = [64, 226, 388];
      const doorH = 148;
      ZERO_DOOR_XS.forEach((doorX, colIdx) => {
        const fakeRow = fakeMask[colIdx];
        const dy = doorYs[fakeRow];
        if (
          pos.y >= dy - 8 &&
          pos.y <= dy + doorH + 8 &&
          Math.abs(pos.x - doorX) < PLAYER_RADIUS + 14
        ) {
          pos.x = doorX - (PLAYER_RADIUS + 18);
          knockback.vx = -290;
          if (playSound && performance.now() - lastBumperSoundAtRef.current > 160) {
            lastBumperSoundAtRef.current = performance.now();
            soundFx.playBoing();
          }
        }
      });
    } else if (minigame === 'lights_out') {
      const bounds = getLightsOutBounds(
        currentRoom.minigameState?.lightsRoundNum ?? 1
      );
      pos.x = Math.min(
        bounds.maxX - PLAYER_RADIUS,
        Math.max(bounds.minX + PLAYER_RADIUS, pos.x)
      );
      pos.y = Math.min(
        bounds.maxY - PLAYER_RADIUS,
        Math.max(bounds.minY + PLAYER_RADIUS, pos.y)
      );
      for (const obs of LIGHTS_OBSTACLES) {
        if (
          obs.x + obs.radius < bounds.minX ||
          obs.x - obs.radius > bounds.maxX ||
          obs.y + obs.radius < bounds.minY ||
          obs.y - obs.radius > bounds.maxY
        ) {
          continue;
        }
        const dx = pos.x - obs.x;
        const dy = pos.y - obs.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minDist = PLAYER_RADIUS + obs.radius;
        if (dist < minDist) {
          pos.x = obs.x + (dx / dist) * minDist;
          pos.y = obs.y + (dy / dist) * minDist;
        }
      }
    }
  };

  useEffect(() => {
    let rafId = 0;
    let prevTime = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const frame = (nowPerf: number) => {
      const dt = Math.min(0.05, (nowPerf - prevTime) / 1000);
      prevTime = nowPerf;
      const timeSec = nowPerf / 1000;

      const currentRoom = roomRef.current;
      const players = currentRoom.players ?? {};
      const entries = Object.entries(players);
      const minigame = currentRoom.minigame ?? 'hot_potato';
      const isHost = currentRoom.hostId === currentUid;
      const isPlaying = currentRoom.status === 'playing';
      const nowEpoch = getServerNow();
      const countdownEnds = currentRoom.countdownEndsAt ?? 0;
      const isCountingDown = isPlaying && countdownEnds > nowEpoch;

      const activeChaos =
        currentRoom.moxterChaos && nowEpoch < currentRoom.moxterChaos.expiresAt
          ? currentRoom.moxterChaos
          : null;
      const isTurboSpell = activeChaos?.spell === 'turbo_rent_evasion';
      const isPortalBumpersSpell = activeChaos?.spell === 'portal_bumpers';
      const isSpeedBoost =
        minigame === 'smash_brawl' &&
        (currentRoom.minigameState?.smashSpeedUntil?.[currentUid] ?? 0) >
          nowEpoch;
      const speedMult =
        (isTurboSpell ? 1.42 : 1.0) * (isSpeedBoost ? 1.4 : 1.0);

      const activeObstacles = isPortalBumpersSpell
        ? [...ARENA_OBSTACLES, ...EXTRA_PORTAL_OBSTACLES]
        : ARENA_OBSTACLES;

      const arenaTime = elapsedSeconds(nowEpoch, countdownEnds || nowEpoch);
      const blenderElapsedSec = elapsedSeconds(nowEpoch,
        currentRoom.minigameState?.blenderStartedAt ?? (countdownEnds || nowEpoch));
      const blenderRadius = Math.max(105, 260 - blenderElapsedSec * 3.4);
      const bladeAngle = bladeRotation(blenderElapsedSec);

      renderPlayersRef.current.forEach((_, id) => {
        if (!Object.prototype.hasOwnProperty.call(players, id)) renderPlayersRef.current.delete(id);
      });

      for (const [id, pState] of entries) {
        if (!renderPlayersRef.current.has(id)) {
          renderPlayersRef.current.set(id, {
            x: pState.x,
            y: pState.y,
            vx: 0,
            vy: 0,
            facingX: pState.facingX ?? 0,
            facingY: pState.facingY ?? 1,
            speed: 0,
          });
        }
      }

      // 1. Movimiento local del jugador
      const localState = players[currentUid];
      const localRender = renderPlayersRef.current.get(currentUid);
      const lightsPhase = currentRoom.minigameState?.lightsPhase ?? 'recon';
      const localLightsFrozen =
        minigame === 'lights_out' &&
        (lightsPhase === 'reveal' ||
          (lightsPhase === 'darkness' &&
            (Boolean(currentRoom.minigameState?.lightsShots?.[currentUid]) ||
              localShotSentRef.current ===
                (currentRoom.minigameState?.lightsRoundNum ?? 1))));

      if (localState && localRender) {
        if (isPlaying && localState.alive && !localLightsFrozen && !isCountingDown) {
          let ix = joystickVecRef.current.x;
          let iy = joystickVecRef.current.y;
          const keys = keysRef.current;
          if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
          if (keys.has('d') || keys.has('arrowright')) ix += 1;
          if (keys.has('w') || keys.has('arrowup')) iy -= 1;
          if (keys.has('s') || keys.has('arrowdown')) iy += 1;

          const mag = Math.hypot(ix, iy);
          if (mag > 1) {
            ix /= mag;
            iy /= mag;
          }

          const baseSpeed = (localState.isBomb ? 275 : 238) * speedMult;
          const vx = ix * baseSpeed + localKnockbackRef.current.vx;
          const vy = iy * baseSpeed + localKnockbackRef.current.vy;

          const decay = minigame === 'smash_brawl' ? 0.14 : 0.04;
          localKnockbackRef.current.vx *= Math.pow(decay, dt);
          localKnockbackRef.current.vy *= Math.pow(decay, dt);

          localRender.x += vx * dt;
          localRender.y += vy * dt;

          if (
            minigame === 'red_light' ||
            minigame === 'paint_jam' ||
            minigame === 'blender' ||
            minigame === 'smash_brawl'
          ) {
            for (const [otherId, otherState] of entries) {
              if (otherId === currentUid || !otherState.alive) continue;
              const op = renderPlayersRef.current.get(otherId);
              if (!op) continue;
              const dx = localRender.x - op.x;
              const dy = localRender.y - op.y;
              const d = Math.hypot(dx, dy) || 0.001;
              if (d < PLAYER_RADIUS * 2) {
                const nx = dx / d;
                const ny = dy / d;
                localRender.x += nx * Math.min(PLAYER_RADIUS * 2 - d, 180 * dt);
                localRender.y += ny * Math.min(PLAYER_RADIUS * 2 - d, 180 * dt);
                localKnockbackRef.current.vx += nx * 45 * dt * 60;
                localKnockbackRef.current.vy += ny * 45 * dt * 60;
              }
            }
          }

          applyPhysicsForMinigame(
            localRender,
            localKnockbackRef.current,
            minigame,
            activeObstacles,
            arenaTime,
            currentRoom,
            blenderRadius,
            bladeAngle,
            true
          );

          localRender.speed = Math.hypot(vx, vy);
          if (mag > 0.08) {
            localRender.facingX = ix;
            localRender.facingY = iy;
            if (joystickOriginRef.current) blindAimAngleRef.current = Math.atan2(iy, ix);
          }

          if (nowPerf - lastNetSyncRef.current >= NETWORK_SYNC_INTERVAL_MS) {
            const moved = Math.hypot(
              localRender.x - lastSyncedPosRef.current.x,
              localRender.y - lastSyncedPosRef.current.y
            );
            if (moved > 0.4) {
              lastNetSyncRef.current = nowPerf;
              lastSyncedPosRef.current = {
                x: localRender.x,
                y: localRender.y,
              };
              void syncLocalPlayerPosition(
                roomCode,
                currentUid,
                localRender.x,
                localRender.y,
                localRender.facingX,
                localRender.facingY
              );
            }
          }
        } else {
          localRender.x = lerp(localRender.x, localState.x, 0.2);
          localRender.y = lerp(localRender.y, localState.y, 0.2);
          localRender.speed = 0;
        }
      }

      // 2. Interpolación de remotos + IA de Bots
      const botBatchToSync: Record<
        string,
        { x: number; y: number; facingX: number; facingY: number }
      > = {};

      const bombHolderEntry = entries.find(
        ([, p]) => p.alive && p.isBomb
      );
      const bombHolderId = bombHolderEntry?.[0] ?? null;
      const bombHolderPos = bombHolderId
        ? renderPlayersRef.current.get(bombHolderId)
        : null;

      for (const [id, pState] of entries) {
        if (id === currentUid) continue;
        const rp = renderPlayersRef.current.get(id)!;

        if (isHost && pState.isBot && isPlaying && pState.alive && !isCountingDown) {
          if (!botKnockbackRef.current.has(id)) {
            botKnockbackRef.current.set(id, { vx: 0, vy: 0 });
          }
          const bKnock = botKnockbackRef.current.get(id)!;
          const phaseSeed = botPhase(id);
          let dirX = 0;
          let dirY = 0;
          const botBoost = minigame === 'smash_brawl' &&
            (currentRoom.minigameState?.smashSpeedUntil?.[id] ?? 0) > nowEpoch;
          let botSpeed = 212 * (isTurboSpell ? 1.42 : 1) * (botBoost ? 1.4 : 1);

          if (minigame === 'hot_potato') {
            botSpeed = (pState.isBomb ? 255 : 212) * speedMult;
            if (pState.isBomb) {
              let closestDist = Infinity;
              for (const [otherId, otherState] of entries) {
                if (otherId === id || !otherState.alive) continue;
                const otherPos = renderPlayersRef.current.get(otherId);
                if (!otherPos) continue;
                const d = Math.hypot(otherPos.x - rp.x, otherPos.y - rp.y);
                if (d < closestDist) {
                  closestDist = d;
                  dirX = (otherPos.x - rp.x) / (d || 1);
                  dirY = (otherPos.y - rp.y) / (d || 1);
                }
              }
            } else if (bombHolderPos) {
              const awayX = rp.x - bombHolderPos.x;
              const awayY = rp.y - bombHolderPos.y;
              const dist = Math.hypot(awayX, awayY) || 1;
              const toCenterX = ARENA_WIDTH / 2 - rp.x;
              const toCenterY = ARENA_HEIGHT / 2 - rp.y;
              const cLen = Math.hypot(toCenterX, toCenterY) || 1;
              dirX =
                (awayX / dist) * 0.9 +
                (-toCenterY / cLen) * 0.65 +
                (toCenterX / cLen) * 0.28;
              dirY =
                (awayY / dist) * 0.9 +
                (toCenterX / cLen) * 0.65 +
                (toCenterY / cLen) * 0.28;
            }
          } else if (minigame === 'blender') {
            const toCenterX = ARENA_WIDTH / 2 - rp.x;
            const toCenterY = ARENA_HEIGHT / 2 - rp.y;
            const distC = Math.hypot(toCenterX, toCenterY) || 1;
            dirX =
              (toCenterX / distC) * 0.8 + Math.cos(timeSec * 2 + rp.y) * 0.4;
            dirY =
              (toCenterY / distC) * 0.8 + Math.sin(timeSec * 2 + rp.x) * 0.4;
          } else if (minigame === 'falling_floor') {
            // Choose a safe neighbor before this tile collapses.
            const col = Math.floor((rp.x - FALL_PAD_X) / FALL_TILE_W);
            const row = Math.floor((rp.y - FALL_PAD_Y) / FALL_TILE_H);
            let best = -Infinity;
            for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1]]) {
              const x = col + dx, y = row + dy;
              if (x < 0 || y < 0 || x >= FALL_COLS || y >= FALL_ROWS) continue;
              const since = brokenTilesRef.current[x + '_' + y];
              const score = (since ? -10 - (nowEpoch - since) / 500 : 0)
                + dx * Math.cos(phaseSeed + arenaTime * 0.6) + dy * Math.sin(phaseSeed + arenaTime * 0.6);
              if (score > best) {
                best = score;
                dirX = FALL_PAD_X + (x + 0.5) * FALL_TILE_W - rp.x;
                dirY = FALL_PAD_Y + (y + 0.5) * FALL_TILE_H - rp.y;
              }
            }
          } else if (minigame === 'red_light') {
            const phase = currentRoom.minigameState?.eyePhase ?? 'green';
            if (phase === 'red') {
              dirX = 0;
              dirY = 0;
              botSpeed = 0;
            } else {
              dirX = 1;
              dirY = Math.sin(timeSec * 3 + rp.x * 0.02) * 0.25;
              botSpeed = phase === 'warning' ? 35 : 196 + phaseSeed * 4;
            }
          } else if (minigame === 'paint_jam') {
            const col = Math.floor((rp.x - PAINT_PAD_X) / PAINT_TILE_W);
            const row = Math.floor((rp.y - PAINT_PAD_Y) / PAINT_TILE_H);
            let best = -Infinity;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const x = col + dx, y = row + dy;
              if (x < 0 || y < 0 || x >= PAINT_COLS || y >= PAINT_ROWS) continue;
              const owner = paintTilesRef.current[x + '_' + y];
              const score = (owner === id ? -2 : owner ? 0.5 : 0)
                + dx * Math.cos(phaseSeed + arenaTime) + dy * Math.sin(phaseSeed + arenaTime);
              if (score > best) {
                best = score;
                dirX = PAINT_PAD_X + (x + 0.5) * PAINT_TILE_W - rp.x;
                dirY = PAINT_PAD_Y + (y + 0.5) * PAINT_TILE_H - rp.y;
              }
            }
            if (best === -Infinity) {
              dirX = ARENA_WIDTH / 2 - rp.x;
              dirY = ARENA_HEIGHT / 2 - rp.y;
            }
          } else if (minigame === 'zero_safety') {
            const gate = ZERO_DOOR_XS.findIndex(x => x + 42 > rp.x);
            const blocked = currentRoom.minigameState?.doorFakeMask?.[gate] ?? -1;
            const lane = [0, 1, 2].filter(i => i !== blocked)
              .sort((a, b) => Math.abs(138 + a * 162 - rp.y) - Math.abs(138 + b * 162 - rp.y))[0];
            dirX = 1;
            dirY = gate < 0 ? 0 : Math.max(-1, Math.min(1, (138 + lane * 162 - rp.y) / 84));
          } else if (minigame === 'lights_out') {
            const lPhase = currentRoom.minigameState?.lightsPhase ?? 'recon';
            const botHasShot =
              botShotSentRef.current.has(id) ||
              Boolean(currentRoom.minigameState?.lightsShots?.[id]);
            if (lPhase === 'darkness' && !botHasShot) {
              dirX = Math.cos(timeSec * 1.4 + phaseSeed * 1.1);
              dirY = Math.sin(timeSec * 1.7 + (phaseSeed + 1.7) * 1.3);
              botSpeed = 165;
              const phaseEnd =
                currentRoom.minigameState?.lightsPhaseEndsAt ?? 0;
              const remDark = phaseEnd - nowEpoch;
              if (remDark < 8000 - phaseSeed * 840) {
                botShotSentRef.current.add(id);
                // Aim from the last visible positions, never track opponents in the dark.
                const randomAngle = botAimRef.current.get(id) ?? Math.random() * Math.PI * 2;
                void submitLightsOutShot(roomCode, id, rp.x, rp.y, randomAngle);
              }
            } else {
              botSpeed = 0;
            }
          } else if (minigame === 'smash_brawl') {
            const drops = currentRoom.minigameState?.smashDrops ?? [];
            let targetX = ARENA_WIDTH / 2;
            let targetY = ARENA_HEIGHT / 2;
            let foundTarget = false;

            if (
              rp.x < SMASH_STAGE_BOUNDS.minX + 55 ||
              rp.x > SMASH_STAGE_BOUNDS.maxX - 55 ||
              rp.y < SMASH_STAGE_BOUNDS.minY + 55 ||
              rp.y > SMASH_STAGE_BOUNDS.maxY - 55
            ) {
              targetX = ARENA_WIDTH / 2;
              targetY = ARENA_HEIGHT / 2;
              foundTarget = true;
            } else if (
              drops.length > 0 &&
              !currentRoom.minigameState?.smashWeapons?.[id]
            ) {
              let bestD = Infinity;
              for (const dr of drops) {
                const d = Math.hypot(dr.x - rp.x, dr.y - rp.y);
                if (d < bestD) {
                  bestD = d;
                  targetX = dr.x;
                  targetY = dr.y;
                  foundTarget = true;
                }
              }
            }

            if (!foundTarget) {
              let bestD = Infinity;
              for (const [otherId, otherState] of entries) {
                if (otherId === id || !otherState.alive) continue;
                const op = renderPlayersRef.current.get(otherId);
                if (!op) continue;
                const d = Math.hypot(op.x - rp.x, op.y - rp.y);
                if (d < bestD) {
                  bestD = d;
                  targetX = op.x;
                  targetY = op.y;
                  if (d <= 85) {
                    const lastBotAtk = botSmashAttackAtRef.current.get(id) ?? 0;
                    if (nowEpoch - lastBotAtk >= 950) {
                      botSmashAttackAtRef.current.set(id, nowEpoch);
                      const atkAngle = Math.atan2(op.y - rp.y, op.x - rp.x);
                      void submitSmashAttack(roomCode, id, rp.x, rp.y, atkAngle);
                    }
                  }
                }
              }
            }

            dirX = targetX - rp.x;
            dirY = targetY - rp.y;
          }

          const dMag = Math.hypot(dirX, dirY);
          if (dMag > 0.01) {
            dirX /= dMag;
            dirY /= dMag;
          }

          const bvx = dirX * botSpeed + bKnock.vx;
          const bvy = dirY * botSpeed + bKnock.vy;
          const bDecay = minigame === 'smash_brawl' ? 0.14 : 0.04;
          bKnock.vx *= Math.pow(bDecay, dt);
          bKnock.vy *= Math.pow(bDecay, dt);

          rp.x += bvx * dt;
          rp.y += bvy * dt;
          applyPhysicsForMinigame(
            rp,
            bKnock,
            minigame,
            activeObstacles,
            arenaTime,
            currentRoom,
            blenderRadius,
            bladeAngle,
            false
          );
          if (dMag > 0.01) {
            rp.facingX = dirX;
            rp.facingY = dirY;
          }
          rp.speed = Math.hypot(bvx, bvy);

          botBatchToSync[id] = {
            x: rp.x,
            y: rp.y,
            facingX: rp.facingX,
            facingY: rp.facingY,
          };
        } else {
          const snapDist = Math.hypot(pState.x - rp.x, pState.y - rp.y);
          if (snapDist > 260) {
            rp.x = pState.x;
            rp.y = pState.y;
            rp.speed = 0;
          } else {
            const alpha = Math.min(1, 1 - Math.exp(-15 * dt));
            const prevX = rp.x;
            const prevY = rp.y;
            rp.x = lerp(rp.x, pState.x, alpha);
            rp.y = lerp(rp.y, pState.y, alpha);
            rp.speed =
              Math.hypot(rp.x - prevX, rp.y - prevY) / Math.max(0.001, dt);
          }
          if (pState.facingX !== undefined && pState.facingY !== undefined) {
            rp.facingX = lerp(rp.facingX, pState.facingX, 0.25);
            rp.facingY = lerp(rp.facingY, pState.facingY, 0.25);
          }
        }
      }

      if (
        isHost &&
        Object.keys(botBatchToSync).length > 0 &&
        nowPerf - lastBotSyncRef.current >= 80
      ) {
        lastBotSyncRef.current = nowPerf;
        void syncBotPositionsBatch(roomCode, botBatchToSync);
      }

      // 3. Reglas Host-Authoritative
      if (isHost && isPlaying && !isCountingDown) {
        if (
          currentRoom.moxterMagicEnabled !== false &&
          nowEpoch - lastMoxterAutoCastRef.current >= 9000 &&
          currentRoom.roundEndsAt - nowEpoch > 2500
        ) {
          lastMoxterAutoCastRef.current = nowEpoch;
          const posSnap: Record<string, { x: number; y: number }> = {};
          renderPlayersRef.current.forEach((p, uid) => {
            posSnap[uid] = { x: p.x, y: p.y };
          });
          void triggerMoxterChaosAuthoritative(roomCode, currentRoom, posSnap);
        }

        const expired = currentRoom.roundEndsAt > 0 && nowEpoch >= currentRoom.roundEndsAt;
        const race = minigame === 'red_light' || minigame === 'zero_safety';
        if (expired && (race || minigame === 'falling_floor' || minigame === 'blender')) {
          if (!roundActionLockRef.current) {
            const scores: [string, number][] = [];
            for (const [id, player] of entries) {
              if (!player.alive) continue;
              const pos = renderPlayersRef.current.get(id) ?? player;
              scores.push([id, race ? Math.round(pos.x) : 1]);
            }
            roundActionLockRef.current = true;
            void declareWinnerAuthoritative(roomCode, currentRoom, uniqueLeader(scores))
              .catch(() => { roundActionLockRef.current = false; });
          }
        } else if (minigame === 'hot_potato') {
          const cat = currentRoom.minigameState?.kamikazeCat ?? {
            mode: 'chasing' as const,
            x: ARENA_WIDTH / 2,
            y: ARENA_HEIGHT / 2,
            vx: 0,
            vy: 0,
            attachedToUid: null,
          };

          const spawn = currentRoom.lastExplosion?.at ?? countdownEnds;
          if (catSpawn.current !== spawn || (cat.mode === 'thrown' && catFlight.current !== cat.thrownUntil)) {
            catSpawn.current = spawn;
            catFlight.current = cat.thrownUntil ?? 0;
            catRenderRef.current = { x: cat.x, y: cat.y, vx: cat.vx, vy: cat.vy };
          }
          if (expired) {
            if (detonatedRoundAtRef.current !== currentRoom.roundEndsAt) {
              detonatedRoundAtRef.current = currentRoom.roundEndsAt;
              const positions: Record<string, { x: number; y: number }> = { __cat: { ...catRenderRef.current } };
              renderPlayersRef.current.forEach((pos, uid) => { positions[uid] = { x: pos.x, y: pos.y }; });
              void detonateBombAuthoritative(roomCode, currentRoom, positions)
                .catch(() => { detonatedRoundAtRef.current = 0; });
            }
          } else if (cat.mode === 'chasing' && !transferInFlightRef.current) {
            const catPos = catRenderRef.current;
            let closestUid: string | null = null;
            let closestDist = Infinity;
            for (const [uid, pState] of entries) {
              if (!pState.alive) continue;
              const rp = renderPlayersRef.current.get(uid);
              if (!rp) continue;
              const d = Math.hypot(rp.x - catPos.x, rp.y - catPos.y);
              if (d < closestDist) {
                closestDist = d;
                closestUid = uid;
              }
            }

            if (closestUid) {
              const targetRp = renderPlayersRef.current.get(closestUid)!;
              const dx = targetRp.x - catPos.x;
              const dy = targetRp.y - catPos.y;
              const dist = Math.hypot(dx, dy) || 1;
              const chaseSpeed = 355;
              catPos.x += (dx / dist) * chaseSpeed * dt;
              catPos.y += (dy / dist) * chaseSpeed * dt;

              if (dist <= PLAYER_RADIUS + 20) {
                transferInFlightRef.current = true;
                void attachKamikazeCat(
                  roomCode,
                  closestUid,
                  catPos.x,
                  catPos.y
                ).finally(() => {
                  transferInFlightRef.current = false;
                });
              } else if (nowPerf - lastCatSyncRef.current >= 90) {
                lastCatSyncRef.current = nowPerf;
                void syncMinigameRuntimeState(roomCode, {
                  kamikazeCat: {
                    mode: 'chasing',
                    x: Math.round(catPos.x),
                    y: Math.round(catPos.y),
                    vx: Math.round((dx / dist) * chaseSpeed),
                    vy: Math.round((dy / dist) * chaseSpeed),
                    attachedToUid: null,
                  },
                });
              }
            }
          } else if (cat.mode === 'thrown' && !transferInFlightRef.current) {
            const catPos = catRenderRef.current;
            catPos.x += catPos.vx * dt;
            catPos.y += catPos.vy * dt;
            if (catPos.x < 34 || catPos.x > ARENA_WIDTH - 34) {
              catPos.vx *= -1;
              catPos.x = Math.min(ARENA_WIDTH - 34, Math.max(34, catPos.x));
            }
            if (catPos.y < 34 || catPos.y > ARENA_HEIGHT - 34) {
              catPos.vy *= -1;
              catPos.y = Math.min(ARENA_HEIGHT - 34, Math.max(34, catPos.y));
            }

            let hitUid: string | null = null;
            for (const [uid, pState] of entries) {
              if (!pState.alive) continue;
              if (
                cat.ignoreUid === uid &&
                nowEpoch < (cat.ignoreUntil ?? 0)
              ) {
                continue;
              }
              const rp = renderPlayersRef.current.get(uid);
              if (
                rp &&
                Math.hypot(rp.x - catPos.x, rp.y - catPos.y) <=
                  PLAYER_RADIUS + 22
              ) {
                hitUid = uid;
                break;
              }
            }

            if (hitUid) {
              transferInFlightRef.current = true;
              void attachKamikazeCat(
                roomCode,
                hitUid,
                catPos.x,
                catPos.y
              ).finally(() => {
                transferInFlightRef.current = false;
              });
            } else if (nowEpoch >= (cat.thrownUntil ?? 0)) {
              transferInFlightRef.current = true;
              void syncMinigameRuntimeState(roomCode, {
                kamikazeCat: {
                  mode: 'chasing',
                  x: Math.round(catPos.x),
                  y: Math.round(catPos.y),
                  vx: 0,
                  vy: 0,
                  attachedToUid: null,
                },
              }).finally(() => {
                transferInFlightRef.current = false;
              });
            } else if (nowPerf - lastCatSyncRef.current >= 70) {
              lastCatSyncRef.current = nowPerf;
              void syncMinigameRuntimeState(roomCode, {
                kamikazeCat: {
                  ...cat,
                  vx: catPos.vx, vy: catPos.vy,
                  x: Math.round(catPos.x),
                  y: Math.round(catPos.y),
                },
              });
            }
          } else if (
            cat.mode === 'attached' &&
            bombHolderId &&
            bombHolderPos &&
            !transferInFlightRef.current
          ) {
            if (
              players[bombHolderId]?.isBot &&
              nowEpoch - (currentRoom.bombTransferredAt ?? 0) >=
                Math.min(380 + botPhase(bombHolderId) * 48, Math.max(90, currentRoom.roundEndsAt - nowEpoch - 250))
            ) {
              let targetRp: InterpolatedPlayer | null = null;
              let bestD = Infinity;
              for (const [otherId, otherState] of entries) {
                if (otherId === bombHolderId || !otherState.alive) continue;
                const op = renderPlayersRef.current.get(otherId);
                if (!op) continue;
                const d = Math.hypot(
                  op.x - bombHolderPos.x,
                  op.y - bombHolderPos.y
                );
                if (d < bestD) {
                  bestD = d;
                  targetRp = op;
                }
              }
              if (targetRp) {
                transferInFlightRef.current = true;
                const lead = Math.min(bestD / 680, 0.32) * Math.min(targetRp.speed, 255);
                const ang = Math.atan2(
                  targetRp.y + targetRp.facingY * lead - bombHolderPos.y,
                  targetRp.x + targetRp.facingX * lead - bombHolderPos.x
                );
                catRenderRef.current = {
                  x: bombHolderPos.x,
                  y: bombHolderPos.y,
                  vx: Math.cos(ang) * 680,
                  vy: Math.sin(ang) * 680,
                };
                void throwKamikazeCat(
                  roomCode,
                  bombHolderId,
                  bombHolderPos.x,
                  bombHolderPos.y,
                  ang
                ).finally(() => {
                  transferInFlightRef.current = false;
                });
              }
            }

            const cooldownElapsed =
              nowEpoch - (currentRoom.bombTransferredAt ?? 0) >=
              BOMB_COOLDOWN_MS;
            if (cooldownElapsed && !transferInFlightRef.current) {
              for (const [otherId, otherState] of entries) {
                if (otherId === bombHolderId || !otherState.alive) continue;
                const otherPos = renderPlayersRef.current.get(otherId);
                if (!otherPos) continue;

                const dist = Math.hypot(
                  otherPos.x - bombHolderPos.x,
                  otherPos.y - bombHolderPos.y
                );
                if (dist <= PLAYER_RADIUS * 2.08) {
                  transferInFlightRef.current = true;
                  const midX = (otherPos.x + bombHolderPos.x) / 2;
                  const midY = (otherPos.y + bombHolderPos.y) / 2;

                  void transferBombAuthoritative(
                    roomCode,
                    bombHolderId,
                    otherId,
                    midX,
                    midY,
                    currentRoom.bombTransferredAt ?? 0
                  ).finally(() => {
                    transferInFlightRef.current = false;
                  });
                  break;
                }
              }
            }
          }

        } else if (minigame === 'blender' && !roundActionLockRef.current) {
          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (!rp) continue;
            const distC = Math.hypot(
              rp.x - ARENA_WIDTH / 2,
              rp.y - ARENA_HEIGHT / 2
            );
            if (distC > blenderRadius + 10) {
              roundActionLockRef.current = true;
              void eliminatePlayerAuthoritative(
                roomCode,
                currentRoom,
                uid,
                rp.x,
                rp.y
              ).finally(() => {
                roundActionLockRef.current = false;
              });
              break;
            }
          }
        } else if (minigame === 'falling_floor') {
          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (!rp) continue;
            const col = Math.floor((rp.x - FALL_PAD_X) / FALL_TILE_W);
            const row = Math.floor((rp.y - FALL_PAD_Y) / FALL_TILE_H);
            if (col < 0 || col >= FALL_COLS || row < 0 || row >= FALL_ROWS) {
              if (!roundActionLockRef.current) {
                roundActionLockRef.current = true;
                void eliminatePlayerAuthoritative(
                  roomCode,
                  currentRoom,
                  uid,
                  rp.x,
                  rp.y
                ).finally(() => {
                  roundActionLockRef.current = false;
                });
              }
              break;
            }
            const key = `${col}_${row}`;
            const steppedAt = brokenTilesRef.current[key];
            if (!steppedAt) {
              brokenTilesRef.current[key] = nowEpoch;
              pendingTiles.current = true;
            } else if (nowEpoch - steppedAt >= 750 && !roundActionLockRef.current) {
              roundActionLockRef.current = true;
              void eliminatePlayerAuthoritative(
                roomCode,
                currentRoom,
                uid,
                rp.x,
                rp.y
              ).finally(() => {
                roundActionLockRef.current = false;
              });
              break;
            }
          }
          if (pendingTiles.current && nowPerf - lastMinigameSyncRef.current > 120) {
            pendingTiles.current = false;
            lastMinigameSyncRef.current = nowPerf;
            void syncMinigameRuntimeState(roomCode, {
              brokenTiles: { ...brokenTilesRef.current },
            }).catch(() => { pendingTiles.current = true; });
          }
        } else if (minigame === 'red_light') {
          const curPhase = currentRoom.minigameState?.eyePhase ?? 'green';
          const switchAt = currentRoom.minigameState?.eyeSwitchAt ?? 0;

          if (switchAt > 0 && nowEpoch >= switchAt && !roundActionLockRef.current) {
            const nextPhase =
              curPhase === 'green'
                ? 'warning'
                : curPhase === 'warning'
                ? 'red'
                : 'green';
            const nextDur =
              nextPhase === 'green'
                ? 1250 + Math.random() * 850
                : nextPhase === 'warning'
                ? 950
                : 1900 + Math.random() * 1100;

            if (nextPhase === 'red') {
              renderPlayersRef.current.forEach((rp, uid) => {
                prevRedLightPosRef.current.set(uid, { x: rp.x, y: rp.y });
              });
            }
            void syncMinigameRuntimeState(roomCode, {
              eyePhase: nextPhase,
              eyeSwitchAt: nowEpoch + nextDur,
            });
          }

          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (!rp) continue;

            if (curPhase !== 'red' && rp.x >= RED_LIGHT_FINISH_X && !roundActionLockRef.current) {
              roundActionLockRef.current = true;
              void declareWinnerAuthoritative(roomCode, currentRoom, uid);
              break;
            }

            if (curPhase === 'red' && !roundActionLockRef.current) {
              const snap = prevRedLightPosRef.current.get(uid);
              if (snap && Math.hypot(rp.x - snap.x, rp.y - snap.y) > 10) {
                roundActionLockRef.current = true;
                void eliminatePlayerAuthoritative(
                  roomCode,
                  currentRoom,
                  uid,
                  rp.x,
                  rp.y
                ).finally(() => {
                  roundActionLockRef.current = false;
                });
                break;
              }
            }
          }
        } else if (minigame === 'paint_jam') {
          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (!rp) continue;
            const col = Math.min(
              PAINT_COLS - 1,
              Math.max(0, Math.floor((rp.x - PAINT_PAD_X) / PAINT_TILE_W))
            );
            const row = Math.min(
              PAINT_ROWS - 1,
              Math.max(0, Math.floor((rp.y - PAINT_PAD_Y) / PAINT_TILE_H))
            );
            const key = `${col}_${row}`;
            if (paintTilesRef.current[key] !== uid) {
              paintTilesRef.current[key] = uid;
              pendingTiles.current = true;
            }
          }
          if (pendingTiles.current && (expired || nowPerf - lastMinigameSyncRef.current > 140)) {
            pendingTiles.current = false;
            lastMinigameSyncRef.current = nowPerf;
            void syncMinigameRuntimeState(roomCode, {
              paintTiles: { ...paintTilesRef.current },
            }).catch(() => { pendingTiles.current = true; });
          }

          if (
            currentRoom.roundEndsAt > 0 &&
            nowEpoch >= currentRoom.roundEndsAt &&
            !roundActionLockRef.current
          ) {
            roundActionLockRef.current = true;
            const counts: Record<string, number> = {};
            Object.values(paintTilesRef.current).forEach((owner) => {
              counts[owner] = (counts[owner] ?? 0) + 1;
            });
            const topWinner = uniqueLeader(Object.entries(counts));
            void declareWinnerAuthoritative(roomCode, currentRoom, topWinner);
          }
        } else if (minigame === 'zero_safety' && !roundActionLockRef.current) {
          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (rp && rp.x >= ZERO_FINISH_X) {
              roundActionLockRef.current = true;
              void declareWinnerAuthoritative(roomCode, currentRoom, uid);
              break;
            }
          }
        } else if (minigame === 'lights_out' && !roundActionLockRef.current) {
          const ms = currentRoom.minigameState;
          const lPhase = ms?.lightsPhase ?? 'recon';
          const phaseEnds = ms?.lightsPhaseEndsAt ?? 0;

          if (lPhase === 'recon' && phaseEnds > 0 && nowEpoch >= phaseEnds) {
            botAimRef.current.clear();
            for (const [id, bot] of entries) {
              if (!bot.isBot || !bot.alive) continue;
              const others = entries.filter(([key, p]) => key !== id && p.alive);
              const target = others[Math.floor(Math.random() * others.length)]?.[1];
              if (target) botAimRef.current.set(id, Math.atan2(target.y - bot.y, target.x - bot.x)
                + (Math.random() - 0.5) * 0.65);
            }
            roundActionLockRef.current = true;
            void syncMinigameRuntimeState(roomCode, {
              lightsPhase: 'darkness',
              lightsPhaseEndsAt: nowEpoch + 9500,
              lightsShots: {},
              lightsHits: {},
            }).finally(() => {
              roundActionLockRef.current = false;
            });
          } else if (lPhase === 'darkness') {
            const aliveEntries = entries.filter(
              ([, p]) => p.alive
            );
            const shots = ms?.lightsShots ?? {};
            const allShot =
              aliveEntries.length > 0 &&
              aliveEntries.every(([uid]) => Boolean(shots[uid]));

            if (allShot || (phaseEnds > 0 && nowEpoch >= phaseEnds)) {
              roundActionLockRef.current = true;
              const posMap: Record<
                string,
                { x: number; y: number; alive: boolean }
              > = {};
              aliveEntries.forEach(([uid, p]) => {
                const rp = renderPlayersRef.current.get(uid);
                posMap[uid] = {
                  x: rp?.x ?? p.x,
                  y: rp?.y ?? p.y,
                  alive: true,
                };
              });

              const roundBounds = getLightsOutBounds(ms?.lightsRoundNum ?? 1);
              const hits: Record<string, string> = {};
              const trajectories: Record<string, BulletTrajectory> = {};
              Object.entries(shots).forEach(([shooterUid, shot]) => {
                const res = castLightsOutBullet(
                  shooterUid,
                  shot.x,
                  shot.y,
                  shot.angle,
                  posMap,
                  roundBounds
                );
                trajectories[shooterUid] = {
                  startX: shot.x,
                  startY: shot.y,
                  endX: res.endX,
                  endY: res.endY,
                  hitUid: res.hitUid,
                };
                if (res.hitUid && !hits[res.hitUid]) {
                  hits[res.hitUid] = shooterUid;
                }
              });

              const shuffledOrder = shuffled(aliveEntries.map(([uid]) => uid));

              void syncMinigameRuntimeState(roomCode, {
                lightsPhase: 'reveal',
                lightsPhaseEndsAt: nowEpoch + 1250,
                lightsRevealOrder: shuffledOrder,
                lightsRevealIndex: 0,
                lightsHits: hits,
                lightsTrajectories: trajectories,
              }).finally(() => {
                roundActionLockRef.current = false;
              });
            }
          } else if (
            lPhase === 'reveal' &&
            phaseEnds > 0 &&
            nowEpoch >= phaseEnds
          ) {
            roundActionLockRef.current = true;
            const order = ms?.lightsRevealOrder ?? [];
            const curIdx = ms?.lightsRevealIndex ?? 0;

            if (curIdx + 1 < order.length) {
              void syncMinigameRuntimeState(roomCode, {
                lightsRevealIndex: curIdx + 1,
                lightsPhaseEndsAt: nowEpoch + 1250,
              }).finally(() => {
                roundActionLockRef.current = false;
              });
            } else {
              const hits = ms?.lightsHits ?? {};
              const hitUids = Object.keys(hits);
              const aliveAfter = entries.filter(
                ([uid, p]) => p.alive && !hits[uid]
              );

              if (aliveAfter.length <= 1 || expired || (ms?.lightsRoundNum ?? 1) >= 4) {
                const winnerId = aliveAfter.length === 1 ? aliveAfter[0][0] : null;
                void declareWinnerAuthoritative(
                  roomCode,
                  currentRoom,
                  winnerId
                ).finally(() => {
                  roundActionLockRef.current = false;
                });
              } else {
                const cleanHitsAndNext = async () => {
                  for (const hUid of hitUids) {
                    const rp = renderPlayersRef.current.get(hUid);
                    await eliminatePlayerAuthoritative(
                      roomCode,
                      currentRoom,
                      hUid,
                      rp?.x ?? players[hUid]?.x ?? 480,
                      rp?.y ?? players[hUid]?.y ?? 300
                    );
                  }
                  const nextRound = (ms?.lightsRoundNum ?? 1) + 1;
                  const nextBounds = getLightsOutBounds(nextRound);
                  for (const [sUid] of aliveAfter) {
                    const rp = renderPlayersRef.current.get(sUid);
                    if (rp) {
                      rp.x = Math.min(
                        nextBounds.maxX - PLAYER_RADIUS - 4,
                        Math.max(nextBounds.minX + PLAYER_RADIUS + 4, rp.x)
                      );
                      rp.y = Math.min(
                        nextBounds.maxY - PLAYER_RADIUS - 4,
                        Math.max(nextBounds.minY + PLAYER_RADIUS + 4, rp.y)
                      );
                      void syncLocalPlayerPosition(
                        roomCode,
                        sUid,
                        rp.x,
                        rp.y,
                        rp.facingX,
                        rp.facingY
                      );
                    }
                  }
                  await syncMinigameRuntimeState(roomCode, {
                    lightsPhase: 'recon',
                    lightsPhaseEndsAt: getServerNow() + 3400,
                    lightsShots: {},
                    lightsHits: {},
                    lightsTrajectories: {},
                    lightsRevealOrder: [],
                    lightsRevealIndex: 0,
                    lightsRoundNum: nextRound,
                  });
                };
                void cleanHitsAndNext().finally(() => {
                  roundActionLockRef.current = false;
                });
              }
            }
          }
        } else if (minigame === 'smash_brawl') {
          const ms = currentRoom.minigameState;
          const drops = [...(ms?.smashDrops ?? [])];
          const weapons = { ...(ms?.smashWeapons ?? {}) };
          const damage = { ...(ms?.smashDamage ?? {}) };
          const speedUntil = { ...(ms?.smashSpeedUntil ?? {}) };
          let smashStateDirty = false;

          if (
            drops.length < 4 &&
            nowEpoch - lastSmashDropSpawnAtRef.current >= 5200
          ) {
            lastSmashDropSpawnAtRef.current = nowEpoch;
            const kinds = ['hammer', 'bat', 'bomb', 'heal', 'speed'] as const;
            const pick = kinds[Math.floor(Math.random() * kinds.length)];
            drops.push({
              id: `drop_${nowEpoch}_${Math.random().toString(36).slice(2, 5)}`,
              kind: pick,
              x: Math.round(
                SMASH_STAGE_BOUNDS.minX +
                  60 +
                  Math.random() *
                    (SMASH_STAGE_BOUNDS.maxX - SMASH_STAGE_BOUNDS.minX - 120)
              ),
              y: Math.round(
                SMASH_STAGE_BOUNDS.minY +
                  55 +
                  Math.random() *
                    (SMASH_STAGE_BOUNDS.maxY - SMASH_STAGE_BOUNDS.minY - 110)
              ),
            });
            smashStateDirty = true;
          }

          for (const [uid, pState] of entries) {
            if (!pState.alive) continue;
            const rp = renderPlayersRef.current.get(uid);
            if (!rp) continue;

            for (let i = drops.length - 1; i >= 0; i--) {
              const dItem = drops[i];
              if (
                Math.hypot(rp.x - dItem.x, rp.y - dItem.y) <=
                PLAYER_RADIUS + 22
              ) {
                drops.splice(i, 1);
                smashStateDirty = true;
                if (dItem.kind === 'heal') {
                  damage[uid] = Math.max(0, (damage[uid] ?? 0) - 35);
                } else if (dItem.kind === 'speed') {
                  speedUntil[uid] = nowEpoch + 6000;
                } else {
                  weapons[uid] = {
                    kind: dItem.kind,
                    uses: dItem.kind === 'bomb' ? 1 : 3,
                  };
                }
                calloutsRef.current.push({
                  x: rp.x,
                  y: rp.y - 34,
                  text: `${SMASH_ITEM_META[dItem.kind].emoji} ${SMASH_ITEM_META[dItem.kind].label}`,
                  bgColor: SMASH_ITEM_META[dItem.kind].bg,
                  life: 0.9,
                  maxLife: 0.9,
                });
              }
            }
          }

          const pendingAtk = ms?.smashPendingAttack;
          let knockEvent = ms?.smashKnockbackEvent ?? null;
          if (pendingAtk && pendingAtk.at !== processedSmashAtkAtRef.current) {
            processedSmashAtkAtRef.current = pendingAtk.at;
            const wep = weapons[pendingAtk.uid];
            const isBomb = wep?.kind === 'bomb';
            const range = isBomb ? 115 : wep ? 96 : 78;
            const addDmg = isBomb
              ? 35
              : wep?.kind === 'hammer'
              ? 28
              : wep?.kind === 'bat'
              ? 22
              : 14;
            const baseKb = isBomb
              ? 640
              : wep?.kind === 'bat'
              ? 680
              : wep?.kind === 'hammer'
              ? 540
              : 330;

            const originX = isBomb
              ? pendingAtk.x + Math.cos(pendingAtk.angle) * 85
              : pendingAtk.x + Math.cos(pendingAtk.angle) * 26;
            const originY = isBomb
              ? pendingAtk.y + Math.sin(pendingAtk.angle) * 85
              : pendingAtk.y + Math.sin(pendingAtk.angle) * 26;

            // The network event has one target. Apply damage and impulse to the same player.
            const distanceFromHit = (id: string) => {
              const p = renderPlayersRef.current.get(id);
              return p ? Math.hypot(p.x - originX, p.y - originY) : Infinity;
            };
            for (const [targetUid, tState] of entries.slice().sort(([a], [b]) => distanceFromHit(a) - distanceFromHit(b))) {
              if (targetUid === pendingAtk.uid || !tState.alive ||
                    (smashRespawnGraceRef.current.get(targetUid) ?? 0) > nowEpoch) continue;
              const trp = renderPlayersRef.current.get(targetUid);
              if (!trp) continue;
              const dist = Math.hypot(trp.x - originX, trp.y - originY);
              if (dist <= range) {
                const newDmg = (damage[targetUid] ?? 0) + addDmg;
                damage[targetUid] = newDmg;
                const launchSpd = Math.min(1100, baseKb * (0.78 + newDmg / 95));
                const dirAng = Math.atan2(
                  trp.y - pendingAtk.y,
                  trp.x - pendingAtk.x
                );
                knockEvent = {
                  attackerUid: pendingAtk.uid,
                  targetUid,
                  vx: Math.round(Math.cos(dirAng) * launchSpd),
                  vy: Math.round(Math.sin(dirAng) * launchSpd),
                  x: Math.round(trp.x),
                  y: Math.round(trp.y),
                  label: `${wep ? SMASH_ITEM_META[wep.kind].emoji : '💥'} +${addDmg}%`,
                  at: nowEpoch,
                };
                smashStateDirty = true;
                break;
              }
            }

            if (wep) {
              if (wep.uses <= 1) {
                delete weapons[pendingAtk.uid];
              } else {
                weapons[pendingAtk.uid] = { ...wep, uses: wep.uses - 1 };
              }
              smashStateDirty = true;
            }
          }

          if (smashStateDirty) {
            void syncMinigameRuntimeState(roomCode, {
              smashDrops: drops,
              smashWeapons: weapons,
              smashDamage: damage,
              smashSpeedUntil: speedUntil,
              smashKnockbackEvent: knockEvent,
              smashPendingAttack: null,
            });
          }

          if (!roundActionLockRef.current) {
            for (const [uid, pState] of entries) {
              if (!pState.alive) continue;
              const graceUntil = smashRespawnGraceRef.current.get(uid) ?? 0;
              if (nowEpoch < graceUntil) continue;
              const rp = renderPlayersRef.current.get(uid);
              if (!rp) continue;
              if (
                rp.x < SMASH_STAGE_BOUNDS.minX - 18 ||
                rp.x > SMASH_STAGE_BOUNDS.maxX + 18 ||
                rp.y < SMASH_STAGE_BOUNDS.minY - 18 ||
                rp.y > SMASH_STAGE_BOUNDS.maxY + 18
              ) {
                roundActionLockRef.current = true;
                void handleSmashRingOutAuthoritative(
                  roomCode,
                  currentRoom,
                  uid,
                  rp.x,
                  rp.y
                ).finally(() => {
                  roundActionLockRef.current = false;
                });
                break;
              }
            }
          }

          if (
            currentRoom.roundEndsAt > 0 &&
            nowEpoch >= currentRoom.roundEndsAt &&
            !roundActionLockRef.current
          ) {
            roundActionLockRef.current = true;
            const stocks = ms?.smashStocks ?? {};
            const sorted = entries
              .filter(([, p]) => p.alive)
              .sort(([idA], [idB]) => {
                const sDiff = (stocks[idB] ?? 0) - (stocks[idA] ?? 0);
                if (sDiff !== 0) return sDiff;
                return (damage[idA] ?? 0) - (damage[idB] ?? 0);
              });
            const first = sorted[0]?.[0];
            const second = sorted[1]?.[0];
            const draw = first && second && (stocks[first] ?? 0) === (stocks[second] ?? 0)
              && (damage[first] ?? 0) === (damage[second] ?? 0);
            void declareWinnerAuthoritative(roomCode, currentRoom, draw ? null : first ?? null);
          }
        }
      }

      if (isPlaying && currentRoom.roundEndsAt > 0) {
        const remSec = (currentRoom.roundEndsAt - nowEpoch) / 1000;
        const ceilSec = Math.ceil(remSec);
        if (remSec > 0 && remSec <= 8 && ceilSec !== lastTickSecondRef.current) {
          lastTickSecondRef.current = ceilSec;
          if (minigame === 'hot_potato') {
            const urgency = Math.max(0, Math.min(1, (8 - remSec) / 8));
            soundFx.playFuseBeep(urgency);
            if (remSec <= 4) {
              soundFx.playCatHiss();
            }
          } else if (remSec <= 4) {
            soundFx.playTick(remSec <= 2);
          }
        }
        if (
          minigame === 'hot_potato' &&
          currentRoom.minigameState?.kamikazeCat?.mode === 'chasing' &&
          nowEpoch - lastMeowAtRef.current > 2400
        ) {
          lastMeowAtRef.current = nowEpoch;
          soundFx.playKamikazeMeow();
        }
      }

      // 4. Renderizado HTML5 Canvas 2D
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(ARENA_WIDTH * dpr);
        const targetH = Math.round(ARENA_HEIGHT * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(targetW / ARENA_WIDTH, targetH / ARENA_HEIGHT);

          if (!reducedMotion.matches && screenShakeRef.current > 0.2) {
            const sx = (Math.random() - 0.5) * screenShakeRef.current * 2;
            const sy = (Math.random() - 0.5) * screenShakeRef.current * 2;
            ctx.translate(sx, sy);
            screenShakeRef.current *= Math.pow(0.015, dt);
          } else {
            screenShakeRef.current = 0;
          }

          arenas[minigame].draw({
            ctx, room: currentRoom, now: nowEpoch, time: arenaTime,
            angle: bladeAngle, radius: blenderRadius, obstacles: activeObstacles,
            chaos: Boolean(activeChaos), splats: jamSplatsRef.current,
            paint: paintTilesRef.current, broken: brokenTilesRef.current,
          });

          const fuseRemainingSec =
            currentRoom.roundEndsAt > 0
              ? Math.max(0, (currentRoom.roundEndsAt - nowEpoch) / 1000)
              : undefined;
          const cooldownActive =
            nowEpoch - (currentRoom.bombTransferredAt ?? 0) < BOMB_COOLDOWN_MS;

          const sortedEntries = entries.sort(
            ([idA, a], [idB, b]) => {
              if (a.alive !== b.alive) return a.alive ? 1 : -1;
              const ya = renderPlayersRef.current.get(idA)?.y ?? a.y;
              const yb = renderPlayersRef.current.get(idB)?.y ?? b.y;
              return ya - yb;
            }
          );

          for (const [id, pState] of sortedEntries) {
            const rp = renderPlayersRef.current.get(id);
            drawPlushieCharacter(ctx, {
              x: rp?.x ?? pState.x,
              y: rp?.y ?? pState.y,
              color: pState.color,
              species: pState.species ?? 'raccoon',
              outfit: pState.outfit ?? 'punk_vest',
              accessory: pState.accessory ?? 'punk_cap',
              emote: pState.emote ?? 'rock',
              name: pState.name,
              isLocal: id === currentUid,
              isHost: id === currentRoom.hostId,
              isBomb: pState.isBomb,
              alive: pState.alive,
              facingX: rp?.facingX ?? 0,
              facingY: rp?.facingY ?? 1,
              speed: rp?.speed ?? 0,
              timeSec,
              fuseRemainingSec: pState.isBomb ? fuseRemainingSec : undefined,
              cooldownActive,
              turboAura: isTurboSpell,
            });
          }

          if (minigame === 'hot_potato' && isPlaying) {
            const cat = currentRoom.minigameState?.kamikazeCat;
            if (cat && cat.mode !== 'attached') {
              if (!isHost) {
                catRenderRef.current.x = lerp(
                  catRenderRef.current.x,
                  cat.x,
                  0.35
                );
                catRenderRef.current.y = lerp(
                  catRenderRef.current.y,
                  cat.y,
                  0.35
                );
              }
              drawKamikazeCat(
                ctx,
                catRenderRef.current.x,
                catRenderRef.current.y,
                timeSec,
                cat.mode,
                fuseRemainingSec
              );
            }
          }

          updateAndDrawEffects(
            ctx,
            dt,
            particlesRef.current,
            calloutsRef.current
          );

          if (minigame === 'smash_brawl' && isPlaying) {
            drawSmashHudBadges(
              ctx,
              players,
              currentRoom.minigameState?.smashStocks ?? {},
              currentRoom.minigameState?.smashDamage ?? {},
              currentRoom.minigameState?.smashWeapons ?? {}
            );
          }

          if (minigame === 'lights_out' && isPlaying && !isCountingDown) {
            const ms = currentRoom.minigameState;
            const lPhase = ms?.lightsPhase ?? 'recon';
            const myRp = renderPlayersRef.current.get(currentUid);
            const myAlive = Boolean(players[currentUid]?.alive);
            const hasShot = Boolean(ms?.lightsShots?.[currentUid]);

            let spotlightTarget: {
              x: number;
              y: number;
              name: string;
              wasHit: boolean;
            } | null = null;
            let trajectoriesToShow: BulletTrajectory[] = [];

            if (lPhase === 'reveal') {
              const order = ms?.lightsRevealOrder ?? [];
              const idx = ms?.lightsRevealIndex ?? 0;
              const targetUid = order[idx];
              if (targetUid && players[targetUid]) {
                const trp = renderPlayersRef.current.get(targetUid);
                spotlightTarget = {
                  x: trp?.x ?? players[targetUid].x,
                  y: trp?.y ?? players[targetUid].y,
                  name: players[targetUid].name,
                  wasHit: Boolean(ms?.lightsHits?.[targetUid]),
                };
              }
              const allTraj = ms?.lightsTrajectories ?? {};
              trajectoriesToShow = order
                .slice(0, idx + 1)
                .map((uid) => allTraj[uid])
                .filter((t): t is BulletTrajectory => Boolean(t));
            }

            drawLightsOutOverlay(
              ctx,
              lPhase,
              myRp ? { x: myRp.x, y: myRp.y } : null,
              myAlive,
              hasShot,
              ms?.lightsRoundNum ?? 1,
              spotlightTarget,
              trajectoriesToShow,
              timeSec
            );
          }

          // Conteo regresivo 3 - 2 - 1 - ¡CAOS! al iniciar cualquier minijuego
          if (isPlaying && countdownEnds > 0) {
            const rawRemMs = countdownEnds - nowEpoch;
            const remMs = rawRemMs > 5000 ? 3000 : rawRemMs;
            if (remMs > 0) {
              const secNum = Math.min(3, Math.max(1, Math.ceil(remMs / 1000)));
              if (secNum !== lastCountdownSecRef.current) {
                lastCountdownSecRef.current = secNum;
                soundFx.playTick(secNum === 1);
              }
              const subProgress = (remMs % 1000) / 1000;
              const popScale = 1 + subProgress * 0.35;
              ctx.save();
              ctx.fillStyle = 'rgba(30, 27, 36, 0.42)';
              ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
              ctx.translate(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
              ctx.scale(popScale, popScale);
              ctx.font = '900 112px "Luckiest Guy", "Fredoka", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.lineWidth = 14;
              ctx.strokeStyle = '#1E1B24';
              ctx.strokeText(`${secNum}`, 0, 0);
              ctx.fillStyle =
                secNum === 3
                  ? '#FFCF48'
                  : secNum === 2
                  ? '#FF6B8B'
                  : '#C5F846';
              ctx.fillText(`${secNum}`, 0, 0);
              ctx.restore();
            } else if (remMs > -650) {
              if (lastCountdownSecRef.current !== 0) {
                lastCountdownSecRef.current = 0;
                soundFx.playMoxterSpell();
              }
              ctx.save();
              ctx.translate(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
              ctx.font = '900 84px "Luckiest Guy", "Fredoka", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.lineWidth = 12;
              ctx.strokeStyle = '#1E1B24';
              ctx.strokeText('¡CAOS!', 0, 0);
              ctx.fillStyle = '#C5F846';
              ctx.fillText('¡CAOS!', 0, 0);
              ctx.restore();
            }
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [roomCode, currentUid]);

  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joystickOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joystickOriginRef.current) return;
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handleJoystickPointerUp = () => {
    joystickOriginRef.current = null;
    joystickVecRef.current = { x: 0, y: 0 };
    setJoystickKnob({ x: 0, y: 0 });
  };

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    if (!joystickOriginRef.current) return;
    const maxRadius = 38;
    const dx = clientX - joystickOriginRef.current.x;
    const dy = clientY - joystickOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = dist < 5 ? 0 : Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setJoystickKnob({ x: kx, y: ky });
    joystickVecRef.current = {
      x: kx / maxRadius,
      y: ky / maxRadius,
    };
  };

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const rp = renderPlayersRef.current.get(currentUid);
    if (!canvas || !rp) return;
    const rect = canvas.getBoundingClientRect();
    const point = aimPoint(e.clientX - rect.left, e.clientY - rect.top,
      rect.width, rect.height, ARENA_WIDTH, ARENA_HEIGHT);
    if (!point) return false;
    blindAimAngleRef.current = Math.atan2(point.y - rp.y, point.x - rp.x);
    return true;
  };

  return (
    <div className="relative w-full max-w-[1040px] mx-auto select-none flex items-center justify-center">
      <div className="cartoon-card p-2 sm:p-2.5 bg-[#A84CF5] shadow-portal w-full">
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onClick={event => {
            if (handleCanvasPointerMove(event)) handlePrimaryAction();
          }}
          className="w-full max-h-[calc(100vh-145px)] aspect-[16/10] object-contain rounded-2xl block bg-[#FFF8EE] mx-auto cursor-crosshair"
        />
      </div>

      {showTouchControls &&
        room.minigame === 'smash_brawl' &&
        room.players?.[currentUid]?.alive && (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="fixed sm:absolute bottom-8 right-8 z-30 w-20 h-20 rounded-full bg-[#FF9F68] text-ink border-4 border-ink shadow-cartoon font-extrabold text-xs flex flex-col items-center justify-center active:scale-90"
          >
            <span className="text-2xl">🥊</span>
            GOLPEAR
          </button>
        )}

      {showTouchControls &&
        room.minigame === 'hot_potato' &&
        room.players?.[currentUid]?.alive &&
        room.players?.[currentUid]?.isBomb && (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="fixed sm:absolute bottom-8 right-8 z-30 w-20 h-20 rounded-full bg-[#FF2A55] text-white border-4 border-ink shadow-cartoon font-extrabold text-xs flex flex-col items-center justify-center active:scale-90"
          >
            <span className="text-2xl">🐱</span>
            LANZAR
          </button>
        )}

      {showTouchControls &&
        room.minigame === 'lights_out' &&
        room.minigameState?.lightsPhase === 'darkness' &&
        room.players?.[currentUid]?.alive &&
        !room.minigameState?.lightsShots?.[currentUid] && (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="fixed sm:absolute bottom-8 right-8 z-30 w-20 h-20 rounded-full bg-[#FF2A55] text-white border-4 border-ink shadow-cartoon font-extrabold text-xs flex flex-col items-center justify-center active:scale-90"
          >
            <span className="text-2xl">🔫</span>
            DISPARAR
          </button>
        )}

      {showTouchControls && (
        <div
          onPointerDown={handleJoystickPointerDown}
          onPointerMove={handleJoystickPointerMove}
          onPointerUp={handleJoystickPointerUp}
          onPointerCancel={handleJoystickPointerUp}
          onLostPointerCapture={handleJoystickPointerUp}
          className="fixed sm:absolute bottom-6 left-6 z-30 w-28 h-28 rounded-full bg-white/85 backdrop-blur-sm border-4 border-ink shadow-cartoon flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          aria-label="Joystick táctil"
        >
          <div
            style={{
              transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)`,
            }}
            className="w-12 h-12 rounded-full bg-[#A84CF5] border-[3px] border-ink shadow-cartoon-sm pointer-events-none"
          />
        </div>
      )}
    </div>
  );
};
