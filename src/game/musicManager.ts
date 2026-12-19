const STORAGE_MUSIC_VOL_KEY = 'moxter_music_vol';
const STORAGE_MASTER_MUTE_KEY = 'moxter_master_muted';

class MusicManager {
  private audio: HTMLAudioElement | null = null;
  private currentTrack: string | null = null;
  private pendingTrack: string | null = null;
  private baseVolume = 0.5;
  private duckingMultiplier = 1.0;
  private speedRate = 1.0;
  private muted = false;
  private fadeTimer: number | null = null;
  private transitionSeq = 0;
  private listenersAttached = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedVol = localStorage.getItem(STORAGE_MUSIC_VOL_KEY);
      if (savedVol !== null) {
        const parsed = parseFloat(savedVol);
        if (!Number.isNaN(parsed)) {
          this.baseVolume = Math.max(0, Math.min(1, parsed));
        }
      }
      const savedMuted = localStorage.getItem(STORAGE_MASTER_MUTE_KEY);
      if (savedMuted === 'true') {
        this.muted = true;
      }
      this.attachAutoplayUnlockListeners();
    }
  }

  private attachAutoplayUnlockListeners() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    const handleUserGesture = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('keydown', handleUserGesture, { passive: true });
    window.addEventListener('touchstart', handleUserGesture, { passive: true });
  }

  private computeEffectiveVolume(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.baseVolume * this.duckingMultiplier));
  }

  private applyAudioSettings() {
    if (!this.audio) return;
    this.audio.muted = this.muted;
    this.audio.volume = this.computeEffectiveVolume();
    this.audio.playbackRate = this.speedRate;
  }

  private clearFadeTimer() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeOutAndStop(audioEl: HTMLAudioElement, durationMs = 220): Promise<void> {
    return new Promise((resolve) => {
      this.clearFadeTimer();
      if (audioEl.paused || audioEl.volume <= 0.01) {
        audioEl.pause();
        resolve();
        return;
      }

      const startVol = audioEl.volume;
      const steps = 8;
      const stepMs = Math.max(15, Math.floor(durationMs / steps));
      let currentStep = 0;

      this.fadeTimer = window.setInterval(() => {
        currentStep += 1;
        const progress = currentStep / steps;
        audioEl.volume = Math.max(0, startVol * (1 - progress));
        if (currentStep >= steps) {
          this.clearFadeTimer();
          audioEl.pause();
          resolve();
        }
      }, stepMs);
    });
  }

  private startPlayback(trackPath: string, seq: number) {
    if (seq !== this.transitionSeq || typeof window === 'undefined') return;

    const nextAudio = new Audio(trackPath);
    nextAudio.loop = true;
    nextAudio.preload = 'auto';
    nextAudio.muted = this.muted;
    nextAudio.volume = this.computeEffectiveVolume();
    nextAudio.playbackRate = this.speedRate;

    this.audio = nextAudio;
    this.currentTrack = trackPath;

    const playPromise = nextAudio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (seq === this.transitionSeq) {
            this.pendingTrack = null;
          }
        })
        .catch(() => {
          // Autoplay bloqueado por el navegador: reintentar en la primera interacción del usuario
          if (seq === this.transitionSeq) {
            this.pendingTrack = trackPath;
          }
        });
    }
  }

  public play(trackPath: string) {
    if (typeof window === 'undefined') return;

    // Si ya es la misma pista, no reiniciar desde 0
    if (this.currentTrack === trackPath && this.audio) {
      this.applyAudioSettings();
      if (this.audio.paused && !this.muted) {
        this.audio.play().catch(() => {
          this.pendingTrack = trackPath;
        });
      }
      return;
    }

    const seq = ++this.transitionSeq;
    this.pendingTrack = trackPath;

    if (this.audio) {
      const prevAudio = this.audio;
      this.audio = null;
      this.fadeOutAndStop(prevAudio, 200).then(() => {
        this.startPlayback(trackPath, seq);
      });
    } else {
      this.startPlayback(trackPath, seq);
    }
  }

  public unlock() {
    if (typeof window === 'undefined' || this.muted) return;

    const targetTrack = this.pendingTrack || this.currentTrack;
    if (!targetTrack) return;

    if (this.audio && this.currentTrack === targetTrack) {
      if (this.audio.paused) {
        this.applyAudioSettings();
        this.audio
          .play()
          .then(() => {
            this.pendingTrack = null;
          })
          .catch(() => {
            // Seguirá pendiente hasta otro gesto válido
          });
      } else {
        this.pendingTrack = null;
      }
    } else {
      this.play(targetTrack);
    }
  }

  public setVolume(volume: number) {
    this.baseVolume = Math.max(0, Math.min(1, volume));
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_MUSIC_VOL_KEY, String(this.baseVolume));
    }
    this.applyAudioSettings();
  }

  public getVolume(): number {
    return this.baseVolume;
  }

  public setDucking(multiplier: number) {
    this.duckingMultiplier = Math.max(0, Math.min(1.5, multiplier));
    this.applyAudioSettings();
  }

  public getDucking(): number {
    return this.duckingMultiplier;
  }

  public setSpeed(rate: number) {
    this.speedRate = Math.max(0.5, Math.min(2.0, rate));
    this.applyAudioSettings();
  }

  public getSpeed(): number {
    return this.speedRate;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_MASTER_MUTE_KEY, String(muted));
    }
    this.applyAudioSettings();
    if (!muted && this.audio && this.audio.paused && this.currentTrack) {
      this.audio.play().catch(() => {
        this.pendingTrack = this.currentTrack;
      });
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stop() {
    this.transitionSeq += 1;
    this.clearFadeTimer();
    this.pendingTrack = null;
    this.currentTrack = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
  }
}

export const musicManager = new MusicManager();
