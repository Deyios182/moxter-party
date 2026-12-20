import { attic, furniture } from '../game/homeArt';
import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Hammer,
  Lock,
  ShoppingBag,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import type { PlayerCustomization } from '../types/game';
import {
  ARTIFACT_CATALOG,
  type HomeArtifactCatalogId,
  type HomeRoomExpansion,
  type PersistentUserProfile,
  type PlacedFurniture,
} from '../types/social';
import {
  buyHomeArtifactWithCoins,
  grantGameplayArtifact,
  saveUserProfile,
  unlockHomeExpansion,
  updatePlacedFurniture,
} from '../firebase/socialService';
import { soundFx } from '../game/soundEffects';
import { FullscreenButton } from './FullscreenButton';
import { PlushieAvatar } from './PlushieAvatar';
import {
  MoxterLogoBadge,
  StageHeaderBanner,
  TheaterStageContainer,
} from './StageDecor';

interface DimensionalHomeProps {
  customization: PlayerCustomization;
  userProfile: PersistentUserProfile;
  onProfileChange: (next: PersistentUserProfile) => void;
  onAcceptPublicSummon: () => Promise<void>;
  onBackToMenu: () => void;
}

const TV_CHANNELS = [
  '📺 Canal 404: «Cocinando Mermelada con Peluches Explosivos — Temporada 9»',
  '📺 Canal Renta: «Documental: 100 excusas dimensionales para evadir al casero»',
  '📺 Canal Patito: «CUAC. CUAC. CUAC. (Transmisión hipnótica desde el vacío)»',
  '📺 Televentas Moxter: «¡Compre 1 calcetín usado y lleve 0 de regalo!»',
];

const SURPRISE_REWARDS: HomeArtifactCatalogId[] = [
  'talking_fridge',
  'dimensional_tv',
  'portal_toilet',
];

const HOME_SHOP_CATALOG: { id: HomeArtifactCatalogId; cost: number }[] = [
  { id: 'pet_rubber_duck', cost: 280 },
  { id: 'carnival_sofa', cost: 220 },
  { id: 'scrap_arcade', cost: 350 },
  { id: 'jam_trophy', cost: 400 },
];

export const DimensionalHome: React.FC<DimensionalHomeProps> = ({
  customization,
  userProfile,
  onProfileChange,
  onAcceptPublicSummon,
  onBackToMenu,
}) => {
  const [currentRoom, setCurrentRoom] =
    useState<HomeRoomExpansion>('pocket_attic');
  const [avatarPos, setAvatarPos] = useState<{ x: number; y: number }>({
    x: 48,
    y: 58,
  });
  const [editMode, setEditMode] = useState(false);
  const [selectedToPlace, setSelectedToPlace] = useState<string | null>(null);
  const [interactionMsg, setInteractionMsg] = useState<string>(
    'Haz clic en el suelo para caminar por tu guarida o toca tus artefactos para interactuar.'
  );
  const [tvChannelIdx, setTvChannelIdx] = useState(0);
  const [showHomeShop, setShowHomeShop] = useState(false);

  // Convocatoria pública aleatoria ("¡Moxter te necesita!")
  const [showPublicSummon, setShowPublicSummon] = useState(false);

  // Desafío Sorpresa de Moxter ("Todo o Nada")
  const [surpriseOffer, setSurpriseOffer] =
    useState<HomeArtifactCatalogId | null>(null);
  const [todoONadaBombs, setTodoONadaBombs] = useState<
    { id: number; x: number; y: number }[]
  >([]);
  const [todoONadaTimer, setTodoONadaTimer] = useState<number>(0);

  // Minijuego casero de la Máquina Arcade
  const [arcadeActive, setArcadeActive] = useState(false);
  const [arcadeDuckPos, setArcadeDuckPos] = useState({ x: 50, y: 50 });
  const [arcadeScore, setArcadeScore] = useState(0);
  const [arcadeTimeLeft, setArcadeTimeLeft] = useState(0);

  // Disparar una Convocatoria Pública sorpresa mientras el usuario decora/explora
  useEffect(() => {
    if (editMode || arcadeActive || showHomeShop || surpriseOffer || todoONadaBombs.length) return;
    const timer = setTimeout(() => {
      soundFx.playMoxterSpell();
      setShowPublicSummon(true);
    }, 14000);
    return () => clearTimeout(timer);
  }, [editMode, arcadeActive, showHomeShop, surpriseOffer, todoONadaBombs.length]);

  // Temporizador del Desafío "Todo o Nada"
  useEffect(() => {
    if (todoONadaTimer <= 0 || todoONadaBombs.length === 0) return;
    const id = setInterval(() => {
      setTodoONadaTimer((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        if (next <= 0) {
          soundFx.playComicExplosion();
          setTodoONadaBombs([]);
          setSurpriseOffer(null);
          setInteractionMsg(
            '💥 ¡TIEMPO AGOTADO EN TODO O NADA! Moxter se quedó con tus 150 fichas para pagar el alquiler.'
          );
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [todoONadaTimer, todoONadaBombs.length]);

  // El tiempo sigue corriendo aunque cambie el marcador.
  useEffect(() => {
    if (!arcadeActive) return;
    const end = Date.now() + 10000;
    const timer = setInterval(() => {
      setArcadeTimeLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    }, 100);
    return () => clearInterval(timer);
  }, [arcadeActive]);

  useEffect(() => {
    if (!arcadeActive || arcadeTimeLeft > 0) return;
    setArcadeActive(false);
    const earned = arcadeScore * 12;
    if (earned > 0) {
      const nextP = { ...userProfile, coins: userProfile.coins + earned };
      onProfileChange(nextP);
      void saveUserProfile(nextP);
    }
    soundFx.playVictoryFanfare();
    setInteractionMsg(`¡Fin del arcade! Atrapaste ${arcadeScore} patitos y ganaste ${earned} fichas.`);
  }, [arcadeActive, arcadeTimeLeft, arcadeScore, userProfile, onProfileChange]);

  const placedInCurrentRoom = userProfile.placedFurniture.filter(
    (f) => f.room === currentRoom
  );
  const placedIds = new Set(
    userProfile.placedFurniture.map((f) => f.instanceId)
  );
  const unplacedInventory = userProfile.inventory.filter(
    (i) => !placedIds.has(i.instanceId)
  );
  const picked = userProfile.inventory.find(i => i.instanceId === selectedToPlace);
  useEffect(() => { setSelectedToPlace(null); }, [currentRoom]);

  const handleFloorClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(
      88,
      Math.max(12, Math.round(((e.clientX - rect.left) / rect.width) * 100))
    );
    const py = Math.min(
      82,
      Math.max(40, Math.round(((e.clientY - rect.top) / rect.height) * 100))
    );

    if (editMode && !selectedToPlace) {
      setInteractionMsg('Selecciona un mueble o elige uno del baúl.');
      return;
    }
    if (editMode && selectedToPlace) {
      const invItem = userProfile.inventory.find(
        (i) => i.instanceId === selectedToPlace
      );
      if (invItem) {
        soundFx.playBoing();
        const nextFurniture: PlacedFurniture[] = [
          ...userProfile.placedFurniture.filter(
            (f) => f.instanceId !== invItem.instanceId
          ),
          {
            instanceId: invItem.instanceId,
            catalogId: invItem.catalogId,
            x: px,
            y: py,
            room: currentRoom,
          },
        ];
        const updated = await updatePlacedFurniture(userProfile, nextFurniture);
        onProfileChange(updated);
        setSelectedToPlace(null);
        setInteractionMsg(
          `✨ Colocaste «${ARTIFACT_CATALOG[invItem.catalogId].name}» en tu guarida.`
        );
      }
      return;
    }

    setAvatarPos({ x: px, y: py });
  };

  const handleInteractArtifact = async (
    e: React.MouseEvent,
    placed: PlacedFurniture
  ) => {
    e.stopPropagation();
    const def = ARTIFACT_CATALOG[placed.catalogId];

    if (editMode) {
      if (selectedToPlace !== placed.instanceId) {
        setSelectedToPlace(placed.instanceId);
        setInteractionMsg('Toca el piso para moverlo o vuelve a tocar el objeto para guardarlo.');
        return;
      }
      setSelectedToPlace(null);
      soundFx.playTick(false);
      const nextF = userProfile.placedFurniture.filter(
        (f) => f.instanceId !== placed.instanceId
      );
      const updated = await updatePlacedFurniture(userProfile, nextF);
      onProfileChange(updated);
      setInteractionMsg(`📦 Guardaste «${def.name}» en tu baúl.`);
      return;
    }

    setAvatarPos({
      x: Math.min(86, placed.x + 6),
      y: Math.min(84, placed.y + 4),
    });
    soundFx.playBoing();

    if (placed.catalogId === 'dimensional_tv') {
      const nextIdx = (tvChannelIdx + 1) % TV_CHANNELS.length;
      setTvChannelIdx(nextIdx);
      setInteractionMsg(TV_CHANNELS[nextIdx]);
      return;
    }

    if (placed.catalogId === 'portal_toilet') {
      soundFx.playMoxterSpell();
      const targetRoom: HomeRoomExpansion =
        currentRoom === 'secret_toilet_room'
          ? 'pocket_attic'
          : 'secret_toilet_room';
      if (!userProfile.unlockedRooms.includes('secret_toilet_room')) {
        const nextP: PersistentUserProfile = {
          ...userProfile,
          unlockedRooms: [...userProfile.unlockedRooms, 'secret_toilet_room'],
        };
        onProfileChange(nextP);
        await saveUserProfile(nextP);
      }
      setCurrentRoom(targetRoom);
      setInteractionMsg(
        targetRoom === 'secret_toilet_room'
          ? '🚽🌀 ¡FLUSH! El Inodoro-Portal te transportó a la Bóveda Secreta Sub-Dimensional.'
          : '🚽🌀 Regresaste por las tuberías astrales a tu Ático de Bolsillo.'
      );
      return;
    }

    if (placed.catalogId === 'scrap_arcade') {
      setArcadeScore(0);
      setArcadeTimeLeft(10);
      setArcadeDuckPos({ x: 35, y: 45 });
      setArcadeActive(true);
      return;
    }

    setInteractionMsg(`${def.emoji} ${def.name}: ${def.interactiveHint ?? def.description}`);
  };

  const triggerMoxterSurprisePortal = () => {
    soundFx.playMoxterSpell();
    const ownedSet = new Set(userProfile.inventory.map((i) => i.catalogId));
    const missing = SURPRISE_REWARDS.find((id) => !ownedSet.has(id));
    const pick =
      missing ??
      SURPRISE_REWARDS[Math.floor(Math.random() * SURPRISE_REWARDS.length)];
    setSurpriseOffer(pick);
  };

  const startTodoONadaTrial = async () => {
    if (!surpriseOffer) return;
    if (userProfile.coins < 150) {
      setInteractionMsg(
        '⚠️ Necesitas al menos 150 ★ fichas para aceptar la apuesta Todo o Nada de Moxter.'
      );
      setSurpriseOffer(null);
      return;
    }

    // Descontar la apuesta de entrada ("Todo o Nada")
    const stakedProfile = {
      ...userProfile,
      coins: userProfile.coins - 150,
    };
    onProfileChange(stakedProfile);
    await saveUserProfile(stakedProfile);

    const bombs = Array.from({ length: 6 }, (_, idx) => ({
      id: idx + 1,
      x: Math.round(18 + Math.random() * 64),
      y: Math.round(24 + Math.random() * 52),
    }));
    setTodoONadaBombs(bombs);
    setTodoONadaTimer(6.5);
  };

  const defuseSurpriseBomb = async (bombId: number) => {
    soundFx.playBombPass();
    const remaining = todoONadaBombs.filter((b) => b.id !== bombId);
    setTodoONadaBombs(remaining);

    if (remaining.length === 0 && surpriseOffer) {
      const rewardId = surpriseOffer;
      setTodoONadaTimer(0);
      setSurpriseOffer(null);
      soundFx.playVictoryFanfare();
      const { nextProfile } = await grantGameplayArtifact(
        userProfile,
        rewardId,
        220
      );
      onProfileChange(nextProfile);
      setInteractionMsg(
        `🎉 ¡GANASTE EL TODO O NADA! Recuperaste tus fichas + ganaste «${ARTIFACT_CATALOG[rewardId].name}» (ábrelo en Decorar).`
      );
    }
  };

  const handleUnlockGarden = async () => {
    try {
      soundFx.playMoxterSpell();
      const next = await unlockHomeExpansion(
        userProfile,
        'astral_garden',
        350
      );
      onProfileChange(next);
      setCurrentRoom('astral_garden');
      setInteractionMsg('🌿✨ ¡Ampliaste tu hogar con el Jardín Astral Exterior!');
    } catch (err: unknown) {
      setInteractionMsg(
        err instanceof Error ? err.message : 'No se pudo desbloquear.'
      );
    }
  };

  const handleBuyShopItem = async (
    catalogId: HomeArtifactCatalogId,
    cost: number
  ) => {
    try {
      soundFx.playBoing();
      const next = await buyHomeArtifactWithCoins(userProfile, catalogId, cost);
      onProfileChange(next);
      setInteractionMsg(
        `🛍️ Compraste «${ARTIFACT_CATALOG[catalogId].name}». Activa «Decorar» para colocarlo en tu sala.`
      );
    } catch (err: unknown) {
      setInteractionMsg(
        err instanceof Error ? err.message : 'Fichas insuficientes.'
      );
    }
  };

  const roomStyle =
    currentRoom === 'astral_garden'
      ? 'bg-gradient-to-b from-[#2A1B4E] via-[#3A5A40] to-[#588157]'
      : currentRoom === 'secret_toilet_room'
      ? 'bg-gradient-to-b from-[#1A1423] via-[#3D2645] to-[#5C374C]'
      : 'bg-gradient-to-b from-[#6F325C] via-[#9E4E76] to-[#DF8C7D]';

  return (
    <TheaterStageContainer>
      {/* Cabecera Superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MoxterLogoBadge onClick={onBackToMenu} />
          <button
            type="button"
            onClick={onBackToMenu}
            className="plank-btn px-3.5 py-2 bg-[#E5B8F4] text-ink text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            MENÚ
          </button>
        </div>

        <StageHeaderBanner title="MI GUARIDA" />

        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="px-3.5 py-2 rounded-2xl bg-[#F7E5CA] border-[3px] border-ink shadow-cartoon-sm flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#D97706]" />
            <span className="font-extrabold text-xs text-ink">
              {userProfile.wins} Victorias
            </span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#FFE07D] border-[3px] border-ink shadow-cartoon-sm flex items-center gap-1.5">
            <span className="font-extrabold text-sm text-ink">★</span>
            <span className="font-display text-xl text-[#3B1D0A] pt-0.5">
              {userProfile.coins}
            </span>
          </div>
        </div>
      </div>

      {/* Selector de Habitaciones / Ampliaciones + Botones de Acción */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentRoom('pocket_attic')}
            className={`cartoon-btn px-3.5 py-1.5 text-xs ${
              currentRoom === 'pocket_attic'
                ? 'bg-[#FFCF48] text-ink'
                : 'bg-white text-ink'
            }`}
          >
            🏠 Ático Inicial
          </button>

          {userProfile.unlockedRooms.includes('astral_garden') ? (
            <button
              type="button"
              onClick={() => setCurrentRoom('astral_garden')}
              className={`cartoon-btn px-3.5 py-1.5 text-xs ${
                currentRoom === 'astral_garden'
                  ? 'bg-[#94E8B4] text-ink'
                  : 'bg-white text-ink'
              }`}
            >
              🌿 Jardín Astral
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleUnlockGarden()}
              className="cartoon-btn px-3.5 py-1.5 text-xs bg-[#E9D5FF] hover:bg-[#d8b4fe] text-ink flex items-center gap-1"
            >
              <Lock className="w-3.5 h-3.5" />
              Ampliar Jardín (350 ★)
            </button>
          )}

          {userProfile.unlockedRooms.includes('secret_toilet_room') && (
            <button
              type="button"
              onClick={() => setCurrentRoom('secret_toilet_room')}
              className={`cartoon-btn px-3.5 py-1.5 text-xs ${
                currentRoom === 'secret_toilet_room'
                  ? 'bg-[#C76BFF] text-white'
                  : 'bg-white text-ink'
              }`}
            >
              🚽 Bóveda Secreta
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditMode((v) => !v);
              setSelectedToPlace(null);
            }}
            className={`cartoon-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 ${
              editMode ? 'bg-[#C5F846] text-ink' : 'bg-[#FFF7EC] text-ink'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            {editMode ? 'Terminar Decoración' : 'Decorar Guarida'}
          </button>

          <button
            type="button"
            onClick={() => setShowHomeShop(true)}
            className="cartoon-btn px-3.5 py-1.5 text-xs bg-[#95E5C8] text-ink flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Muebles
          </button>

          <button
            type="button"
            onClick={triggerMoxterSurprisePortal}
            className="cartoon-btn px-3.5 py-1.5 text-xs bg-[#FFCF48] text-ink flex items-center gap-1.5"
            title="Probar aparición sorpresa de Moxter con desafío Todo o Nada"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Desafío Moxter
          </button>

          <button
            type="button"
            onClick={() => setShowPublicSummon(true)}
            className="cartoon-btn px-3.5 py-1.5 text-xs bg-[#E5B8F4] text-ink flex items-center gap-1.5"
            title="Ver convocatoria pública aleatoria"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Convocatoria
          </button>
        </div>
      </div>

      {/* Habitación Interactiva 2D + Baúl Lateral en modo Decorar */}
      <div className="my-3 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div
          onClick={(e) => void handleFloorClick(e)}
          className={`${
            editMode ? 'lg:col-span-8' : 'lg:col-span-12'
          } relative min-h-[360px] sm:min-h-[410px] rounded-3xl border-4 border-ink shadow-cartoon overflow-hidden cursor-pointer select-none ${roomStyle}`}
        >
            {currentRoom === 'pocket_attic' && (
              <img alt="" src={attic} draggable={false} className="absolute inset-0 w-full h-full pointer-events-none" />
            )}
            {editMode && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
                style={{ background: 'radial-gradient(#fff8 1.5px,transparent 2px) 0 0/26px 26px' }} />
            )}

          {/* Muebles y Artefactos colocados en esta habitación */}
          {placedInCurrentRoom.map((item) => {
            const def = ARTIFACT_CATALOG[item.catalogId];
            return (
              <button
                key={item.instanceId}
                type="button"
                  title={def.name}
                  aria-label={def.name}
                  aria-pressed={editMode && selectedToPlace === item.instanceId}
                  onClick={(e) => void handleInteractArtifact(e, item)}
                  style={{
                    left: `${item.x}%`,
                    top: `${Math.max(40, item.y)}%`,
                    zIndex: item.catalogId === 'tattered_rug' ? 1 : Math.round(item.y / 5) + 2,
                    transform: 'translate(-50%, -50%)',
                    width: item.catalogId === 'tattered_rug' ? '37%' : item.catalogId === 'carnival_sofa' ? '23%' : '14%',
                    maxWidth: item.catalogId === 'tattered_rug' ? 330 : item.catalogId === 'carnival_sofa' ? 192 : 114,
                  }}
                  className={`absolute group rounded-xl hover:brightness-110 ${selectedToPlace === item.instanceId ? 'ring-4 ring-yellow-300' : ''}`}
                >
                  <img src={furniture[item.catalogId]} alt="" draggable={false}
                    className="pointer-events-none block w-full"
                    style={{ aspectRatio: item.catalogId === 'tattered_rug' ? '3.4' : item.catalogId === 'carnival_sofa' ? '1.55' : '1.14',
                      filter: 'drop-shadow(0 6px 2px #44122f55)' }} />
                  <span className="absolute top-full left-1/2 -translate-x-1/2 rounded-lg px-2 bg-ink text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100">
                    {def.name}
                  </span>
              </button>
            );
          })}

          {/* Tu Personaje Antropomórfico caminando dentro de su Hogar */}
          <div
            style={{
              left: `${avatarPos.x}%`,
              top: `${avatarPos.y}%`,
              transform: 'translate(-50%, -65%)',
            }}
            className="absolute z-20 pointer-events-none transition-all duration-500 ease-out flex flex-col items-center"
          >
            <PlushieAvatar
              color={customization.color}
              species={customization.species}
              outfit={customization.outfit}
              accessory={customization.accessory}
              emote={customization.emote}
              size={142}
            />
            <span className="-mt-3 px-2.5 py-0.5 rounded-full bg-[#FFCF48] border-2 border-ink text-[11px] font-extrabold text-ink shadow-cartoon-sm">
              {customization.name}
            </span>
          </div>

          {/* Minijuego en vivo cuando Moxter lanza el Desafío "Todo o Nada" */}
          {todoONadaBombs.length > 0 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-ink/55 backdrop-blur-xs flex flex-col items-center justify-between p-4"
            >
              <div className="px-5 py-2 rounded-2xl bg-[#FF2A55] text-white border-[3px] border-ink font-extrabold text-sm sm:text-base shadow-cartoon">
                🧨 ¡DESACTIVA LAS {todoONadaBombs.length} BOMBAS DE MOXTER! ({todoONadaTimer.toFixed(1)}s)
              </div>
              {todoONadaBombs.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => void defuseSurpriseBomb(b.id)}
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[#FFCF48] hover:bg-[#C5F846] border-4 border-ink shadow-cartoon text-3xl flex items-center justify-center animate-bounce"
                >
                  🧨
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Panel Lateral del Baúl cuando está activo "Decorar Guarida" */}
        {editMode && (
          <div className="lg:col-span-4 cartoon-card p-4 flex flex-col justify-between max-h-[420px]">
            <div>
              <h3 className="font-extrabold text-base mb-1">
                🎒 Tu Baúl Dimensional ({unplacedInventory.length})
              </h3>
              <p className="text-xs font-bold text-ink/70 mb-3">
                  {picked ? ARTIFACT_CATALOG[picked.catalogId].name + ' · Toca el suelo para colocar o mover.' : 'Elige un objeto del baúl o toca un mueble para moverlo.'}
                </p>
                {picked && (
                  <div className="flex gap-2 mb-2">
                    <button type="button" className="cartoon-btn p-2 bg-white" onClick={() => setSelectedToPlace(null)}>Cancelar</button>
                    {placedIds.has(picked.instanceId) && <button type="button" className="cartoon-btn p-2 bg-[#FFDC65]" onClick={async () => {
                      const next = await updatePlacedFurniture(userProfile, userProfile.placedFurniture.filter(f => f.instanceId !== picked.instanceId));
                      onProfileChange(next);
                      setSelectedToPlace(null);
                    }}>Guardar en baúl</button>}
                  </div>
                )}
                <p className="sr-only">Toca dos veces el mismo mueble para guardarlo.
              </p>

              <div className="space-y-2 overflow-y-auto max-h-[290px] pr-1">
                {unplacedInventory.length === 0 && (
                  <p className="text-xs font-bold text-ink/60 p-3 bg-white rounded-xl border-2 border-dashed border-ink/25">
                    Todos tus objetos están colocados en tus salas. Gana experimentos o desafíos de Moxter para conseguir más.
                  </p>
                )}

                {unplacedInventory.map((entry) => {
                  const def = ARTIFACT_CATALOG[entry.catalogId];
                  const active = selectedToPlace === entry.instanceId;
                  return (
                    <button
                      key={entry.instanceId}
                      type="button"
                      onClick={() => setSelectedToPlace(entry.instanceId)}
                      className={`w-full text-left p-2.5 rounded-2xl border-[2.5px] border-ink flex items-center gap-3 transition ${
                        active
                          ? 'bg-[#C5F846] shadow-cartoon-sm'
                          : 'bg-white hover:bg-[#FFF0D9]'
                      }`}
                    >
                      <span className="text-3xl">{def.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-xs truncate">
                          {def.name}
                        </div>
                        <div className="text-[10px] font-bold text-ink/65">
                          {entry.origin === 'premium'
                            ? '🔒 VIP Protegido (No apostable)'
                            : entry.origin === 'gameplay'
                            ? '⚔️ Obtenido jugando (Apostable)'
                            : '🏠 Objeto inicial'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Barra Inferior de Mensajes de Interacción */}
      <div className="cartoon-card px-4 py-3 bg-[#FFF7EC] flex items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-extrabold text-ink">
          💬 {interactionMsg}
        </p>
      </div>

      {/* CONVOCATORIA PÚBLICA FLOTANTE: "¡Moxter te necesita!" */}
      {showPublicSummon && (
        <div className="fixed bottom-5 right-5 z-50 w-full max-w-sm cartoon-card p-5 bg-[#3A1F3D] text-white border-4 border-[#C5F846] shadow-portal animate-in slide-in-from-bottom-5">
          <div className="flex items-start gap-3">
            <img
              src="/moxter-character.png"
              alt="Moxter"
              className="w-14 h-14 rounded-2xl object-cover object-top bg-[#5A189A] border-2 border-[#FFCF48] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#C5F846]">
                🌀 Portal Entrante
              </div>
              <h3 className="font-display text-2xl text-[#FFCF48] tracking-wide">
                ¡Moxter te necesita!
              </h3>
              <p className="text-xs font-extrabold text-[#E9D5FF]">
                Convocatoria pública · Experimento sorpresa
              </p>
              <p className="text-xs font-bold text-white/80 mt-0.5">
                8 jugadores · 3 rondas
              </p>
              <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5A189A] border border-[#C5F846] text-[11px] font-extrabold text-[#C5F846]">
                🎁 Recompensa misteriosa
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowPublicSummon(false);
                void onAcceptPublicSummon();
              }}
              className="cartoon-btn py-2.5 px-3 bg-[#C5F846] hover:bg-[#d6ff70] text-ink text-xs font-extrabold"
            >
              Explorar convocatoria
            </button>
            <button
              type="button"
              onClick={() => setShowPublicSummon(false)}
              className="cartoon-btn py-2.5 px-3 bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      {/* MODAL DESAFÍO SORPRESA DE MOXTER ("Todo o Nada") */}
      {surpriseOffer && todoONadaBombs.length === 0 && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 text-center">
            <img
              src="/moxter-character.png"
              alt="Moxter"
              className="w-24 h-24 mx-auto rounded-3xl object-cover object-top bg-[#5A189A] border-[3px] border-ink shadow-cartoon-sm mb-3"
            />
            <span className="px-3 py-0.5 rounded-full bg-[#C5F846] border-2 border-ink text-[11px] font-extrabold uppercase">
              🌀 Desafío Sorpresa · Todo o Nada
            </span>
            <h3 className="font-display text-2xl sm:text-3xl text-[#3B1D0A] mt-2">
              ¿TE ATREVES?
            </h3>
            <p className="text-xs sm:text-sm font-extrabold text-ink/85 mt-1">
              «Tengo algo que probablemente no necesitas, pero que definitivamente vas a querer. ¿Te atreves?»
            </p>

            <div className="my-4 p-3.5 rounded-2xl bg-[#F3E8FF] border-[2.5px] border-ink flex items-center gap-3 text-left">
              <span className="text-4xl">
                {ARTIFACT_CATALOG[surpriseOffer].emoji}
              </span>
              <div>
                <div className="text-[11px] font-extrabold uppercase text-[#7B2CBF]">
                  Premio Exclusivo + 220 ★
                </div>
                <div className="font-extrabold text-sm">
                  {ARTIFACT_CATALOG[surpriseOffer].name}
                </div>
                <div className="text-xs font-bold text-ink/70">
                  {ARTIFACT_CATALOG[surpriseOffer].description}
                </div>
              </div>
            </div>

            <p className="text-xs font-bold text-[#9B001C] mb-4">
              ⚠️ Modalidad voluntaria <b>Todo o Nada</b>: apuestas <b>150 ★ fichas</b> a que desactivas 6 bombas en 6.5 segundos.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSurpriseOffer(null)}
                className="cartoon-btn py-3 bg-[#FFE3E8] text-ink text-xs font-extrabold"
              >
                Paso por hoy
              </button>
              <button
                type="button"
                onClick={() => void startTodoONadaTrial()}
                className="ticket-btn py-3 text-lg"
              >
                ¡TODO O NADA!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL MINIJUEGO CASERO DE LA MÁQUINA ARCADE */}
      {arcadeActive && (
        <div className="fixed inset-0 z-50 bg-ink/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-5 bg-[#241134] text-white border-4 border-[#C5F846]">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-2xl text-[#FFCF48]">
                🕹️ ATRAPA AL PATITO
              </span>
              <span className="px-3 py-1 rounded-xl bg-[#FF2A55] border-2 border-ink text-xs font-extrabold">
                ⏱️ {arcadeTimeLeft}s • Puntos: {arcadeScore}
              </span>
            </div>
            <div className="relative h-64 rounded-2xl bg-[#3A1F3D] border-[3px] border-ink overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  soundFx.playBoing();
                  setArcadeScore((s) => s + 1);
                  setArcadeDuckPos({
                    x: Math.round(15 + Math.random() * 70),
                    y: Math.round(18 + Math.random() * 64),
                  });
                }}
                style={{
                  left: `${arcadeDuckPos.x}%`,
                  top: `${arcadeDuckPos.y}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-[#FFCF48] border-[3px] border-ink text-3xl flex items-center justify-center shadow-cartoon-sm active:scale-90 transition-all duration-75"
              >
                🦆
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TIENDA DE MUEBLES CON FICHAS DE JUEGO */}
      {showHomeShop && (
        <div className="fixed inset-0 z-50 bg-ink/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="cartoon-card w-full max-w-md p-6 relative">
            <button
              type="button"
              onClick={() => setShowHomeShop(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-[#FFE3E8] border-2 border-ink"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display text-2xl text-[#3B1D0A] mb-3">
              ★ MUEBLES Y ARTEFACTOS ★
            </h3>
            <div className="space-y-2.5">
              {HOME_SHOP_CATALOG.map(({ id, cost }) => {
                const def = ARTIFACT_CATALOG[id];
                return (
                  <div
                    key={id}
                    className="p-3 rounded-2xl bg-white border-2 border-ink flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-3xl">{def.emoji}</span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs truncate">
                          {def.name}
                        </div>
                        <div className="text-[11px] font-bold text-ink/65">
                          {def.description}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleBuyShopItem(id, cost)}
                      className="cartoon-btn shrink-0 px-3 py-2 bg-[#FFCF48] text-ink text-xs font-extrabold"
                    >
                      {cost} ★
                    </button>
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
