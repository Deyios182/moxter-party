import React, { useState } from 'react';
import { Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { soundFx } from '../game/soundEffects';
import { FullscreenButton } from './FullscreenButton';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [entering, setEntering] = useState(false);

  const handleEnterWithAudio = () => {
    if (entering) return;
    setEntering(true);
    soundFx.unlock();
    soundFx.setMuted(false);
    soundFx.playStudioJingle();
    setTimeout(() => {
      onFinish();
    }, 1050);
  };

  const handleEnterMuted = () => {
    soundFx.setMuted(true);
    onFinish();
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#180A24] flex flex-col items-center justify-center p-6 text-white select-none">
      {/* Resplandor dimensional de fondo */}
      <div
        className={`absolute w-[460px] h-[460px] rounded-full blur-3xl transition-all duration-700 pointer-events-none ${
          entering
            ? 'bg-[#C5F846]/35 scale-150'
            : 'bg-[#A84CF5]/30 scale-100 animate-pulse'
        }`}
      />

      <div className="absolute top-4 right-4 z-20">
        <FullscreenButton />
      </div>

      {/* Emblema Central de Volashos Studios */}
      <div
        className={`relative z-10 flex flex-col items-center text-center transition-all duration-700 ${
          entering ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        {/* Escudo / Medallón Cartoon de Volashos Studios */}
        <div className="relative mb-5">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-br from-[#FFCF48] via-[#FF85A1] to-[#A84CF5] border-4 border-ink shadow-portal flex items-center justify-center rotate-3">
            <Zap className="w-16 h-16 text-ink fill-[#C5F846] stroke-[2.5]" />
          </div>
          <span className="absolute -top-3 -right-4 px-3 py-1 rounded-full bg-[#C5F846] text-ink border-[2.5px] border-ink text-xs font-extrabold shadow-cartoon-sm -rotate-6 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            EST. 2026
          </span>
        </div>

        <div className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.35em] text-[#E9D5FF]/80 mb-1">
          Una creación original de
        </div>

        <h1
          className="font-display text-5xl sm:text-7xl tracking-wider text-[#FFCF48] drop-shadow-[0_6px_0_#1E1B24]"
          style={{ WebkitTextStroke: '2.5px #1E1B24' }}
        >
          VOLASHOS
        </h1>
        <div
          className="font-display text-3xl sm:text-5xl -mt-2 tracking-[0.2em] text-[#C5F846] drop-shadow-[0_5px_0_#1E1B24]"
          style={{ WebkitTextStroke: '2px #1E1B24' }}
        >
          STUDIOS
        </div>

        <p className="mt-4 text-xs sm:text-sm font-bold text-[#E9D5FF]/85 max-w-md">
          Presenta: <b className="text-[#FFCF48]">MOXTER PARTY</b> — Caos multijugador, humor negro cartoon y dimensiones de bolsillo.
        </p>

        {/* Botón principal que desbloquea la música y dispara el jingle del estudio */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleEnterWithAudio}
            disabled={entering}
            className="ticket-btn px-8 py-4 text-xl sm:text-2xl flex items-center gap-3 animate-bounce"
          >
            <Volume2 className="w-6 h-6 text-[#3B1D0A]" />
            {entering ? '¡VOLASHOS! ✨' : 'ENTRAR CON MÚSICA'}
          </button>

          <button
            type="button"
            onClick={handleEnterMuted}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E9D5FF]/65 hover:text-white transition"
          >
            <VolumeX className="w-3.5 h-3.5" />
            Entrar en silencio
          </button>
        </div>
      </div>
    </div>
  );
};
