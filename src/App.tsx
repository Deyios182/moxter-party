import React, { useEffect, useRef, useState } from 'react';
import {
  PLUSHIE_PALETTE,
  type MinigameId,
  type PlayerCustomization,
  type RoomData,
} from './types/game';
import {
  ARTIFACT_CATALOG,
  type HomeArtifactCatalogId,
  type PartyMatchMode,
  type PersistentUserProfile,
  type WagerEntry,
} from './types/social';
import {
  addBotToRoom,
  createRoom,
  ensureAuthSession,
  joinPublicConvocatoriaRoom,
  joinRoom,
  leaveRoom,
  removeBotFromRoom,
  returnRoomToLobby,
  setPlayerRoomWager,
  startHotPotatoGame,
  subscribeToRoom,
  syncPlayerCustomizationInRoom,
  toggleMoxterMagic,
  togglePlayerReady,
  updateRoomMatchMode,
  updateRoomMinigame,
  upgradeToGoogleAuth,
  type AuthSession,
} from './firebase/roomService';
import {
  createDefaultUserProfile,
  grantGameplayArtifact,
  loadUserProfile,
  removeLostWagerItem,
  saveUserProfile,
} from './firebase/socialService';
import { MainMenu } from './components/MainMenu';
import { SplashScreen } from './components/SplashScreen';
import { CharacterCustomizer } from './components/CharacterCustomizer';
import { DimensionalHome } from './components/DimensionalHome';
import { LobbyView } from './components/LobbyView';
import { GameScreen } from './components/GameScreen';
import { soundFx } from './game/soundEffects';
import { musicManager } from './game/musicManager';

const PROFILE_STORAGE_KEY = 'moxter_party_profile_v2';

const LOOT_POOL: HomeArtifactCatalogId[] = [
  'jam_trophy',
  'talking_fridge',
  'dimensional_tv',
  'portal_toilet',
  'pet_rubber_duck',
  'carnival_sofa',
];

function loadSavedCustomization(): PlayerCustomization {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<PlayerCustomization>;
      return {
        name: parsed.name || 'MapachePunk',
        color: parsed.color || PLUSHIE_PALETTE[0].hex,
        species: parsed.species || 'raccoon',
        outfit: parsed.outfit || 'punk_vest',
        accessory: parsed.accessory || 'punk_cap',
        emote: parsed.emote || 'rock',
      };
    }
  } catch {
    // ignore
  }
  const randomNum = Math.floor(10 + Math.random() * 89);
  return {
    name: `Mapache${randomNum}`,
    color: PLUSHIE_PALETTE[0].hex,
    species: 'raccoon',
    outfit: 'punk_vest',
    accessory: 'punk_cap',
    emote: 'rock',
  };
}

export const App: React.FC = () => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [userProfile, setUserProfile] = useState<PersistentUserProfile>(() =>
    createDefaultUserProfile('guest')
  );
  const [customization, setCustomization] = useState<PlayerCustomization>(
    loadSavedCustomization
  );
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [showCustomizer, setShowCustomizer] = useState<boolean>(false);
  const [showHome, setShowHome] = useState<boolean>(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [invitedCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const param = new URLSearchParams(window.location.search).get('room') ?? '';
    return param.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4);
  });
  const [room, setRoom] = useState<RoomData | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRewardSummary, setLastRewardSummary] = useState<string | null>(
    null
  );
  const rewardedRoundSignalRef = useRef<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(customization));
    } catch {
      // ignore
    }
  }, [customization]);

  useEffect(() => {
    let active = true;
    ensureAuthSession()
      .then(async (sess) => {
        if (!active) return;
        setSession(sess);
        const loadedProfile = await loadUserProfile(sess.uid);
        if (active) setUserProfile(loadedProfile);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Error al autenticar con Firebase.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!roomCode || !session) return;

    const unsubscribe = subscribeToRoom(roomCode, session.uid, (nextRoom) => {
      if (!nextRoom) {
        setRoom(null);
        setRoomCode(null);
        return;
      }
      setRoom(nextRoom);
    });

    return () => {
      unsubscribe();
    };
  }, [roomCode, session]);

  // Cerrar el ciclo principal: otorgar fichas, artefactos y liquidar apuestas éticas al terminar ronda
  useEffect(() => {
    if (!room || !session || !roomCode) return;
    if (room.status === 'playing') {
      setLastRewardSummary(null);
      return;
    }
    if (room.status !== 'round_end') return;

    const roundKey = `${roomCode}_${room.countdownEndsAt ?? 0}_${room.lastExplosion?.at ?? 'end'}_${room.winnerId ?? 'none'}`;
    if (rewardedRoundSignalRef.current === roundKey) return;
    rewardedRoundSignalRef.current = roundKey;

    const applyMatchProgression = async () => {
      const iWon = room.winnerId === session.uid;
      const baseCoins = iWon ? 150 : 45;
      let workingProfile: PersistentUserProfile = {
        ...userProfile,
        coins: userProfile.coins + baseCoins,
        wins: userProfile.wins + (iWon ? 1 : 0),
        matchesPlayed: userProfile.matchesPlayed + 1,
      };

      const notes: string[] = [`+${baseCoins} ★ fichas`];

      // Liquidación de apuestas de objetos `gameplay`
      const myWager = room.wagers?.[session.uid];
      if (iWon) {
        const otherWagers = Object.values(room.wagers ?? {}).filter(
          (w) => w.uid !== session.uid
        );
        for (const w of otherWagers) {
          const res = await grantGameplayArtifact(workingProfile, w.catalogId);
          workingProfile = res.nextProfile;
          notes.push(`ganaste apuesta «${ARTIFACT_CATALOG[w.catalogId].name}»`);
        }
        // Probabilidad de botín sorpresa de Moxter para tu hogar
        const dropPick =
          LOOT_POOL[Math.floor(Math.random() * LOOT_POOL.length)];
        const dropRes = await grantGameplayArtifact(workingProfile, dropPick);
        workingProfile = dropRes.nextProfile;
        notes.push(`botín «${ARTIFACT_CATALOG[dropPick].name}»`);
      } else if (myWager && room.winnerId) {
        workingProfile = await removeLostWagerItem(
          workingProfile,
          myWager.instanceId
        );
        notes.push(
          `perdiste apuesta «${ARTIFACT_CATALOG[myWager.catalogId].name}»`
        );
      }

      await saveUserProfile(workingProfile);
      setUserProfile(workingProfile);
      setLastRewardSummary(notes.join(' • '));

      if (myWager) {
        await setPlayerRoomWager(roomCode, session.uid, null).catch(
          () => undefined
        );
      }
    };

    void applyMatchProgression();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.status, room?.winnerId, roomCode, session?.uid]);

  const handleSaveCustomizer = () => {
    setShowCustomizer(false);
    if (roomCode && session) {
      void syncPlayerCustomizationInRoom(roomCode, session.uid, customization);
    }
  };

  const handleCreateRoom = async () => {
    setError(null);
    setBusy(true);
    try {
      const activeSession = session ?? (await ensureAuthSession());
      setSession(activeSession);
      const code = await createRoom(activeSession.uid, customization);
      setShowHome(false);
      setRoomCode(code);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo abrir el portal.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinPublicSummon = async () => {
    setError(null);
    setBusy(true);
    try {
      const activeSession = session ?? (await ensureAuthSession());
      setSession(activeSession);
      const pubCode = await joinPublicConvocatoriaRoom(
        activeSession.uid,
        customization
      );
      setShowHome(false);
      setRoomCode(pubCode);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo entrar a la convocatoria pública.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (codeToJoin: string) => {
    setError(null);
    setBusy(true);
    try {
      const activeSession = session ?? (await ensureAuthSession());
      setSession(activeSession);
      const validCode = await joinRoom(
        codeToJoin,
        activeSession.uid,
        customization
      );
      setShowHome(false);
      setRoomCode(validCode);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cruzar el portal.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleUpgrade = async () => {
    setError(null);
    setBusy(true);
    try {
      const upgraded = await upgradeToGoogleAuth();
      setSession(upgraded);
      if (upgraded.displayName) {
        setCustomization((prev) => ({
          ...prev,
          name: upgraded.displayName!.slice(0, 15),
        }));
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo vincular Google Auth.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!roomCode || !session) return;
    const code = roomCode;
    setRoomCode(null);
    setRoom(null);
    await leaveRoom(code, session.uid).catch(() => undefined);
  };

  const handleStartGame = async () => {
    if (!roomCode || !room) return;
    setBusy(true);
    try {
      await startHotPotatoGame(roomCode, room);
    } finally {
      setBusy(false);
    }
  };

  const handleAddBot = async () => {
    if (!roomCode || !room) return;
    await addBotToRoom(roomCode, room);
  };

  const handleRemoveBot = async (botId: string) => {
    if (!roomCode) return;
    await removeBotFromRoom(roomCode, botId);
  };

  const handleToggleReady = async (ready: boolean) => {
    if (!roomCode || !session) return;
    await togglePlayerReady(roomCode, session.uid, ready);
  };

  const handleSelectMinigame = async (minigame: MinigameId) => {
    if (!roomCode) return;
    await updateRoomMinigame(roomCode, minigame);
  };

  const handleSelectMatchMode = async (mode: PartyMatchMode) => {
    if (!roomCode) return;
    await updateRoomMatchMode(roomCode, mode);
  };

  const handleSetWager = async (wager: WagerEntry | null) => {
    if (!roomCode || !session) return;
    await setPlayerRoomWager(roomCode, session.uid, wager);
  };

  const handleToggleMutePlayer = (targetUid: string) => {
    const set = new Set(userProfile.mutedUids ?? []);
    if (set.has(targetUid)) set.delete(targetUid);
    else set.add(targetUid);
    const next = { ...userProfile, mutedUids: Array.from(set) };
    setUserProfile(next);
    void saveUserProfile(next);
  };

  const handleReportOrBlockPlayer = (targetUid: string) => {
    const blocked = new Set(userProfile.blockedUids ?? []);
    const muted = new Set(userProfile.mutedUids ?? []);
    blocked.add(targetUid);
    muted.add(targetUid);
    const next = {
      ...userProfile,
      blockedUids: Array.from(blocked),
      mutedUids: Array.from(muted),
    };
    setUserProfile(next);
    void saveUserProfile(next);
  };

  const handleToggleMoxterMagic = async (enabled: boolean) => {
    if (!roomCode) return;
    await toggleMoxterMagic(roomCode, enabled);
  };

  const handleReturnToLobby = async () => {
    if (!roomCode || !room) return;
    await returnRoomToLobby(roomCode, room);
  };

  // Desbloquear Web Audio y HTMLAudio automáticamente en el primer toque/tecla si el navegador bloqueó el autoplay
  useEffect(() => {
    const unlockOnce = () => {
      soundFx.unlock();
      musicManager.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Cambiar pista musical automáticamente según la pantalla o minijuego
  useEffect(() => {
    if (showSplash || showCustomizer || showHome || !room || !roomCode) {
      musicManager.setSpeed(1.0);
      musicManager.setDucking(1.0);
      musicManager.play('/menu-theme.mp3');
      soundFx.setMusicTrack('none');
      return;
    }

    if (room.status === 'playing') {
      if (room.minigame === 'lights_out') {
        musicManager.setSpeed(1.0);
        musicManager.play('/apaguen-las-luces.mp3');
        soundFx.setMusicTrack('none');
      } else if (room.minigame === 'hot_potato') {
        musicManager.setDucking(1.0);
        musicManager.play('/gato-kamikaze.mp3');
        soundFx.setMusicTrack('none');
      } else {
        musicManager.stop();
        musicManager.setSpeed(1.0);
        musicManager.setDucking(1.0);
        soundFx.setMusicTrack('action');
      }
      return;
    }

    // Lobby o pantalla de resultados: restaurar velocidad y ducking y volver al tema del menú
    musicManager.setSpeed(1.0);
    musicManager.setDucking(1.0);
    musicManager.play('/menu-theme.mp3');
    soundFx.setMusicTrack('none');
  }, [showSplash, showCustomizer, showHome, room?.status, room?.minigame, roomCode]);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (showCustomizer) {
    return (
      <CharacterCustomizer
        customization={customization}
        coins={userProfile.coins}
        onChange={setCustomization}
        onSaveAndBack={handleSaveCustomizer}
      />
    );
  }

  if (showHome && !roomCode) {
    return (
      <DimensionalHome
        customization={customization}
        userProfile={userProfile}
        onProfileChange={setUserProfile}
        onAcceptPublicSummon={handleJoinPublicSummon}
        onBackToMenu={() => setShowHome(false)}
      />
    );
  }

  if (!roomCode || !room || !session) {
    return (
      <MainMenu
        session={session}
        customization={customization}
        coins={userProfile.coins}
        initialJoinCode={invitedCode}
        onOpenFullCustomizer={() => setShowCustomizer(true)}
        onOpenDimensionalHome={() => setShowHome(true)}
        onJoinPublicSummon={handleJoinPublicSummon}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onGoogleUpgrade={handleGoogleUpgrade}
        busy={busy}
        error={error}
      />
    );
  }

  if (room.status === 'lobby') {
    return (
      <LobbyView
        roomCode={roomCode}
        room={room}
        currentUid={session.uid}
        userProfile={userProfile}
        onStartGame={handleStartGame}
        onAddBot={handleAddBot}
        onRemoveBot={handleRemoveBot}
        onToggleReady={handleToggleReady}
        onOpenCustomizer={() => setShowCustomizer(true)}
        onSelectMinigame={handleSelectMinigame}
        onSelectMatchMode={handleSelectMatchMode}
        onSetWager={handleSetWager}
        onToggleMutePlayer={handleToggleMutePlayer}
        onReportOrBlockPlayer={handleReportOrBlockPlayer}
        onToggleMoxterMagic={handleToggleMoxterMagic}
        onLeaveRoom={handleLeaveRoom}
        busy={busy}
      />
    );
  }

  return (
    <GameScreen
      roomCode={roomCode}
      room={room}
      currentUid={session.uid}
      lastRewardSummary={lastRewardSummary}
      onReturnToLobby={handleReturnToLobby}
      onPlayAgain={handleStartGame}
      onLeaveRoom={handleLeaveRoom}
    />
  );
};

export default App;
