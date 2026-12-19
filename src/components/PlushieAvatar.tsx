import React, { useEffect, useRef } from 'react';
import type {
  AccessoryId,
  EmoteId,
  OutfitId,
  PlushieSpecies,
} from '../types/game';
import { drawPlushieCharacter } from '../game/cartoonRenderer';

interface PlushieAvatarProps {
  color: string;
  species?: PlushieSpecies;
  outfit?: OutfitId;
  accessory?: AccessoryId;
  emote?: EmoteId;
  isHost?: boolean;
  isBomb?: boolean;
  size?: number;
  animate?: boolean;
  flipX?: boolean;
}

/**
 * Renderiza el personaje antropomórfico completo (de pies a cabeza, con ropa,
 * accesorios, zapatillas impares y pose de escenario) sobre los podios de circo.
 */
export const PlushieAvatar: React.FC<PlushieAvatarProps> = ({
  color,
  species = 'raccoon',
  outfit = 'punk_vest',
  accessory = 'punk_cap',
  emote = 'rock',
  isHost = false,
  isBomb = false,
  size = 160,
  animate = true,
  flipX = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let lastFrame = -Infinity;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (animate && now - lastFrame < 1000 / 30 - 1) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastFrame = now;
      const dpr = Math.round(size * Math.min(window.devicePixelRatio || 1, 2)) / size;
      if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, size, size);

        if (flipX) {
          ctx.translate(size, 0);
          ctx.scale(-1, 1);
        }

        const t = animate ? now / 1000 : 0.5;
        drawPlushieCharacter(ctx, {
          x: size / 2,
          y: size * 0.56,
          radius: size * 0.255,
          color,
          species,
          outfit,
          accessory,
          emote,
          isHost,
          isBomb,
          alive: true,
          podiumPose: true,
          timeSec: t,
        });

        ctx.restore();
      }

      if (animate) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    color,
    species,
    outfit,
    accessory,
    emote,
    isHost,
    isBomb,
    size,
    animate,
    flipX,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block mx-auto select-none pointer-events-none"
    />
  );
};
