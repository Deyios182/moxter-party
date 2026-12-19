import React, { useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../game/soundEffects';

interface VolumeControlPanelProps {
  compact?: boolean;
}

export const VolumeControlPanel: React.FC<VolumeControlPanelProps> = ({
  compact = false,
}) => {
  const [musicVol, setMusicVol] = useState(() =>
    Math.round(soundFx.musicVolume * 100)
  );
  const [sfxVol, setSfxVol] = useState(() =>
    Math.round(soundFx.sfxVolume * 100)
  );
  const [muted, setMuted] = useState(soundFx.muted);
  const [musicMuted, setMusicMuted] = useState(soundFx.musicMuted);

  const handleMusicSlider = (val: number) => {
    setMusicVol(val);
    soundFx.setMusicVolume(val / 100);
    if (val > 0 && musicMuted) {
      soundFx.setMusicMuted(false);
      setMusicMuted(false);
    }
  };

  const handleSfxSlider = (val: number) => {
    setSfxVol(val);
    soundFx.setSfxVolume(val / 100);
  };

  const toggleAllMute = () => {
    const next = !muted;
    soundFx.setMuted(next);
    setMuted(next);
  };

  return (
    <div
      className={`bg-white border-[2.5px] border-ink rounded-2xl text-ink space-y-3 ${
        compact ? 'p-3.5 w-64 shadow-cartoon' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-ink/75">
          🎚️ Mezclador de Audio
        </span>
        <button
          type="button"
          onClick={toggleAllMute}
          className={`cartoon-btn px-2.5 py-1 text-[11px] flex items-center gap-1 ${
            muted ? 'bg-[#FFE3E8] text-[#9B001C]' : 'bg-[#C5F846] text-ink'
          }`}
        >
          {muted ? (
            <>
              <VolumeX className="w-3.5 h-3.5" /> Silencio
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5" /> Activo
            </>
          )}
        </button>
      </div>

      {/* Volumen de Música */}
      <div>
        <div className="flex items-center justify-between text-xs font-extrabold mb-1">
          <span className="flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-[#7B2CBF]" />
            Música
          </span>
          <span className="text-[#7B2CBF]">{musicMuted ? '0%' : `${musicVol}%`}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={musicMuted ? 0 : musicVol}
          onChange={(e) => handleMusicSlider(Number(e.target.value))}
          className="w-full accent-[#A84CF5] cursor-pointer"
        />
      </div>

      {/* Volumen de Efectos (SFX) */}
      <div>
        <div className="flex items-center justify-between text-xs font-extrabold mb-1">
          <span className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#D97706]" />
            Efectos (SFX)
          </span>
          <span className="text-[#D97706]">{sfxVol}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={sfxVol}
          onChange={(e) => handleSfxSlider(Number(e.target.value))}
          onMouseUp={() => soundFx.playUiClick()}
          onTouchEnd={() => soundFx.playUiClick()}
          className="w-full accent-[#FFCF48] cursor-pointer"
        />
      </div>
    </div>
  );
};
