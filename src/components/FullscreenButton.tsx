import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenButtonProps {
  className?: string;
  showLabel?: boolean;
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  className = '',
  showLabel = false,
}) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignorar si el navegador bloquea fullscreen sin gesto o en iframe restringido
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggleFullscreen()}
      title={
        isFullscreen
          ? 'Salir de pantalla completa (Esc)'
          : 'Activar pantalla completa'
      }
      className={`cartoon-btn px-3 py-2 bg-[#F7E5CA] hover:bg-white text-ink text-xs flex items-center gap-1.5 ${className}`}
    >
      {isFullscreen ? (
        <>
          <Minimize2 className="w-4 h-4" />
          {showLabel && <span className="hidden sm:inline">Ventana</span>}
        </>
      ) : (
        <>
          <Maximize2 className="w-4 h-4" />
          {showLabel && <span className="hidden sm:inline">Pantalla Completa</span>}
        </>
      )}
    </button>
  );
};
