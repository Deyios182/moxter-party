export type MusicTrack = 'none' | 'menu' | 'lobby' | 'action' | 'suspense';

/**
 * Motor de Audio 100% Procedural (Web Audio API):
 * - Jingle oficial de Volashos Studios
 * - Música de fondo dinámica por escena (Menú, Sala/Guarida, Acción, Suspenso)
 * - Efectos cartoon (boing, maullidos, bufidos, explosiones, golpes Smash, clics UI)
 */
class CartoonSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicMuted = false;
  public musicVolume = 0.42;
  public sfxVolume = 0.85;

  private currentTrack: MusicTrack = 'none';
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private stepIndex = 0;
  private menuAudio: HTMLAudioElement | null = null;
  private sfxCache: Map<string, HTMLAudioElement> = new Map();
  private failedSfx: Set<string> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const mv = localStorage.getItem('moxter_music_vol');
        const sv = localStorage.getItem('moxter_sfx_vol');
        const mm = localStorage.getItem('moxter_master_muted');
        if (mv !== null) this.musicVolume = Math.min(1, Math.max(0, Number(mv)));
        if (sv !== null) this.sfxVolume = Math.min(1, Math.max(0, Number(sv)));
        if (mm === 'true') this.muted = true;
      } catch {
        // ignore
      }
    }
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.min(1, Math.max(0, v));
    if (this.menuAudio) {
      this.menuAudio.volume = this.musicVolume;
    }
    try {
      localStorage.setItem('moxter_music_vol', String(this.musicVolume));
    } catch {
      // ignore
    }
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem('moxter_sfx_vol', String(this.sfxVolume));
    } catch {
      // ignore
    }
  }

  private getMenuAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.menuAudio) {
      this.menuAudio = new Audio('/menu-theme.mp3');
      this.menuAudio.loop = true;
      this.menuAudio.volume = this.musicVolume;
    }
    return this.menuAudio;
  }

  public getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public unlock(): void {
    this.getContext();
    if (
      !this.muted &&
      !this.musicMuted &&
      (this.currentTrack === 'menu' || this.currentTrack === 'lobby')
    ) {
      const audio = this.getMenuAudio();
      if (audio && audio.paused) {
        void audio.play().catch(() => undefined);
      }
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopMusicLoop();
    } else if (!this.musicMuted && this.currentTrack !== 'none') {
      this.startMusicLoop();
    }
  }

  public setMusicMuted(mute: boolean): void {
    this.musicMuted = mute;
    if (mute) {
      this.stopMusicLoop();
    } else if (!this.muted && this.currentTrack !== 'none') {
      this.startMusicLoop();
    }
  }

  public setMusicTrack(track: MusicTrack): void {
    const usesMp3 = track === 'menu' || track === 'lobby';
    const wasMp3 = this.currentTrack === 'menu' || this.currentTrack === 'lobby';
    if (this.currentTrack === track && (this.musicTimer || (usesMp3 && this.menuAudio && !this.menuAudio.paused))) {
      return;
    }
    this.currentTrack = track;
    this.stepIndex = 0;
    if (!usesMp3 || wasMp3 !== usesMp3) {
      this.stopMusicLoop();
    }
    if (track !== 'none' && !this.muted && !this.musicMuted) {
      this.startMusicLoop();
    }
  }

  private stopMusicLoop(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.menuAudio && !this.menuAudio.paused) {
      this.menuAudio.pause();
    }
  }

  private startMusicLoop(): void {
    if (this.currentTrack === 'menu' || this.currentTrack === 'lobby') {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      const audio = this.getMenuAudio();
      if (audio && !this.muted && !this.musicMuted) {
        void audio.play().catch(() => undefined);
      }
      return;
    }

    if (this.menuAudio && !this.menuAudio.paused) {
      this.menuAudio.pause();
    }
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const intervalMs =
      this.currentTrack === 'action'
        ? 165
        : this.currentTrack === 'suspense'
        ? 290
        : 220;

    this.musicTimer = setInterval(() => {
      if (this.muted || this.musicMuted || this.currentTrack === 'none') return;
      const ctx = this.getContext();
      if (!ctx || ctx.state !== 'running') return;
      this.playMusicStep(ctx, this.currentTrack, this.stepIndex++);
    }, intervalMs);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    isMusic = false
  ): void {
    const scale = isMusic ? this.musicVolume * 1.4 : this.sfxVolume;
    const finalVol = volume * scale;
    if (finalVol <= 0.0005) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(finalVol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playMusicStep(
    ctx: AudioContext,
    track: MusicTrack,
    step: number
  ): void {
    if (track === 'menu') {
      // Cabaret travieso de Moxter en Do menor / escala circense
      const bass = [130.81, 0, 196.0, 0, 155.56, 0, 196.0, 0];
      const lead = [
        523.25, 0, 622.25, 587.33, 523.25, 0, 493.88, 392.0,
        523.25, 0, 622.25, 698.46, 622.25, 587.33, 523.25, 0,
      ];
      const b = bass[step % bass.length];
      const l = lead[step % lead.length];
      if (b > 0) this.playTone(ctx, b, 0.17, 'triangle', 0.045, 0, true);
      if (l > 0) this.playTone(ctx, l, 0.15, 'sine', 0.038, 0, true);
    } else if (track === 'lobby') {
      // Loop chill saltarín para Sala de Fiesta y Mi Guarida
      const bass = [164.81, 0, 220.0, 0, 196.0, 0, 246.94, 0];
      const lead = [
        659.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 0,
        523.25, 0, 587.33, 659.25, 587.33, 0, 493.88, 0,
      ];
      const b = bass[step % bass.length];
      const l = lead[step % lead.length];
      if (b > 0) this.playTone(ctx, b, 0.16, 'triangle', 0.04, 0, true);
      if (l > 0) this.playTone(ctx, l, 0.14, 'triangle', 0.03, 0, true);
    } else if (track === 'action') {
      // Ritmo rápido energético para los minijuegos
      const bass = [146.83, 293.66, 174.61, 293.66, 196.0, 293.66, 174.61, 220.0];
      const lead = [
        587.33, 0, 698.46, 783.99, 880.0, 0, 783.99, 698.46,
        587.33, 659.25, 698.46, 0, 880.0, 987.77, 1046.5, 0,
      ];
      const b = bass[step % bass.length];
      const l = lead[step % lead.length];
      if (b > 0) this.playTone(ctx, b, 0.11, 'triangle', 0.05, 0, true);
      if (l > 0) this.playTone(ctx, l, 0.12, 'square', 0.018, 0, true);
    } else if (track === 'suspense') {
      // Pulso tenso grave para ¡Apaguen las Luces!
      const pulse = [98.0, 0, 0, 103.83, 98.0, 0, 116.54, 0];
      const p = pulse[step % pulse.length];
      if (p > 0) this.playTone(ctx, p, 0.24, 'sine', 0.065, 0, true);
      if (step % 8 === 4) this.playTone(ctx, 740, 0.08, 'sine', 0.016, 0, true);
    }
  }

  /**
   * Jingle oficial de apertura de VOLASHOS STUDIOS.
   */
  playStudioJingle(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [
      { f: 392.0, d: 0.14, t: 0.0, w: 'triangle' as OscillatorType },
      { f: 493.88, d: 0.14, t: 0.11, w: 'triangle' as OscillatorType },
      { f: 587.33, d: 0.16, t: 0.22, w: 'triangle' as OscillatorType },
      { f: 783.99, d: 0.42, t: 0.34, w: 'sawtooth' as OscillatorType },
      { f: 1174.66, d: 0.35, t: 0.46, w: 'sine' as OscillatorType },
    ];
    notes.forEach((n) => {
      this.playTone(
        ctx,
        n.f,
        n.d,
        n.w,
        n.w === 'sawtooth' ? 0.08 : 0.14,
        n.t
      );
    });
  }

  playUiClick(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
    gain.gain.setValueAtTime(0.09 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playPowerup(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.playTone(ctx, 523.25, 0.1, 'triangle', 0.12, 0);
    this.playTone(ctx, 659.25, 0.1, 'triangle', 0.12, 0.07);
    this.playTone(ctx, 783.99, 0.18, 'triangle', 0.14, 0.14);
  }

  playBoing(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
    gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playCatMeow(urgent = false): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const base = urgent ? 620 : 480;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.62, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(base * 0.88, now + 0.34);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(1750, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.34);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22 * this.sfxVolume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playCatHiss(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2400, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playBombPass(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
    gain.gain.setValueAtTime(0.22 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playMoxterSpell(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [330, 495, 660, 990];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.25, t + 0.14);
      gain.gain.setValueAtTime(0.14 * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playTick(urgent = false): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(urgent ? 980 : 700, now);
    gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playComicExplosion(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.42);
    subGain.gain.setValueAtTime(0.32 * this.sfxVolume, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.46);

    const bufferSize = ctx.sampleRate * 0.35;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] =
        (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25 * this.sfxVolume, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  playVictoryFanfare(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18 * this.sfxVolume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  /**
   * Reproduce un archivo SFX en public/sfx/ usando caché + cloneNode() para permitir
   * sonidos simultáneos sin cortarse. Si el archivo no existe o falla, ejecuta el
   * fallback sintetizado con Web Audio API sin lanzar errores.
   */
  public playSfxFile(path: string, volume = 1, fallback?: () => void): void {
    if (this.muted || typeof window === 'undefined') return;
    if (this.failedSfx.has(path)) {
      fallback?.();
      return;
    }

    let baseAudio = this.sfxCache.get(path);
    if (!baseAudio) {
      baseAudio = new Audio(path);
      baseAudio.preload = 'auto';
      baseAudio.addEventListener('error', () => {
        this.failedSfx.add(path);
      });
      this.sfxCache.set(path, baseAudio);
    }

    let fallbackTriggered = false;
    const runFallback = () => {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      this.failedSfx.add(path);
      fallback?.();
    };

    try {
      const clone = baseAudio.cloneNode(true) as HTMLAudioElement;
      clone.volume = Math.max(0, Math.min(1, this.sfxVolume * volume));
      clone.addEventListener('error', runFallback, { once: true });
      const playPromise = clone.play();
      if (playPromise !== undefined) {
        playPromise.catch(runFallback);
      }
    } catch {
      runFallback();
    }
  }

  // --- SFX específicos: ¡Apaguen las luces! ---

  public playLightsOut(): void {
    this.playSfxFile('/sfx/apagon.mp3', 1, () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Clic de interruptor
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'square';
      clickOsc.frequency.setValueAtTime(1400, now);
      clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
      clickGain.gain.setValueAtTime(0.18 * this.sfxVolume, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.045);

      // Caída de frecuencia descendente (apagón de energía)
      const dropOsc = ctx.createOscillator();
      const dropGain = ctx.createGain();
      dropOsc.type = 'sawtooth';
      dropOsc.frequency.setValueAtTime(340, now + 0.03);
      dropOsc.frequency.exponentialRampToValueAtTime(42, now + 0.45);
      dropGain.gain.setValueAtTime(0.16 * this.sfxVolume, now + 0.03);
      dropGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      dropOsc.connect(dropGain);
      dropGain.connect(ctx.destination);
      dropOsc.start(now + 0.03);
      dropOsc.stop(now + 0.48);
    });
  }

  public playGunshotDark(): void {
    this.playSfxFile('/sfx/disparo.mp3', 1, () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Ruido filtrado corto
      const bufferSize = Math.floor(ctx.sampleRate * 0.14);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.035));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.2, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.35 * this.sfxVolume, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);

      // Golpe grave
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(170, now);
      thump.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      thumpGain.gain.setValueAtTime(0.36 * this.sfxVolume, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.16);
    });
  }

  public playSpotlightClunk(): void {
    this.playSfxFile('/sfx/foco.mp3', 1, () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.075);
      gain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);

      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(980, now);
      pingGain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      ping.connect(pingGain);
      pingGain.connect(ctx.destination);
      ping.start(now);
      ping.stop(now + 0.065);
    });
  }

  public playTensionHeartbeat(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.18].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 74 : 62, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.11);
      gain.gain.setValueAtTime((idx === 0 ? 0.16 : 0.11) * this.sfxVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  // --- SFX específicos: El Gato Kamikaze ---

  public playKamikazeMeow(): void {
    this.playSfxFile('/sfx/gato-maullido.mp3', 1, () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.24);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22 * this.sfxVolume, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    });
  }

  public playFuseBeep(urgency = 0): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, urgency));
    const freq = 680 + clamped * 680;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime((0.06 + clamped * 0.05) * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCartoonExplosion(): void {
    this.playSfxFile('/sfx/explosion.mp3', 1, () => {
      this.playComicExplosion();
    });
  }

  public playNearMissWhoosh(): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.2);
    filter.Q.setValueAtTime(2.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}

export const soundFx = new CartoonSoundEngine();
