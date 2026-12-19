import React from 'react';

/**
 * Logo compacto MOXTER PARTY estilo esquina superior izquierda de los artes conceptuales.
 */
export const MoxterLogoBadge: React.FC<{ onClick?: () => void }> = ({
  onClick,
}) => (
  <div
    onClick={onClick}
    className={`select-none inline-flex flex-col items-center leading-none ${
      onClick ? 'cursor-pointer hover:scale-105 transition-transform' : ''
    }`}
  >
    <span className="text-sm -mb-1 drop-shadow">🦆✨</span>
    <span
      className="font-display text-3xl sm:text-4xl text-[#FFCF48] tracking-wide drop-shadow-[0_4px_0_#1E1B24]"
      style={{ WebkitTextStroke: '2px #1E1B24' }}
    >
      MOXTER
    </span>
    <span
      className="font-display text-2xl sm:text-3xl -mt-2 text-[#D26BFF] tracking-wider drop-shadow-[0_4px_0_#1E1B24]"
      style={{ WebkitTextStroke: '1.8px #1E1B24' }}
    >
      PARTY
    </span>
  </div>
);

/**
 * Cartel dorado arqueado estilo feria ("★ TU PERSONAJE ★" / "★ SALA DE FIESTA ★").
 */
export const StageHeaderBanner: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative inline-flex items-center gap-3 px-6 sm:px-10 py-2.5 sm:py-3 bg-[#FFE07D] border-4 border-ink rounded-2xl shadow-cartoon -rotate-1 select-none">
    {/* Muescas decorativas tipo boleto */}
    <span className="hidden sm:block absolute -left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#8D3E6D] border-r-4 border-ink" />
    <span className="hidden sm:block absolute -right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#8D3E6D] border-l-4 border-ink" />

    <span className="text-[#FF5C93] text-xl sm:text-2xl drop-shadow-[0_2px_0_#1E1B24]">
      ★
    </span>
    <h1
      className="font-display text-2xl sm:text-4xl md:text-5xl tracking-wider text-[#3B1D0A] uppercase leading-none pt-1"
    >
      {title}
    </h1>
    <span className="text-[#FF5C93] text-xl sm:text-2xl drop-shadow-[0_2px_0_#1E1B24]">
      ★
    </span>
  </div>
);

/**
 * Podio circular de circo/feria con luces, triángulos morados/dorados y estrellas.
 */
export const CircusPodium: React.FC<{
  size?: 'md' | 'lg';
  highlighted?: boolean;
}> = ({ size = 'md', highlighted = false }) => {
  const isLg = size === 'lg';
  return (
    <div
      className={`relative mx-auto select-none ${
        isLg ? 'w-64 sm:w-72' : 'w-44 sm:w-48'
      }`}
    >
      {/* Superficie ovalada de madera superior */}
      <div
        className={`w-full ${
          isLg ? 'h-11' : 'h-8'
        } rounded-[50%] bg-gradient-to-b from-[#F5C57A] to-[#D99548] border-[3.5px] border-ink relative z-10 shadow-inner ${
          highlighted ? 'ring-4 ring-[#C5F846]' : ''
        }`}
      >
        <div className="absolute inset-1.5 rounded-[50%] border-2 border-[#8C5320]/40" />
      </div>

      {/* Base cilíndrica con banderines morados y estrellas doradas */}
      <div
        className={`-mt-4 sm:-mt-5 mx-1.5 ${
          isLg ? 'h-14' : 'h-11'
        } bg-[#B559D6] border-x-[3.5px] border-b-[3.5px] border-ink rounded-b-[38px] relative overflow-hidden shadow-cartoon flex items-center justify-around px-3 pt-3`}
      >
        {/* Franja decorativa triangular */}
        <div
          className="absolute inset-0 opacity-35 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(125deg, #FFCF48 0px, #FFCF48 12px, transparent 12px, transparent 26px)',
          }}
        />
        <span className="relative z-10 w-2.5 h-2.5 rounded-full bg-[#FFF3B0] border-2 border-ink shadow-[0_0_8px_#FFE66D]" />
        <span className="relative z-10 text-[#FFCF48] text-sm sm:text-base drop-shadow-[0_2px_0_#1E1B24]">
          ★
        </span>
        <span className="relative z-10 w-2.5 h-2.5 rounded-full bg-[#FFF3B0] border-2 border-ink shadow-[0_0_8px_#FFE66D]" />
        {isLg && (
          <>
            <span className="relative z-10 text-[#FFCF48] text-sm sm:text-base drop-shadow-[0_2px_0_#1E1B24]">
              ★
            </span>
            <span className="relative z-10 w-2.5 h-2.5 rounded-full bg-[#FFF3B0] border-2 border-ink shadow-[0_0_8px_#FFE66D]" />
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Fondo escénico teatral de Moxter Party: paredes de madera rosada/ciruela,
 * cortinas rasgadas con estrellas, guirnalda de focos cálidos, portal dimensional giratorio y piso de madera.
 */
export const TheaterStageContainer: React.FC<{
  children: React.ReactNode;
  showMoxterBalcony?: boolean;
}> = ({ children, showMoxterBalcony = false }) => {
  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-between bg-[#8F4372]">
      {/* Textura de tablones verticales de madera teatral rosada */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(circle at 50% 35%, rgba(255, 200, 225, 0.28) 0%, rgba(74, 24, 62, 0.55) 85%),
            repeating-linear-gradient(
              90deg,
              rgba(255, 195, 220, 0.08) 0px,
              rgba(255, 195, 220, 0.08) 54px,
              rgba(30, 12, 28, 0.22) 54px,
              rgba(30, 12, 28, 0.22) 58px
            )
          `,
        }}
      />

      {/* Cortinas superiores rasgadas + Guirnalda de luces cálidas */}
      <div className="absolute top-0 inset-x-0 h-28 pointer-events-none z-0 flex justify-between">
        <div className="w-56 h-28 bg-gradient-to-br from-[#EE6FA7] to-[#B63E79] rounded-br-[90px] border-b-4 border-r-4 border-ink opacity-90 flex items-start p-3 gap-3">
          <span className="w-3.5 h-3.5 rounded-full bg-[#FFE66D] border-2 border-ink shadow-[0_0_12px_#FFE66D]" />
          <span className="text-[#FFCF48] text-lg">★</span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#FFE66D] border-2 border-ink shadow-[0_0_12px_#FFE66D]" />
        </div>

        <div className="w-56 h-28 bg-gradient-to-bl from-[#EE6FA7] to-[#B63E79] rounded-bl-[90px] border-b-4 border-l-4 border-ink opacity-90 flex items-start justify-end p-3 gap-3">
          <span className="w-3.5 h-3.5 rounded-full bg-[#FFE66D] border-2 border-ink shadow-[0_0_12px_#FFE66D]" />
          <span className="text-[#FFCF48] text-lg">★</span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#FFE66D] border-2 border-ink shadow-[0_0_12px_#FFE66D]" />
        </div>
      </div>

      {/* Portal Dimensional Púrpura / Verde Ácido decorativo en la pared derecha */}
      <div
        className="hidden md:flex absolute right-6 top-36 w-36 h-36 rounded-full border-[6px] border-[#C98A5B] ring-4 ring-ink shadow-portal items-center justify-center overflow-hidden pointer-events-none opacity-85 z-0"
        style={{
          background:
            'conic-gradient(from 45deg, #8B2CF5, #C5F846, #B559F7, #5A189A, #C5F846, #8B2CF5)',
        }}
      >
        <div className="w-20 h-20 rounded-full bg-[#8B2CF5]/80 border-2 border-[#C5F846] animate-spin" />
      </div>

      {/* Piso de tablones de escenario en la parte inferior */}
      <div
        className="absolute bottom-0 inset-x-0 h-40 bg-[#DF8C7D] border-t-4 border-ink pointer-events-none z-0"
        style={{
          backgroundImage: `
            repeating-linear-gradient(
              0deg,
              rgba(255, 230, 210, 0.14) 0px,
              rgba(255, 230, 210, 0.14) 24px,
              rgba(85, 30, 42, 0.22) 24px,
              rgba(85, 30, 42, 0.22) 27px
            )
          `,
        }}
      >
        {/* Mancha cómica de mermelada + trampilla central decorativa */}
        <div className="hidden sm:block absolute bottom-5 left-28 w-16 h-5 rounded-full bg-[#D90429]/75 border-2 border-ink" />
        {showMoxterBalcony && (
          <div className="hidden md:flex absolute bottom-4 left-1/2 -translate-x-1/2 w-36 h-12 rounded-[50%] bg-[#C98A5B] border-[3.5px] border-ink items-center justify-center shadow-inner">
            <span className="text-[#FFCF48] text-lg drop-shadow-[0_1px_0_#1E1B24]">
              ★
            </span>
          </div>
        )}
      </div>

      {/* Contenido interactivo de la pantalla */}
      <div className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-7 py-4 sm:py-6 max-w-7xl w-full mx-auto">
        {children}
      </div>
    </div>
  );
};
