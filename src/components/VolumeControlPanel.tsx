import React, { useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { musicManager } from '../game/musicManager';
import { soundFx } from '../game/soundEffects';

interface VolumeControlPanelProps {
  compact?: boolean;
}

export const VolumeControlPanel: React.FC<VolumeControlPanelProps> = ({
  compact = false,
}) => {
  const [musicVol, setMusicVol] = useState(() =>
    Math.round(musicManager.getVolume() * 100)
  );
  const [sfxVol, setSfxVol] = useState(() =>
    Math.round(soundFx.sfxVolume * 100)
  );
  const [masterMuted, setMasterMuted] = useState(
    () => musicManager.isMuted() || soundFx.muted
  );

  const handleMusicSlider = (val: number) => {
    setMusicVol(val);
    const normalized = val / 100;
    musicManager.setVolume(normalized);
    soundFx.setMusicVolume(normalized);
    if (val > 0 && masterMuted) {
      musicManager.setMuted(false);
      soundFx.setMuted(false);
      soundFx.setMusicMuted(false);
      setMasterMuted(false);
    }
  };

  const handleSfxSlider = (val: number) => {
    setSfxVol(val);
    soundFx.setSfxVolume(val / 100);
    if (val > 0 && masterMuted) {
      musicManager.setMuted(false);
      soundFx.setMuted(false);
      setMasterMuted(false);
    }
  };

  const toggleAllMute = () => {
    const next = !masterMuted;
    musicManager.setMuted(next);
    soundFx.setMuted(next);
    setMasterMuted(next);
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
            masterMuted ? 'bg-[#FFE3E8] text-[#9B001C]' : 'bg-[#C5F846] text-ink'
          }`}
        >
          {masterMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5" /> Silenciar todo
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
          <span className="text-[#7B2CBF]">{masterMuted ? '0%' : `${musicVol}%`}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={masterMuted ? 0 : musicVol}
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
          <span className="text-[#D97706]">{masterMuted ? '0%' : `${sfxVol}%`}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={masterMuted ? 0 : sfxVol}
          onChange={(e) => handleSfxSlider(Number(e.target.value))}
          onMouseUp={() => soundFx.playUiClick()}
          onTouchEnd={() => soundFx.playUiClick()}
          className="w-full accent-[#FFCF48] cursor-pointer"
        />
      </div>
    </div>
  );
};
