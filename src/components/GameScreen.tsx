import { arenas } from '../game/arenaRegistry';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bomb,
  Crown,
  Gamepad2,
  LogOut,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { MINIGAME_CATALOG, type RoomData } from '../types/game';
import {
  getServerNow,
  triggerMoxterChaosAuthoritative,
} from '../firebase/roomService';
import { HotPotatoCanvas } from '../game/HotPotatoCanvas';
import { MOXTER_VICTORY_QUOTES } from '../game/moxterLore';
import { soundFx } from '../game/soundEffects';
import { musicManager } from '../game/musicManager';
import { FullscreenButton } from './FullscreenButton';
import { VolumeControlPanel } from './VolumeControlPanel';
import { PlushieAvatar } from './PlushieAvatar';

interface GameScreenProps {
  roomCode: string;
  room: RoomData;
  currentUid: string;
  lastRewardSummary?: string | null;
  onReturnToLobby: () => Promise<void>;
  onPlayAgain: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  roomCode,
  room,
  currentUid,
  lastRewardSummary,
  onReturnToLobby,
  onPlayAgain,
  onLeaveRoom,
}) => {
  const [muted, setMuted] = useState(
    () => musicManager.isMuted() || soundFx.muted
  );
  const [musicMuted, setMusicMuted] = useState(() => musicManager.isMuted());
  const [showMixer, setShowMixer] = useState(false);
  const [touchJoystick, setTouchJoystick] = useState(() =>
    typeof window !== 'undefined'
      ? 'ontouchstart' in window || navigator.maxTouchPoints > 0
      : false
  );
  const [nowMs, setNowMs] = useState<number>(Date.now());

  const isHost = room.hostId === currentUid;
  const players = room.players ?? {};
  const me = players[currentUid];
  const aliveList = Object.entries(players).filter(([, p]) => p.alive);
  const bombEntry = Object.entries(players).find(([, p]) => p.alive && p.isBomb);
  const activeMinigame =
    MINIGAME_CATALOG.find((g) => g.id === (room.minigame ?? 'hot_potato')) ??
    MINIGAME_CATALOG[0];

  useEffect(() => {
    if (room.status !== 'playing') return;
    const interval = setInterval(() => setNowMs(getServerNow()), 100);
    return () => clearInterval(interval);
  }, [room.status]);

  const lights = activeMinigame.id === 'lights_out' ? room.minigameState : null;
  const end = lights?.lightsPhaseEndsAt ?? room.roundEndsAt;
  const remainingSec = Math.max(0, (end - Math.max(nowMs, room.countdownEndsAt ?? 0)) / 1000);
  const hint = lights?.lightsPhase === 'darkness' && lights.lightsShots?.[currentUid]
    ? '¡Disparo listo! Espera la revelación' + ' · ' + (lights.lightsRoundNum ?? 1) + '/4'
    : arenas[activeMinigame.id].hint(room);

  useEffect(() => {
    return () => {
      musicManager.setSpeed(1.0);
      musicManager.setDucking(1.0);
    };
  }, []);

  useEffect(() => {
    if (room.status === 'round_end') {
      musicManager.setSpeed(1.0);
      musicManager.setDucking(1.0);
      soundFx.playVictoryFanfare();
    }
  }, [room.status]);

  const toggleMute = () => {
    const next = !muted;
    musicManager.setMuted(next);
    soundFx.setMuted(next);
    setMuted(next);
    setMusicMuted(next);
  };

  const toggleMusic = () => {
    const next = !musicMuted;
    musicManager.setMuted(next);
    soundFx.setMusicMuted(next);
    setMusicMuted(next);
  };

  const handleManualMoxterSnap = () => {
    if (!isHost || room.status !== 'playing') return;
    void triggerMoxterChaosAuthoritative(roomCode, room);
  };

  const activeChaos =
    room.moxterChaos && nowMs < room.moxterChaos.expiresAt
      ? room.moxterChaos
      : null;

  const winner = room.winnerId ? players[room.winnerId] : null;
  const sortedScoreboard = Object.entries(players).sort(
    ([, a], [, b]) => (b.score ?? 0) - (a.score ?? 0)
  );

  const victoryQuote = useMemo(
    () =>
      MOXTER_VICTORY_QUOTES[
        Math.floor(Math.random() * MOXTER_VICTORY_QUOTES.length)
      ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room.status]
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-3 sm:px-6 py-4">
      {/* HUD Superior */}
      <div className="w-full max-w-[980px] mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 rounded-2xl bg-[#FFCF48] text-ink border-[3px] border-ink font-extrabold text-sm shadow-cartoon-sm">
            PORTAL: {roomCode}
          </span>
          <span className="px-3.5 py-1.5 rounded-2xl bg-white text-ink border-[3px] border-ink font-extrabold text-sm shadow-cartoon-sm">
            🧸 Vivos: {aliveList.length}/{Object.keys(players).length}
          </span>
        </div>

        {room.status === 'playing' && (
          <div
            className={`px-4 py-1.5 rounded-2xl border-[3px] border-ink font-extrabold text-sm sm:text-base shadow-cartoon-sm flex items-center gap-2 transition ${
              me?.isBomb && me?.alive
                ? 'bg-[#FF2A55] text-white animate-bounce'
                : 'bg-white text-ink'
            }`}
          >
            <span className="text-lg">{activeMinigame.emoji}</span>
            {room.minigame === 'hot_potato' ? (
              me?.alive === false ? (
                <span>👻 ¡El Gato Kamikaze te hizo mermelada!</span>
              ) : me?.isBomb ? (
                <span>¡¡SE AFERRÓ EL GATO KAMIKAZE!! ¡CLIC o ESPACIO para lanzarlo!</span>
              ) : bombEntry ? (
                <span>¡Huye del Gato Kamikaze de {bombEntry[1].name}!</span>
              ) : (
                <span>🐱 ¡El Gato Kamikaze está persiguiendo a alguien!</span>
              )
            ) : (
              <span>
                {me?.alive === false
                  ? '👻 ¡Eliminado! Esperando sobrevivientes...'
                  : hint}
              </span>
            )}
            <span
              className={`ml-1 px-2.5 py-0.5 rounded-xl border-2 border-ink text-sm ${
                remainingSec <= 3.5
                  ? 'bg-[#C5F846] text-ink'
                  : 'bg-[#FFF5E4] text-ink'
              }`}
            >
              {remainingSec.toFixed(1)}s
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <FullscreenButton showLabel />
          {isHost && room.status === 'playing' && (
            <button
              type="button"
              onClick={handleManualMoxterSnap}
              title="Provocar un hechizo caótico de Moxter ahora mismo"
              className="cartoon-btn px-3 py-2 bg-[#C5F846] hover:bg-[#d5ff6b] text-ink text-xs flex items-center gap-1"
            >
              <Wand2 className="w-4 h-4" />
              <span className="hidden md:inline">¡Chasquido Moxter!</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTouchJoystick((v) => !v)}
            title="Mostrar/ocultar joystick táctil"
            className={`cartoon-btn p-2 text-xs text-ink flex items-center gap-1 ${
              touchJoystick ? 'bg-[#8CE0C5]' : 'bg-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMixer((v) => !v)}
              title="Ajustar volumen de música y efectos"
              className="cartoon-btn px-2.5 py-2 bg-[#FFCF48] text-ink text-xs flex items-center gap-1"
            >
              🎚️
            </button>
            {showMixer && (
              <div className="absolute right-0 top-12 z-50">
                <VolumeControlPanel compact />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleMusic}
            title={musicMuted ? 'Activar música' : 'Silenciar música'}
            className={`cartoon-btn p-2 text-xs font-extrabold ${
              musicMuted ? 'bg-[#FFE3E8] text-[#D90429]' : 'bg-[#FFCF48] text-ink'
            }`}
          >
            {musicMuted ? '🔇🎵' : '🎵'}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? 'Activar sonido' : 'Silenciar todo'}
            className="cartoon-btn p-2 bg-white text-ink"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#D90429]" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void onLeaveRoom()}
            className="cartoon-btn px-3 py-2 bg-[#FFE3E8] hover:bg-[#ffc9d3] text-ink text-xs flex items-center gap-1"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Banner de Hechizo Activo de Moxter — The Dealer */}
      {activeChaos && room.status === 'playing' && (
        <div className="w-full max-w-[980px] mb-2.5 rounded-2xl bg-[#3A1F3D] border-[3px] border-[#C5F846] px-4 py-2 text-white shadow-cartoon-sm flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <img
            src="/moxter-character.png"
            alt="Moxter"
            className="w-11 h-11 rounded-xl object-cover object-top bg-[#5A189A] border-2 border-[#FFCF48] shrink-0"
          />
          <div className="min-w-0">
            <span className="text-xs font-extrabold uppercase text-[#C5F846] mr-2">
              ✨ {activeChaos.title}:
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#FFF7EC]">
              {activeChaos.quote}
            </span>
          </div>
        </div>
      )}

      {/* Lienzo del Motor 2D */}
      <div className="relative w-full">
        <HotPotatoCanvas
          roomCode={roomCode}
          room={room}
          currentUid={currentUid}
          showTouchControls={touchJoystick && room.status === 'playing'}
        />

        {/* Modal de Resultados con Comentario Sarcástico de Moxter */}
        {room.status === 'round_end' && (
          <div className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="cartoon-card w-full max-w-lg p-6 sm:p-7 text-center">
              <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#C5F846] border-2 border-ink text-xs font-extrabold uppercase mb-2">
                <Trophy className="w-4 h-4" />
                ¡Veredicto del Dealer!
              </div>

              {winner ? (
                <>
                  <h2 className="text-3xl font-extrabold text-ink">
                    ¡Ganó {winner.name}! 🎉
                  </h2>
                  <div className="my-1">
                    <PlushieAvatar
                      color={winner.color}
                      species={winner.species ?? 'raccoon'}
                      outfit={winner.outfit ?? 'punk_vest'}
                      accessory={winner.accessory ?? 'punk_cap'}
                      emote={winner.emote ?? 'cheer'}
                      isHost={true}
                      size={145}
                    />
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-extrabold text-[#FF2A55] mt-2 mb-2">
                    ¡Empate! Nadie se lleva el punto.
                  </h2>
                </>
              )}

              {/* Frase de Moxter */}
              <div className="mb-3 p-3 rounded-2xl bg-[#3A1F3D] text-[#FFF7EC] border-2 border-ink text-xs font-bold flex items-center gap-2.5 text-left">
                <img
                  src="/moxter-character.png"
                  alt="Moxter"
                  className="w-11 h-11 rounded-xl object-cover object-top bg-[#5A189A] border-2 border-[#C5F846] shrink-0"
                />
                <span>{victoryQuote}</span>
              </div>

              {lastRewardSummary && (
                <div className="mb-3 px-3.5 py-2 rounded-2xl bg-[#C5F846] border-2 border-ink text-xs font-extrabold text-ink">
                  🎁 Progreso para tu Guarida: {lastRewardSummary}
                </div>
              )}

              <div className="bg-white border-[3px] border-ink rounded-2xl p-3 text-left mb-5 max-h-44 overflow-y-auto space-y-2">
                <div className="text-xs font-extrabold uppercase text-ink/70 px-1">
                  Fichas Ganadas en la Mesa de Moxter
                </div>
                {sortedScoreboard.map(([uid, p], idx) => (
                  <div
                    key={uid}
                    className="flex items-center justify-between bg-[#FFF8EE] border-2 border-ink rounded-xl px-3 py-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs w-5">
                        #{idx + 1}
                      </span>
                      <span
                        style={{ backgroundColor: p.color }}
                        className="w-3.5 h-3.5 rounded-full border-2 border-ink"
                      />
                      <span className="font-extrabold text-sm">{p.name}</span>
                      {uid === room.winnerId && (
                        <Crown className="w-4 h-4 text-[#F4A261]" />
                      )}
                    </div>
                    <span className="font-extrabold text-sm bg-[#FFCF48] px-2.5 py-0.5 rounded-lg border-2 border-ink">
                      {p.score ?? 0} pts
                    </span>
                  </div>
                ))}
              </div>

              {isHost ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => void onReturnToLobby()}
                    className="cartoon-btn py-3 px-4 bg-[#E9D5FF] hover:bg-[#dcbdff] text-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Volver al Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => void onPlayAgain()}
                    className="ticket-btn py-3 px-4 text-lg flex items-center justify-center gap-2"
                  >
                    <Bomb className="w-4 h-4" />
                    ¡Otra Ronda!
                  </button>
                </div>
              ) : (
                <div className="py-3 px-4 rounded-2xl bg-[#F3E8FF] border-2 border-ink text-xs font-extrabold">
                  ⏳ Esperando la decisión del Host y Moxter...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-xs font-bold text-[#E9D5FF]/80 text-center">
        <b>{activeMinigame.name}</b> · Muévete con WASD, flechas o joystick.
            {['red_light', 'zero_safety'].includes(activeMinigame.id) && ' Al agotarse el tiempo gana quien llegue más lejos.' }
            {activeMinigame.id === 'lights_out' && ' Tienes un disparo por ronda. Si sobreviven varios tras cuatro rondas, hay empate.'}
            {activeMinigame.id === 'hot_potato' && ' La mecha no se reinicia al lanzar. Si queda suelto, explota junto al más cercano.'}
            {['blender', 'falling_floor'].includes(activeMinigame.id) && ' Si sobreviven varios al final, hay empate.'}
      </p>
    </div>
  );
};
