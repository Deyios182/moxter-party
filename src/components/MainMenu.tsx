import React, { useState } from 'react';
import {
  BookOpen,
  Home,
  LogIn,
  PlusCircle,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';
import type { PlayerCustomization } from '../types/game';
import type { AuthSession } from '../firebase/roomService';
import {
  MOXTER_BAZAAR_ITEMS,
  MOXTER_LORE,
  MOXTER_MENU_QUOTES,
} from '../game/moxterLore';
import { soundFx } from '../game/soundEffects';
import { FullscreenButton } from './FullscreenButton';
import { PlushieAvatar } from './PlushieAvatar';
import { TheaterStageContainer } from './StageDecor';

type ActiveModal = 'play' | 'shop' | 'settings' | null;

interface MainMenuProps {
  session: AuthSession | null;
  customization: PlayerCustomization;
  coins: number;
  initialJoinCode?: string;
  onOpenFullCustomizer: () => void;
  onOpenDimensionalHome: () => void;
  onJoinPublicSummon: () => Promise<void>;
  onCreateRoom: () => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onGoogleUpgrade: () => Promise<void>;
  busy: boolean;
  error: string | null;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  session,
  customization,
  coins,
  initialJoinCode = '',
  onOpenFullCustomizer,
  onOpenDimensionalHome,
  onJoinPublicSummon,
  onCreateRoom,
  onJoinRoom,
  onGoogleUpgrade,
  busy,
  error,
}) => {
  const [modal, setModal] = useState<ActiveModal>(
    initialJoinCode ? 'play' : null
  );
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [muted, setMuted] = useState(soundFx.muted);
  const [musicMuted, setMusicMuted] = useState(soundFx.musicMuted);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    void onJoinRoom(joinCode);
  };

  const nextMoxterQuote = () => {
    soundFx.playMoxterSpell();
    setQuoteIdx((i) => (i + 1) % MOXTER_MENU_QUOTES.length);
  };

  const toggleSound = () => {
    const next = !muted;
    soundFx.setMuted(next);
    setMuted(next);
  };

  const toggleMusic = () => {
    const next = !musicMuted;
    soundFx.setMusicMuted(next);
    setMusicMuted(next);
  };

  return (
    <TheaterStageContainer>
      {/* Fila Superior Discreta: Estado Online + Tu Personaje */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {session?.mode === 'firebase' ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C5F846] text-ink border-[2.5px] border-ink text-xs font-extrabold shadow-cartoon-sm">
              <Wifi className="w-3.5 h-3.5" />
              Online (Firebase RTDB)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFCF48] text-ink border-[2.5px] border-ink text-xs font-extrabold shadow-cartoon-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Modo Local Multitab
            </span>
          )}

          <button
            type="button"
            onClick={onOpenFullCustomizer}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF7EC] hover:bg-white text-ink border-[2.5px] border-ink text-xs font-extrabold shadow-cartoon-sm transition"
          >
            🧸 <span className="text-[#8B2CF5]">{customization.name}</span> • ★ {coins}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#3A1F3D]/90 text-[#FFCF48] border-2 border-ink text-xs font-extrabold">
            🦌 {MOXTER_LORE.title} • {MOXTER_LORE.tagline}
          </span>
          <FullscreenButton showLabel />
        </div>
      </div>

      {/* Escenario Unificado: Izquierda Menú de Tablones | Derecha Moxter frente al Portal */}
      <div className="my-auto py-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Columna Izquierda: Logo + Pila Vertical de Botones del Concept Art */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start">
          {/* Logo Grande MOXTER PARTY */}
          <div className="text-center lg:text-left mb-5 select-none lg:pl-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#C5F846] text-ink border-2 border-ink text-xs font-extrabold uppercase tracking-wider mb-1 -rotate-2 shadow-cartoon-sm">
              🦆✨ {MOXTER_LORE.tagline}
            </div>
            <h1
              className="font-display text-6xl sm:text-7xl leading-none tracking-wide text-[#FFCF48] drop-shadow-[0_6px_0_#1E1B24]"
              style={{ WebkitTextStroke: '3px #1E1B24' }}
            >
              MOXTER
            </h1>
            <div
              className="font-display text-5xl sm:text-6xl -mt-2 tracking-wider text-[#D26BFF] drop-shadow-[0_6px_0_#1E1B24]"
              style={{ WebkitTextStroke: '2.6px #1E1B24' }}
            >
              PARTY
            </div>
          </div>

          {/* Pila Vertical de Botones estilo Tablones Clavados */}
          <div className="w-full max-w-sm space-y-3">
            <button
              type="button"
              onClick={() => {
                soundFx.playBoing();
                setModal('play');
              }}
              className="ticket-btn w-full py-4 px-6 text-3xl sm:text-4xl flex items-center justify-center gap-3 -rotate-1"
            >
              <span className="text-[#D90429] text-2xl">★</span>
              JUGAR
              <span className="text-[#D90429] text-2xl">★</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTick(false);
                onOpenDimensionalHome();
              }}
              className="plank-btn w-full py-3.5 px-6 text-lg sm:text-xl text-ink bg-[#FFB8D1] hover:bg-[#ffcce0] flex items-center justify-center gap-2.5"
            >
              <Home className="w-5 h-5" />
              MI GUARIDA
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTick(false);
                onOpenFullCustomizer();
              }}
              className="plank-btn w-full py-3.5 px-6 text-lg sm:text-xl text-ink bg-[#DFB2F4] hover:bg-[#e8c6f8] flex items-center justify-center gap-2.5"
            >
              <UserCheck className="w-5 h-5" />
              PERSONALIZAR
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTick(false);
                setModal('shop');
              }}
              className="plank-btn w-full py-3.5 px-6 text-lg sm:text-xl text-ink bg-[#95E5C8] hover:bg-[#aceed6] flex items-center justify-center gap-2.5"
            >
              <ShoppingBag className="w-5 h-5" />
              TIENDA
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTick(false);
                setModal('settings');
              }}
              className="plank-btn w-full py-3.5 px-6 text-lg sm:text-xl text-ink bg-[#F7E3C6] hover:bg-[#fdf0dc] flex items-center justify-center gap-2.5"
            >
              <Settings className="w-5 h-5" />
              AJUSTES
            </button>
          </div>
        </div>

        {/* Columna Derecha: Portal Dimensional Gigante + Moxter Recortado en Transparente */}
        <div className="lg:col-span-7 relative flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[520px] flex items-center justify-center">
            {/* Marco circular de madera y bronce del Portal Dimensional detrás de Moxter */}
            <div className="absolute w-[300px] h-[300px] sm:w-[410px] sm:h-[410px] rounded-full border-[14px] border-[#D89A5B] ring-4 ring-ink shadow-portal flex items-center justify-center overflow-hidden">
              {/* Espiral mágica púrpura y verde ácido */}
              <div
                className="w-[140%] h-[140%] shrink-0 animate-spin"
                style={{
                  animationDuration: '14s',
                  background:
                    'conic-gradient(from 0deg, #7B2CBF, #C76BFF, #C5F846, #9D4EDD, #5A189A, #C5F846, #B559F7, #7B2CBF)',
                }}
              />
              <div className="absolute inset-6 rounded-full border-4 border-dashed border-[#C5F846]/70" />
              <div className="absolute w-36 h-36 sm:w-48 sm:h-48 rounded-full bg-[#6C1FD1]/70 blur-md" />
            </div>

            {/* Personaje Moxter recortado en PNG transparente frente al Portal */}
            <img
              src="/moxter-character.png"
              alt="Moxter — The Dealer"
              onClick={nextMoxterQuote}
              title="Haz clic en Moxter para escuchar otro comentario"
              className="relative z-10 max-h-[390px] sm:max-h-[470px] w-auto object-contain drop-shadow-[0_10px_12px_rgba(30,27,36,0.55)] cursor-pointer transition-transform duration-200 hover:scale-[1.02]"
            />
          </div>

          {/* Globo de Diálogo Sarcástico de Moxter al pie del personaje */}
          <div className="relative z-20 -mt-3 w-full max-w-xl bg-[#FFF7EC] border-4 border-ink rounded-2xl p-3.5 shadow-cartoon flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7B2CBF]">
                🦌 Moxter — The Dealer:
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-ink leading-snug">
                {MOXTER_MENU_QUOTES[quoteIdx]}
              </p>
            </div>
            <button
              type="button"
              onClick={nextMoxterQuote}
              className="cartoon-btn shrink-0 px-3 py-2 bg-[#FFCF48] hover:bg-[#ffda6b] text-ink text-xs flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Hablar
            </button>
          </div>
        </div>
      </div>

      {/* Pie del escenario */}
      <div className="text-xs font-extrabold text-white/85 flex flex-wrap items-center justify-between gap-2">
        <span>🎮 Controles: WASD / Flechas / Joystick Táctil</span>
        <span>✨ Moxter Party • Multijugador en Tiempo Real</span>
      </div>

      {/* MODAL ★ JUGAR ★ (Crear Sala o Unirse con Código de 4 Letras) */}
      {modal === 'play' && (
        <div className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink hover:bg-[#FF6B8B] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-display text-3xl text-[#3B1D0A] tracking-wide mb-3">
              ★ ENTRAR AL CAOS ★
            </h2>

            {/* Vista rápida de tu personaje actual */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F3E8FF] border-[2.5px] border-ink mb-4">
              <div className="w-16 h-16 rounded-xl bg-white border-2 border-ink flex items-center justify-center shrink-0 overflow-hidden">
                <PlushieAvatar
                  color={customization.color}
                  species={customization.species}
                  outfit={customization.outfit}
                  accessory={customization.accessory}
                  emote={customization.emote}
                  size={72}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-extrabold uppercase text-ink/65">
                  Jugando como
                </div>
                <div className="font-extrabold text-base truncate">
                  {customization.name}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onOpenFullCustomizer();
                  }}
                  className="text-xs font-extrabold text-[#7B2CBF] underline"
                >
                  Editar personaje →
                </button>
              </div>
            </div>

            <div className="space-y-2.5 mb-4">
              <button
                type="button"
                disabled={busy || !customization.name.trim()}
                onClick={() => void onCreateRoom()}
                className="cartoon-btn w-full py-3.5 px-5 bg-[#C5F846] hover:bg-[#d2ff63] text-ink text-base sm:text-lg flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-5 h-5" />
                {busy ? 'Abriendo Portal...' : 'Crear Sala Privada / Duelo'}
              </button>

              <button
                type="button"
                disabled={busy || !customization.name.trim()}
                onClick={() => void onJoinPublicSummon()}
                className="cartoon-btn w-full py-3 px-4 bg-[#E5B8F4] hover:bg-[#efd0fa] text-ink text-sm flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                Explorar Convocatoria Pública (8 Jugadores)
              </button>
            </div>

            <form
              onSubmit={handleJoinSubmit}
              className="pt-4 border-t-2 border-dashed border-ink/20"
            >
              <label className="block text-xs font-extrabold uppercase text-ink/75 mb-2">
                O únete con el código de 4 letras de tu amigo:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(
                      e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase()
                    )
                  }
                  placeholder="ABCD"
                  className="cartoon-input w-32 text-center text-xl tracking-[0.25em] uppercase"
                />
                <button
                  type="submit"
                  disabled={
                    busy || joinCode.length !== 4 || !customization.name.trim()
                  }
                  className="ticket-btn flex-1 py-3 px-4 text-xl flex items-center justify-center gap-2"
                >
                  <LogIn className="w-5 h-5" />
                  ENTRAR
                </button>
              </div>
            </form>

            {error && (
              <div className="mt-3 p-3 rounded-2xl bg-[#FFE3E8] border-[3px] border-[#D90429] text-[#9B001C] text-xs font-extrabold">
                ⚠️ {error}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL TIENDA (El Bazar Dudoso de Moxter) */}
      {modal === 'shop' && (
        <div className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink hover:bg-[#FF6B8B] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-display text-3xl text-[#3B1D0A] tracking-wide mb-1">
              ★ BAZAR DE MOXTER ★
            </h2>
            <p className="text-xs font-bold text-ink/70 mb-4">
              «Todo es 100% legal en al menos una dimensión. No acepto devoluciones.»
            </p>

            <div className="space-y-2.5">
              {MOXTER_BAZAAR_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-white border-[2.5px] border-ink"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm">{item.name}</span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E9D5FF] border border-ink">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-ink/70 mt-1">
                    {item.desc}
                  </p>
                  <div className="text-xs font-extrabold text-[#7B2CBF] mt-1.5">
                    🪙 {item.price}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL AJUSTES + EXPEDIENTE DE MOXTER */}
      {modal === 'settings' && (
        <div className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink hover:bg-[#FF6B8B] hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-display text-3xl text-[#3B1D0A] tracking-wide">
              ★ AJUSTES ★
            </h2>

            <div className="flex items-center justify-between bg-white border-[2.5px] border-ink rounded-2xl p-3.5">
              <span className="text-sm font-extrabold">
                Audio General (SFX + Música)
              </span>
              <button
                type="button"
                onClick={toggleSound}
                className={`cartoon-btn px-3.5 py-2 text-xs flex items-center gap-1.5 ${
                  muted ? 'bg-[#FFE3E8]' : 'bg-[#C5F846]'
                }`}
              >
                {muted ? (
                  <>
                    <VolumeX className="w-4 h-4" /> Silenciado
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" /> Activo
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between bg-white border-[2.5px] border-ink rounded-2xl p-3.5">
              <span className="text-sm font-extrabold">
                Música de Fondo
              </span>
              <button
                type="button"
                onClick={toggleMusic}
                className={`cartoon-btn px-3.5 py-2 text-xs flex items-center gap-1.5 ${
                  musicMuted ? 'bg-[#FFE3E8]' : 'bg-[#FFCF48]'
                }`}
              >
                {musicMuted ? '🎵 Apagada' : '🎵 Encendida'}
              </button>
            </div>

            {session?.mode === 'firebase' && session.isAnonymous && (
              <button
                type="button"
                onClick={() => void onGoogleUpgrade()}
                disabled={busy}
                className="cartoon-btn w-full py-3 px-4 bg-white hover:bg-[#F3E8FF] text-xs flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#7B2CBF]" />
                Vincular Cuenta con Google Auth
              </button>
            )}

            <div className="p-3.5 rounded-2xl bg-[#F3E8FF] border-[2.5px] border-ink text-xs space-y-1.5">
              <div className="font-extrabold text-sm flex items-center gap-1.5 text-[#5A189A]">
                <BookOpen className="w-4 h-4" />
                {MOXTER_LORE.title}
              </div>
              <p className="font-bold text-ink/85">
                <b>Especie:</b> {MOXTER_LORE.species} • <b>Ocupación:</b>{' '}
                {MOXTER_LORE.occupation}
              </p>
              <p className="font-bold text-ink/75">{MOXTER_LORE.bio}</p>
            </div>
          </div>
        </div>
      )}
    </TheaterStageContainer>
  );
};
