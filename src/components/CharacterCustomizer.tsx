import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  Palette,
  PawPrint,
  Shirt,
  Smile,
} from 'lucide-react';
import {
  ACCESSORY_CATALOG,
  EMOTE_CATALOG,
  OUTFIT_CATALOG,
  PLUSHIE_PALETTE,
  PLUSHIE_SPECIES_LIST,
  type PlayerCustomization,
} from '../types/game';
import { soundFx } from '../game/soundEffects';
import { musicManager } from '../game/musicManager';
import { FullscreenButton } from './FullscreenButton';
import { PlushieAvatar } from './PlushieAvatar';
import {
  CircusPodium,
  MoxterLogoBadge,
  StageHeaderBanner,
  TheaterStageContainer,
} from './StageDecor';

type CustomizerCategory =
  | 'species'
  | 'fur'
  | 'outfit'
  | 'accessory'
  | 'emote';

interface CharacterCustomizerProps {
  customization: PlayerCustomization;
  coins: number;
  onChange: (next: PlayerCustomization) => void;
  onSaveAndBack: () => void;
}

const CATEGORY_PLANKS: {
  id: CustomizerCategory;
  label: string;
  bg: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'species',
    label: 'ESPECIE',
    bg: 'bg-[#E5B8F4]',
    icon: <PawPrint className="w-5 h-5" />,
  },
  {
    id: 'fur',
    label: 'PELAJE',
    bg: 'bg-[#F7E3C6]',
    icon: <Palette className="w-5 h-5" />,
  },
  {
    id: 'outfit',
    label: 'ROPA',
    bg: 'bg-[#FFDF6B]',
    icon: <Shirt className="w-5 h-5" />,
  },
  {
    id: 'accessory',
    label: 'ACCESORIOS',
    bg: 'bg-[#98E6C9]',
    icon: <Crown className="w-5 h-5" />,
  },
  {
    id: 'emote',
    label: 'GESTOS',
    bg: 'bg-[#F5B8D9]',
    icon: <Smile className="w-5 h-5" />,
  },
];

const OUTFIT_ICONS: Record<string, string> = {
  punk_vest: '🧥',
  welder_apron: '🦺',
  pirate_coat: '🏴‍☠️',
  striped_sweater: '🧶',
  patched_sweater: '🪡',
  none: '🐾',
};

const ACCESSORY_ICONS: Record<string, string> = {
  punk_cap: '🧢',
  goggles: '🥽',
  pirate_hat: '🎩',
  beanie: '🧶',
  party_hat: '🥳',
  star_chain: '⭐',
  none: '✖️',
};

/**
 * Pantalla completa "★ TU PERSONAJE ★" fiel al arte conceptual subido:
 * - Izquierda: Tablones clavados (ESPECIE, PELAJE, ROPA, ACCESORIOS, GESTOS, VOLVER)
 * - Centro: Personaje completo sobre Podio de Circo giratorio (< >) + Nickname
 * - Derecha: Tablero crema 3x2 de ítems + selector circular de colores + boleto "★ GUARDAR ★"
 */
export const CharacterCustomizer: React.FC<CharacterCustomizerProps> = ({
  customization,
  coins,
  onChange,
  onSaveAndBack,
}) => {
  const [category, setCategory] = useState<CustomizerCategory>('species');
  const star = PLUSHIE_SPECIES_LIST.find(sp => sp.id === customization.species) ?? PLUSHIE_SPECIES_LIST[0];
  const pick = (sp: typeof star) => onChange({
    ...customization, species: sp.id,
    color: sp.id === star.id ? customization.color : sp.coat,
  });
  const [flipPreview, setFlipPreview] = useState(false);

  useEffect(() => {
    musicManager.setSpeed(1.0);
    musicManager.setDucking(1.0);
    musicManager.play('/menu-theme.mp3');
  }, []);

  const cycleSpecies = (dir: -1 | 1) => {
    soundFx.playBoing();
    const idx = PLUSHIE_SPECIES_LIST.findIndex(
      (s) => s.id === customization.species
    );
    const next =
      PLUSHIE_SPECIES_LIST[
        (idx + dir + PLUSHIE_SPECIES_LIST.length) % PLUSHIE_SPECIES_LIST.length
      ];
    pick(next);
  };

  return (
    <TheaterStageContainer>
      {/* Fila Superior: Logo | ★ TU PERSONAJE ★ | Monedas ★ 1.250 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MoxterLogoBadge onClick={onSaveAndBack} />

        <StageHeaderBanner title="TU PERSONAJE" />

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="px-4 py-2 rounded-2xl bg-[#F7E5CA] border-[3.5px] border-ink shadow-cartoon-sm flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#FFCF48] border-2 border-ink flex items-center justify-center text-sm font-extrabold">
              ★
            </span>
            <span className="font-display text-2xl text-[#3B1D0A] tracking-wide pt-0.5">
              {coins.toLocaleString('es-CL')}
            </span>
          </div>
        </div>
      </div>

      {/* Zona Central en 3 Columnas (Tablones | Podio Central | Inventario 3x2) */}
      <div className="my-auto py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Columna Izquierda: Tablones de Categorías + VOLVER */}
        <div className="lg:col-span-3 flex flex-row lg:flex-col flex-wrap gap-2.5">
          {CATEGORY_PLANKS.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  soundFx.playTick(false);
                  setCategory(cat.id);
                }}
                className={`plank-btn flex-1 lg:w-full py-3 px-4 text-left text-sm sm:text-base text-ink flex items-center gap-3 ${
                  active
                    ? 'bg-[#FFDF59] ring-4 ring-[#FFF7EC] translate-x-1'
                    : `${cat.bg} opacity-95`
                }`}
              >
                {cat.icon}
                <span className="font-extrabold">{cat.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onSaveAndBack}
            className="plank-btn w-full lg:mt-4 py-2.5 px-4 bg-[#D8B4F8] hover:bg-[#e5cbfb] text-ink text-sm flex items-center justify-center lg:justify-start gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            VOLVER
          </button>
        </div>

        {/* Columna Central: Personaje Antropomórfico en Podio de Circo + Flechas < > */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          {/* Campo de Nombre tipo placa de escenario */}
          <div className="mb-1 flex items-center gap-2 bg-[#FFF7EC] border-[3px] border-ink rounded-2xl px-3.5 py-1.5 shadow-cartoon-sm">
            <span className="text-xs font-extrabold uppercase text-ink/60">
              Nombre:
            </span>
            <input
              type="text"
              maxLength={15}
              value={customization.name}
              onChange={(e) =>
                onChange({ ...customization, name: e.target.value })
              }
              placeholder="Tu Nickname"
              className="bg-transparent font-extrabold text-base text-ink focus:outline-none w-36 text-center"
            />
          </div>

          <div className="relative flex items-center justify-center w-full">
            <button
              type="button"
              onClick={() => {
                setFlipPreview((f) => !f);
                cycleSpecies(-1);
              }}
              title="Especie anterior"
              className="cartoon-btn w-11 h-11 bg-[#FFDF59] hover:bg-[#ffe885] text-ink flex items-center justify-center rounded-2xl z-20"
            >
              <ChevronLeft className="w-7 h-7 stroke-[3]" />
            </button>

            <div className="flex flex-col items-center mx-2">
              <div className="-mb-7 relative z-20">
                <PlushieAvatar
                  color={customization.color}
                  species={customization.species}
                  outfit={customization.outfit}
                  accessory={customization.accessory}
                  emote={customization.emote}
                  flipX={flipPreview}
                  size={250}
                />
              </div>
              <CircusPodium size="lg" highlighted />
                <div aria-live="polite" className="max-w-[248px] text-center rounded-2xl border-[3px] border-ink bg-[#FFF1CF] px-3 py-2 shadow-cartoon-sm text-ink">
                  <strong className="block text-lg font-black">{star.label}</strong>
                  <span className="block text-sm font-bold leading-tight">{star.bio}</span>
                </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFlipPreview((f) => !f);
                cycleSpecies(1);
              }}
              title="Siguiente especie"
              className="cartoon-btn w-11 h-11 bg-[#FFDF59] hover:bg-[#ffe885] text-ink flex items-center justify-center rounded-2xl z-20"
            >
              <ChevronRight className="w-7 h-7 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Columna Derecha: Tablero Pergamino 3x2 + Colores + Boleto ★ GUARDAR ★ */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-[#F7E5CA] border-4 border-ink rounded-3xl p-4 sm:p-5 shadow-cartoon">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#5A2D18] mb-3 flex items-center justify-between">
              <span>
                {category === 'species' && 'Elenco de Moxter'}
                {category === 'fur' && 'Tinte de Pelaje Pastel'}
                {category === 'outfit' && 'Vestimenta Marginal'}
                {category === 'accessory' && 'Sombreros y Chatarra'}
                {category === 'emote' && 'Actitud en el Podio'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FFE07D] border-2 border-ink text-[10px]">
                DESBLOQUEADO
              </span>
            </div>

            {/* Cuadrícula 3x2 dinámica según categoría */}
            {category === 'species' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[45vh] overflow-y-auto p-1">
                {PLUSHIE_SPECIES_LIST.map((sp) => {
                  const selected = customization.species === sp.id;
                  return (
                    <button
                      key={sp.id}
                      aria-pressed={selected}
                      title={sp.bio}
                      type="button"
                      onClick={() => {
                        soundFx.playBoing();
                        pick(sp);
                      }}
                      className={`min-w-0 p-1 rounded-2xl border-[3px] border-ink flex flex-col items-center gap-1 transition ${
                        selected
                          ? 'bg-[#FFF5B8] ring-4 ring-[#FFCF48] -translate-y-0.5 shadow-cartoon-sm'
                          : 'bg-[#EAD2B3] hover:bg-[#F3DFC4]'
                      }`}
                    >
                      <PlushieAvatar species={sp.id} color={sp.coat} size={62} animate={false} outfit="none" accessory="none" />
                      <span className="text-xs font-extrabold text-ink">
                        {sp.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {category === 'outfit' && (
              <div className="grid grid-cols-3 gap-2.5">
                {OUTFIT_CATALOG.map((item) => {
                  const selected = customization.outfit === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundFx.playBoing();
                        onChange({ ...customization, outfit: item.id });
                      }}
                      className={`p-3 rounded-2xl border-[3px] border-ink flex flex-col items-center justify-center gap-1.5 text-center transition ${
                        selected
                          ? 'bg-[#FFF5B8] ring-4 ring-[#FFCF48] -translate-y-0.5 shadow-cartoon-sm'
                          : 'bg-[#EAD2B3] hover:bg-[#F3DFC4]'
                      }`}
                    >
                      <span className="text-3xl">
                        {OUTFIT_ICONS[item.id] ?? '👕'}
                      </span>
                      <span className="text-[11px] font-extrabold leading-tight text-ink">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {category === 'accessory' && (
              <div className="grid grid-cols-3 gap-2.5">
                {ACCESSORY_CATALOG.slice(0, 6).map((item) => {
                  const selected = customization.accessory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundFx.playBoing();
                        onChange({
                          ...customization,
                          accessory:
                            customization.accessory === item.id
                              ? 'none'
                              : item.id,
                        });
                      }}
                      className={`p-3 rounded-2xl border-[3px] border-ink flex flex-col items-center justify-center gap-1.5 text-center transition ${
                        selected
                          ? 'bg-[#FFF5B8] ring-4 ring-[#FFCF48] -translate-y-0.5 shadow-cartoon-sm'
                          : 'bg-[#EAD2B3] hover:bg-[#F3DFC4]'
                      }`}
                    >
                      <span className="text-3xl">
                        {ACCESSORY_ICONS[item.id] ?? '🎩'}
                      </span>
                      <span className="text-[11px] font-extrabold leading-tight text-ink">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {category === 'emote' && (
              <div className="grid grid-cols-2 gap-2.5">
                {EMOTE_CATALOG.map((em) => {
                  const selected = customization.emote === em.id;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => {
                        soundFx.playBoing();
                        onChange({ ...customization, emote: em.id });
                      }}
                      className={`p-3 rounded-2xl border-[3px] border-ink text-left transition ${
                        selected
                          ? 'bg-[#FFF5B8] ring-4 ring-[#FFCF48] shadow-cartoon-sm'
                          : 'bg-[#EAD2B3] hover:bg-[#F3DFC4]'
                      }`}
                    >
                      <div className="text-sm font-extrabold text-ink">
                        {em.label}
                      </div>
                      <div className="text-[11px] font-bold text-ink/70 mt-0.5">
                        {em.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {category === 'fur' && (
              <div className="grid grid-cols-4 gap-3 py-2">
                {PLUSHIE_PALETTE.map((sw) => {
                  const selected = customization.color === sw.hex;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => {
                        soundFx.playTick(false);
                        onChange({ ...customization, color: sw.hex });
                      }}
                      className="flex flex-col items-center gap-1"
                    >
                      <span
                        style={{ backgroundColor: sw.hex }}
                        className={`w-11 h-11 rounded-full border-[3px] border-ink transition ${
                          selected
                            ? 'ring-4 ring-[#FFCF48] scale-110'
                            : 'hover:scale-105'
                        }`}
                      />
                      <span className="text-[10px] font-extrabold text-ink truncate max-w-full">
                        {sw.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Barra inferior permanente de colores de pelaje (como en el concept art) */}
            <div className="mt-4 pt-3 border-t-2 border-ink/15 flex items-center justify-center gap-2.5 flex-wrap">
              {PLUSHIE_PALETTE.slice(0, 6).map((swatch) => {
                const active = customization.color === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.name}
                    onClick={() =>
                      onChange({ ...customization, color: swatch.hex })
                    }
                    style={{ backgroundColor: swatch.hex }}
                    className={`w-9 h-9 rounded-full border-[3px] border-ink transition ${
                      active
                        ? 'ring-4 ring-[#FFDF59] scale-110'
                        : 'hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Boleto Dorado Inferior Derecho: ★ GUARDAR ★ */}
          <button
            type="button"
            onClick={() => {
              soundFx.playMoxterSpell();
              onSaveAndBack();
            }}
            className="ticket-btn w-full py-3.5 px-6 text-2xl sm:text-3xl flex items-center justify-center gap-3"
          >
            <span className="text-[#FF5C93] text-xl">★</span>
            GUARDAR
            <span className="text-[#FF5C93] text-xl">★</span>
          </button>
        </div>
      </div>
    </TheaterStageContainer>
  );
};
