import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Crown,
  Flag,
  Gift,
  Lock,
  LogOut,
  MicOff,
  Shirt,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  MINIGAME_CATALOG,
  type MinigameId,
  type RoomData,
} from '../types/game';
import { FullscreenButton } from './FullscreenButton';
import {
  ARTIFACT_CATALOG,
  isItemWagerable,
  MATCH_MODE_LIST,
  type InventoryEntry,
  type PartyMatchMode,
  type PersistentUserProfile,
  type WagerEntry,
} from '../types/social';
import { MOXTER_LOBBY_QUOTES } from '../game/moxterLore';
import { musicManager } from '../game/musicManager';
import { PlushieAvatar } from './PlushieAvatar';
import {
  CircusPodium,
  MoxterLogoBadge,
  StageHeaderBanner,
  TheaterStageContainer,
} from './StageDecor';

interface LobbyViewProps {
  roomCode: string;
  room: RoomData;
  currentUid: string;
  userProfile: PersistentUserProfile;
  onStartGame: () => Promise<void>;
  onAddBot: () => Promise<void>;
  onRemoveBot: (botId: string) => Promise<void>;
  onToggleReady: (ready: boolean) => Promise<void>;
  onOpenCustomizer: () => void;
  onSelectMinigame: (minigame: MinigameId) => Promise<void>;
  onSelectMatchMode: (mode: PartyMatchMode) => Promise<void>;
  onSetWager: (wager: WagerEntry | null) => Promise<void>;
  onToggleMutePlayer: (targetUid: string) => void;
  onReportOrBlockPlayer: (targetUid: string, targetName: string) => void;
  onToggleMoxterMagic: (enabled: boolean) => Promise<void>;
  onLeaveRoom: () => Promise<void>;
  busy: boolean;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomCode,
  room,
  currentUid,
  userProfile,
  onStartGame,
  onAddBot,
  onRemoveBot,
  onToggleReady,
  onOpenCustomizer,
  onSelectMinigame,
  onSelectMatchMode,
  onSetWager,
  onToggleMutePlayer,
  onReportOrBlockPlayer,
  onToggleMoxterMagic,
  onLeaveRoom,
  busy,
}) => {
  const [copied, setCopied] = useState(false);
  const [showWagerModal, setShowWagerModal] = useState(false);
  const [showModeModal, setShowModeModal] = useState(false);
  const [showMinigameModal, setShowMinigameModal] = useState(false);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);

  useEffect(() => {
    musicManager.setSpeed(1.0);
    musicManager.setDucking(1.0);
    musicManager.play('/menu-theme.mp3');
  }, []);

  const activeMinigame =
    MINIGAME_CATALOG.find((g) => g.id === (room.minigame ?? 'hot_potato')) ??
    MINIGAME_CATALOG[0];

  const isHost = room.hostId === currentUid;
  const playerEntries = Object.entries(room.players ?? {});
  const playerCount = playerEntries.length;
  const moxterMagicOn = room.moxterMagicEnabled !== false;
  const myPlayer = room.players?.[currentUid];
  const myReady = myPlayer?.ready !== false;

  const activeMode =
    MATCH_MODE_LIST.find((m) => m.id === (room.matchMode ?? 'ffa')) ??
    MATCH_MODE_LIST[0];

  const wagersList = Object.values(room.wagers ?? {});
  const myWager = room.wagers?.[currentUid] ?? null;
  const mutedSet = new Set(userProfile.mutedUids ?? []);

  const totalSlots = Math.max(4, playerCount);
  const slots = Array.from({ length: totalSlots }, (_, idx) => {
    return playerEntries[idx] ?? null;
  });

  const dealerQuote = useMemo(
    () => MOXTER_LOBBY_QUOTES[playerCount % MOXTER_LOBBY_QUOTES.length],
    [playerCount]
  );

  const handleCopyInvite = async () => {
    const inviteUrl = `${window.location.origin}/?room=${roomCode}`;
    const shareMsg = `¡Entra a mi sala de MOXTER PARTY! 🦌🧨\nModalidad: ${activeMode.label} (${activeMode.participants})\nLink directo: ${inviteUrl}\nCódigo: ${roomCode}`;
    try {
      await navigator.clipboard.writeText(shareMsg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(inviteUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        setCopied(false);
      }
    }
  };

  const handlePickWagerItem = async (entry: InventoryEntry) => {
    if (!isItemWagerable(entry) || !myPlayer) return;
    await onSetWager({
      uid: currentUid,
      playerName: myPlayer.name,
      instanceId: entry.instanceId,
      catalogId: entry.catalogId,
    });
  };

  return (
    <TheaterStageContainer showMoxterBalcony>
      {/* Cabecera Superior */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <MoxterLogoBadge />
          <FullscreenButton />
          <button
            type="button"
            onClick={() => void onLeaveRoom()}
            title="Salir de la sala"
            className="cartoon-btn px-3 py-2 bg-[#FFE3E8] hover:bg-[#ffc9d3] text-ink text-xs flex items-center gap-1"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>

        <div className="flex flex-col items-center mx-auto">
          <StageHeaderBanner
            title={room.isPublicSummon ? 'CONVOCATORIA' : 'SALA DE FIESTA'}
          />
          <div className="-mt-2 px-4 py-1.5 rounded-b-2xl bg-[#3A1F3D]/95 border-x-[3px] border-b-[3px] border-ink text-white flex items-center gap-2.5 max-w-md shadow-cartoon-sm">
            <img
              src="/moxter-character.png"
              alt="Moxter"
              className="w-10 h-10 rounded-xl object-cover object-top bg-[#5A189A] border-2 border-[#FFCF48] shrink-0"
            />
            <p className="text-[11px] sm:text-xs font-bold text-[#FFF7EC] leading-tight line-clamp-2">
              🃏 {dealerQuote}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyInvite()}
          title="Haz clic para copiar el código de sala"
          className="px-4 sm:px-5 py-2.5 rounded-2xl bg-[#F7E5CA] hover:bg-[#fff0d9] border-[3.5px] border-ink shadow-cartoon-sm flex items-center gap-2 transition active:translate-y-0.5"
        >
          <span className="text-[#FFCF48] text-lg drop-shadow-[0_1.5px_0_#1E1B24]">
            ★
          </span>
          <span className="font-display text-xl sm:text-2xl text-[#3B1D0A] tracking-wider pt-0.5">
            {copied ? '¡COPIADO!' : `CÓDIGO: ${roomCode}`}
          </span>
          <span className="text-[#FFCF48] text-lg drop-shadow-[0_1.5px_0_#1E1B24]">
            ★
          </span>
        </button>
      </div>

      {moderationNotice && (
        <div className="mx-auto mt-2 px-4 py-1.5 rounded-full bg-[#FFF3CD] border-2 border-ink text-xs font-extrabold text-ink">
          🛡️ {moderationNotice}
        </div>
      )}

      {/* Escenario Central: Fila de Podios de Circo */}
      <div className="my-auto py-3">
        <div
          className={`grid gap-4 sm:gap-5 items-end ${
            totalSlots <= 4
              ? 'grid-cols-2 lg:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
          }`}
        >
          {slots.map((entry, idx) => {
            if (!entry) {
              return (
                <div
                  key={`empty_${idx}`}
                  className="flex flex-col items-center justify-end"
                >
                  <div className="h-[178px] flex flex-col items-center justify-center">
                    {isHost && playerCount < activeMode.maxPlayers ? (
                      <button
                        type="button"
                        onClick={() => void onAddBot()}
                        className="cartoon-btn px-3.5 py-2.5 bg-[#E9D5FF]/90 hover:bg-[#E9D5FF] text-ink text-xs flex flex-col items-center gap-1"
                      >
                        <Bot className="w-6 h-6 text-[#6D28D9]" />
                        <span>+ Invocar Bot</span>
                      </button>
                    ) : (
                      <div className="w-20 h-28 rounded-full border-3 border-dashed border-white/35 flex items-center justify-center text-white/50 text-xs font-extrabold">
                        Libre
                      </div>
                    )}
                  </div>

                  <CircusPodium size="md" />

                  <div className="-mt-2 z-20 px-3.5 py-1 rounded-xl bg-[#EAD2B3] border-[2.5px] border-ink font-extrabold text-xs text-ink/70 shadow-cartoon-sm">
                    ★ JUGADOR {idx + 1} ★
                  </div>
                  <div className="mt-1.5 px-4 py-1 rounded-full bg-[#DFB8F4] border-[2.5px] border-ink font-extrabold text-xs text-ink tracking-wider uppercase shadow-cartoon-sm">
                    ⪧ ESPERANDO ⪦
                  </div>
                </div>
              );
            }

            const [uid, p] = entry;
            const playerIsHost = uid === room.hostId;
            const isMe = uid === currentUid;
            const isReady = p.ready !== false;
            const isMuted = mutedSet.has(uid);
            const playerWager = room.wagers?.[uid];

            // Etiqueta de equipo si es 2v2 / 3v3 / 4v4
            const showTeamTag =
              room.matchMode === '2v2' ||
              room.matchMode === '3v3' ||
              room.matchMode === '4v4';
            const teamLabel = idx % 2 === 0 ? 'EQUIPO A' : 'EQUIPO B';

            return (
              <div
                key={uid}
                className="relative flex flex-col items-center justify-end"
              >
                <div className="mb-1 flex flex-wrap items-center justify-center gap-1 z-20">
                  {playerIsHost && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFCF48] border-2 border-ink text-[10px] font-extrabold text-ink shadow-cartoon-sm">
                      <Crown className="w-3 h-3" />
                      HOST
                    </span>
                  )}

                  {showTeamTag && (
                    <span
                      className={`px-2 py-0.5 rounded-full border-2 border-ink text-[10px] font-extrabold shadow-cartoon-sm ${
                        idx % 2 === 0
                          ? 'bg-[#C5F846] text-ink'
                          : 'bg-[#FF85A1] text-ink'
                      }`}
                    >
                      {teamLabel}
                    </span>
                  )}

                  {playerWager && (
                    <span
                      title={`Apostó: ${ARTIFACT_CATALOG[playerWager.catalogId].name}`}
                      className="px-2 py-0.5 rounded-full bg-[#FFF7EC] border-2 border-ink text-[11px] font-extrabold shadow-cartoon-sm"
                    >
                      🎁 {ARTIFACT_CATALOG[playerWager.catalogId].emoji}
                    </span>
                  )}

                  {isMe && (
                    <button
                      type="button"
                      onClick={onOpenCustomizer}
                      title="Personalizar tu personaje"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5B8F4] hover:bg-[#f0d3fa] border-2 border-ink text-[10px] font-extrabold text-ink shadow-cartoon-sm"
                    >
                      <Shirt className="w-3 h-3" />
                      Vestidor
                    </button>
                  )}

                  {/* Moderación Social (Silenciar / Denunciar-Bloquear) para desconocidos */}
                  {!isMe && !p.isBot && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleMutePlayer(uid);
                          setModerationNotice(
                            isMuted
                              ? ` Audio/gestos de ${p.name} reactivados.`
                              : ` Silenciaste a ${p.name}.`
                          );
                        }}
                        title={isMuted ? 'Quitar silencio' : 'Silenciar jugador'}
                        className={`p-1 rounded-full border-2 border-ink text-ink ${
                          isMuted ? 'bg-[#FFE3E8]' : 'bg-white'
                        }`}
                      >
                        {isMuted ? (
                          <MicOff className="w-3 h-3 text-[#D90429]" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onReportOrBlockPlayer(uid, p.name);
                          setModerationNotice(
                            `Reporte enviado y jugador ${p.name} bloqueado localmente.`
                          );
                        }}
                        title="Bloquear / Denunciar jugador"
                        className="p-1 rounded-full bg-[#FFE3E8] border-2 border-ink text-[#9B001C]"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    </>
                  )}

                  {isHost && p.isBot && (
                    <button
                      type="button"
                      onClick={() => void onRemoveBot(uid)}
                      title="Quitar bot"
                      className="p-1 rounded-full bg-[#FFE3E8] hover:bg-[#FF6B8B] hover:text-white border-2 border-ink text-ink transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="-mb-6 relative z-20">
                  <PlushieAvatar
                    color={p.color}
                    species={p.species ?? 'raccoon'}
                    outfit={p.outfit ?? 'punk_vest'}
                    accessory={p.accessory ?? 'punk_cap'}
                    emote={p.emote ?? 'rock'}
                    isHost={playerIsHost}
                    size={182}
                  />
                </div>

                <CircusPodium size="md" highlighted={isMe} />

                <div className="-mt-2 z-20 px-3.5 py-1 rounded-xl bg-[#FFE07D] border-[2.5px] border-ink font-extrabold text-xs sm:text-sm text-[#3B1D0A] shadow-cartoon-sm max-w-[180px] truncate">
                  ★ {p.name.toUpperCase()} ★
                </div>

                <button
                  type="button"
                  disabled={!isMe}
                  onClick={() => isMe && void onToggleReady(!isReady)}
                  className={`mt-1.5 px-5 py-1 rounded-full border-[2.5px] border-ink font-extrabold text-xs tracking-wider uppercase shadow-cartoon-sm transition ${
                    isReady
                      ? 'bg-[#94E8B4] text-ink'
                      : 'bg-[#DFB8F4] text-ink'
                  } ${isMe ? 'cursor-pointer hover:scale-105' : 'cursor-default'}`}
                >
                  {isReady ? '⪧ LISTO ⪦' : '⪧ ESPERANDO ⪦'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra Inferior: INVITAR | Modalidad Duelo + Bote de Apuestas + Caos | ★ EMPEZAR ★ */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="plank-btn px-5 py-3 bg-[#E5B8F4] hover:bg-[#efd0fa] text-ink text-base sm:text-lg rounded-2xl flex items-center gap-2"
          >
            {copied ? (
              <>
                <Check className="w-5 h-5 text-emerald-800" />
                ¡COPIADO!
              </>
            ) : (
              <>
                <Users className="w-5 h-5" />
                INVITAR
              </>
            )}
          </button>

          {/* Botón Mesa de Apuestas de Inventario */}
          <button
            type="button"
            onClick={() => setShowWagerModal(true)}
            className="cartoon-btn px-4 py-3 bg-[#FFE07D] hover:bg-[#ffe999] text-ink text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Gift className="w-4 h-4 text-[#8B2CF5]" />
            Apuestas ({wagersList.length})
          </button>
        </div>

        {/* Selector Central de Minijuego + Modalidad Duelo + Caos Moxter */}
        <div className="px-3.5 py-2 rounded-2xl bg-[#3A1F3D]/95 border-[3px] border-ink text-white flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => isHost && setShowMinigameModal(true)}
            className={`px-2.5 py-1 rounded-xl border-2 border-ink bg-[#FFE07D] text-ink flex items-center gap-1.5 ${
              isHost ? 'hover:bg-[#ffea9f] cursor-pointer' : 'cursor-default'
            }`}
          >
            <span>{activeMinigame.emoji}</span>
            <span>{activeMinigame.name}</span>
          </button>

          <button
            type="button"
            onClick={() => isHost && setShowModeModal(true)}
            className={`px-2.5 py-1 rounded-xl border-2 border-ink bg-[#F7E5CA] text-ink flex items-center gap-1.5 ${
              isHost ? 'hover:bg-white cursor-pointer' : 'cursor-default'
            }`}
          >
            <Swords className="w-3.5 h-3.5 text-[#7B2CBF]" />
            {activeMode.label}
          </button>

          <button
            type="button"
            disabled={!isHost}
            onClick={() => isHost && void onToggleMoxterMagic(!moxterMagicOn)}
            className={`px-2.5 py-1 rounded-xl border-2 border-ink flex items-center gap-1 transition ${
              moxterMagicOn
                ? 'bg-[#C5F846] text-ink'
                : 'bg-white/20 text-white/75'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Caos: {moxterMagicOn ? 'ON' : 'OFF'}
          </button>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onStartGame()}
            className="ticket-btn px-7 py-3 text-2xl sm:text-3xl flex items-center gap-2.5"
          >
            <span className="text-[#FF5C93] text-xl">★</span>
            EMPEZAR
            <span className="text-[#FF5C93] text-xl">★</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onToggleReady(!myReady)}
            className={`ticket-btn px-6 py-3 text-xl sm:text-2xl flex items-center gap-2 ${
              myReady ? 'bg-[#94E8B4] hover:bg-[#a6f0c2]' : ''
            }`}
          >
            <span>★</span>
            {myReady ? '¡LISTO!' : 'MARCAR LISTO'}
            <span>★</span>
          </button>
        )}
      </div>

      {/* MODAL DE SELECTOR DE MINIJUEGOS (6 Experimentos de Moxter) */}
      {showMinigameModal && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-2xl p-6 relative">
            <button
              type="button"
              onClick={() => setShowMinigameModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display text-2xl sm:text-3xl text-[#3B1D0A] mb-1">
              ★ EXPERIMENTOS DE MOXTER ★
            </h3>
            <p className="text-xs font-bold text-ink/70 mb-4">
              Elige qué caos quieres desatar en esta ronda (o deja que Moxter elija al azar):
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pr-1">
              {MINIGAME_CATALOG.map((mg) => {
                const selected = activeMinigame.id === mg.id;
                return (
                  <button
                    key={mg.id}
                    type="button"
                    onClick={() => {
                      void onSelectMinigame(mg.id);
                      setShowMinigameModal(false);
                    }}
                    className={`p-3.5 rounded-2xl border-[3px] border-ink text-left transition ${
                      selected
                        ? 'bg-[#C5F846] shadow-cartoon-sm'
                        : 'bg-white hover:bg-[#FFF0D9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-extrabold text-sm flex items-center gap-1.5">
                        <span className="text-xl">{mg.emoji}</span>
                        {mg.name}
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#F3E8FF] border border-ink">
                        {mg.tag}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-ink/75 leading-snug">
                      {mg.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE FORMATOS DE DUELO (1v1, 2v2, 3v3, 4v4, Todos contra todos) */}
      {showModeModal && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => setShowModeModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-2xl text-[#3B1D0A] mb-3">
              ★ FORMATO DEL DESAFÍO ★
            </h3>
            <div className="space-y-2">
              {MATCH_MODE_LIST.map((m) => {
                const selected = activeMode.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      void onSelectMatchMode(m.id);
                      setShowModeModal(false);
                    }}
                    className={`w-full p-3 rounded-2xl border-[2.5px] border-ink flex items-center justify-between transition ${
                      selected
                        ? 'bg-[#C5F846] shadow-cartoon-sm'
                        : 'bg-white hover:bg-[#FFF0D9]'
                    }`}
                  >
                    <span className="font-extrabold text-sm">{m.label}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3E8FF] border border-ink text-xs font-extrabold">
                      {m.participants}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE APUESTAS ÉTICAS DE INVENTARIO (Protección de compras con dinero real) */}
      {showWagerModal && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-lg p-6 relative">
            <button
              type="button"
              onClick={() => setShowWagerModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display text-2xl text-[#3B1D0A] mb-1">
              ★ MESA DE APUESTAS DE MOXTER ★
            </h3>
            <p className="text-xs font-bold text-ink/75 mb-3">
              Ofrece un objeto obtenido jugando para el bote del ganador.{' '}
              <b className="text-[#7B2CBF]">
                Regla sagrada: los objetos comprados con dinero real están bloqueados y jamás pueden apostarse ni robarse.
              </b>
            </p>

            {/* Bote actual de la sala */}
            <div className="p-3 rounded-2xl bg-[#3A1F3D] text-white border-2 border-ink mb-4">
              <div className="text-[11px] font-extrabold uppercase text-[#C5F846] mb-1.5">
                🏆 Bote Actual de la Partida ({wagersList.length} objetos)
              </div>
              {wagersList.length === 0 ? (
                <p className="text-xs text-white/70 font-bold">
                  Nadie ha puesto artefactos en juego todavía.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {wagersList.map((w) => {
                    const def = ARTIFACT_CATALOG[w.catalogId];
                    return (
                      <span
                        key={w.uid}
                        className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/25 text-xs font-extrabold flex items-center gap-1.5"
                      >
                        <span>{def.emoji}</span>
                        <span>{def.name}</span>
                        <span className="text-[#FFCF48]">({w.playerName})</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Inventario del jugador con distinción Gameplay vs Premium Protegido */}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {userProfile.inventory.map((entry) => {
                const def = ARTIFACT_CATALOG[entry.catalogId];
                const allowed = isItemWagerable(entry);
                const isStaked = myWager?.instanceId === entry.instanceId;

                return (
                  <div
                    key={entry.instanceId}
                    className={`p-2.5 rounded-2xl border-2 border-ink flex items-center justify-between gap-2 ${
                      isStaked
                        ? 'bg-[#FFF5B8]'
                        : allowed
                        ? 'bg-white'
                        : 'bg-ink/5 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl">{def.emoji}</span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs truncate">
                          {def.name}
                        </div>
                        {entry.origin === 'premium' ? (
                          <div className="text-[10px] font-extrabold text-[#9B001C] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Compra Real VIP — Protegido (No apostable ni robable)
                          </div>
                        ) : entry.origin === 'starter' ? (
                          <div className="text-[10px] font-bold text-ink/60">
                            🏠 Objeto inicial básico (No intercambiable)
                          </div>
                        ) : (
                          <div className="text-[10px] font-extrabold text-emerald-700">
                            ✓ Obtenido jugando (Apto para apostar)
                          </div>
                        )}
                      </div>
                    </div>

                    {allowed && (
                      <button
                        type="button"
                        onClick={() =>
                          isStaked
                            ? void onSetWager(null)
                            : void handlePickWagerItem(entry)
                        }
                        className={`cartoon-btn shrink-0 px-3 py-1.5 text-xs ${
                          isStaked
                            ? 'bg-[#FFE3E8] text-[#9B001C]'
                            : 'bg-[#C5F846] text-ink'
                        }`}
                      >
                        {isStaked ? 'Retirar' : 'Apostar'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </TheaterStageContainer>
  );
};
