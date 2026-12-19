import React, { useEffect, useState } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { soundFx } from '../game/soundEffects';

interface SplashScreenProps {
  onFinish: () => void;
}

/**
 * Intro cinemática automática estilo video de apertura (sin botones ni interacción):
 * - 0.0s - 0.4s: Aparición del emblema eléctrico
 * - 0.4s - 2.3s: Impacto del logo VOLASHOS STUDIOS + onda expansiva + jingle
 * - 2.3s - 2.9s: Fundido de salida automático hacia el Menú Principal
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [phase, setPhase] = useState<'in' | 'impact' | 'out'>('in');

  useEffect(() => {
    const t1 = setTimeout(() => {
      setPhase('impact');
      soundFx.unlock();
      soundFx.playStudioJingle();
    }, 280);

    const t2 = setTimeout(() => {
      setPhase('out');
    }, 2350);

    const t3 = setTimeout(() => {
      onFinish();
    }, 2950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#12071C] flex flex-col items-center justify-center p-6 text-white select-none pointer-events-none transition-opacity duration-500 ${
        phase === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Onda de choque cósmica */}
      <div
        className={`absolute w-[420px] h-[420px] rounded-full blur-3xl transition-all duration-1000 ${
          phase === 'in'
            ? 'bg-[#A84CF5]/10 scale-50'
            : phase === 'impact'
            ? 'bg-[#C5F846]/30 scale-125'
            : 'bg-[#A84CF5]/0 scale-150'
        }`}
      />

      <div
        className={`relative z-10 flex flex-col items-center text-center transition-all duration-700 ${
          phase === 'in'
            ? 'scale-75 opacity-0'
            : phase === 'impact'
            ? 'scale-100 opacity-100'
            : 'scale-110 opacity-0'
        }`}
      >
        <div className="relative mb-5">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-br from-[#FFCF48] via-[#FF85A1] to-[#A84CF5] border-4 border-ink shadow-portal flex items-center justify-center rotate-3">
            <Zap className="w-16 h-16 text-ink fill-[#C5F846] stroke-[2.5]" />
          </div>
          <span className="absolute -top-3 -right-4 px-3 py-1 rounded-full bg-[#C5F846] text-ink border-[2.5px] border-ink text-xs font-extrabold shadow-cartoon-sm -rotate-6 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            EST. 2026
          </span>
        </div>

        <div className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.38em] text-[#E9D5FF]/80 mb-1">
          Una producción original de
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

        <div className="mt-6 w-48 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div
            className={`h-full bg-[#C5F846] transition-all duration-[2100ms] ease-out ${
              phase === 'in' ? 'w-0' : 'w-full'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
