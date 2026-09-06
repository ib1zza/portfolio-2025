export type AlertSoundId = "chime" | "click" | "floppy" | "trash";

const LEGACY_ENABLED_KEY = "portfolio-2025-sound-enabled";
const SETTINGS_KEY = "portfolio-2025-sound";

interface SoundSettings {
  enabled: boolean;
  volume: number;
  alertSound: AlertSoundId;
}

const DEFAULT_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 1,
  alertSound: "chime",
};

const ALERT_SOUNDS: AlertSoundId[] = ["chime", "click", "floppy", "trash"];

const clampVolume = (value: number) => Math.min(1, Math.max(0, value));

const readSettings = (): SoundSettings => {
  if (typeof window === "undefined") return { ...DEFAULT_SETTINGS };

  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<SoundSettings> & {
        data?: Partial<SoundSettings>;
        version?: number;
      };
      const data = parsed.data ?? parsed;
      return {
        enabled:
          typeof data.enabled === "boolean"
            ? data.enabled
            : DEFAULT_SETTINGS.enabled,
        volume:
          typeof data.volume === "number"
            ? clampVolume(data.volume)
            : DEFAULT_SETTINGS.volume,
        alertSound: ALERT_SOUNDS.includes(data.alertSound as AlertSoundId)
          ? (data.alertSound as AlertSoundId)
          : DEFAULT_SETTINGS.alertSound,
      };
    }
  } catch {
    // fall through to the legacy boolean key
  }

  const legacy = window.localStorage.getItem(LEGACY_ENABLED_KEY);
  return {
    ...DEFAULT_SETTINGS,
    enabled: legacy === null ? true : legacy === "true",
  };
};

export class SoundManager {
  private audioCtx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private soundEnabled = true;
  private volume = 1;
  private alertSound: AlertSoundId = "chime";
  private hasInitialized = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastFloppyPlayTime = 0;
  private lastScrollPlayTime = 0;
  private listeners = new Set<() => void>();
  private snapshot: SoundSettings = { ...DEFAULT_SETTINGS };

  constructor() {
    const settings = readSettings();
    this.soundEnabled = settings.enabled;
    this.volume = settings.volume;
    this.alertSound = settings.alertSound;
    this.snapshot = settings;
  }

  /**
   * Set up deferred initialization on first user interaction.
   * This is required by modern browsers to allow audio playback.
   */
  public init() {
    if (this.hasInitialized || typeof window === "undefined") return;
    this.hasInitialized = true;

    const startAudio = () => {
      this.ensureAudioContext();
      
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        this.audioCtx.resume().catch((err) => {
          console.error("Failed to resume AudioContext:", err);
        });
      }

      if (this.soundEnabled) {
        this.playStartupChime();
      }

      // Cleanup event listeners
      window.removeEventListener("click", startAudio, { capture: true });
      window.removeEventListener("pointerdown", startAudio, { capture: true });
      window.removeEventListener("keydown", startAudio, { capture: true });
    };

    window.addEventListener("click", startAudio, { capture: true });
    window.addEventListener("pointerdown", startAudio, { capture: true });
    window.addEventListener("keydown", startAudio, { capture: true });

    // Register permanent global listeners for interactive UI sounds
    const isEditable = (el: HTMLElement) => {
      return (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el.isContentEditable
      );
    };

    window.addEventListener("click", () => {
      this.playClickSound();
    }, { capture: true });

    window.addEventListener("scroll", () => {
      this.playScrollSound();
    }, { capture: true, passive: true });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Backspace") {
        const target = e.target as HTMLElement;
        if (target && isEditable(target)) {
          this.playBackspaceSound();
        }
      }
    }, { capture: true });
  }

  /**
   * Helper to ensure AudioContext and noise buffers are created.
   */
  private ensureAudioContext() {
    if (typeof window === "undefined") return;

    if (!this.audioCtx) {
      const AudioContextClass =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }

    if (this.audioCtx && !this.noiseBuffer) {
      // Create a 1-second white noise buffer for clicks/rustles
      const sampleRate = this.audioCtx.sampleRate;
      const bufferSize = sampleRate * 1;
      this.noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.audioCtx && !this.outputGain) {
      this.outputGain = this.audioCtx.createGain();
      this.outputGain.gain.value = this.volume;
      this.outputGain.connect(this.audioCtx.destination);
    }
  }

  private getOutput() {
    this.ensureAudioContext();
    return this.outputGain ?? this.audioCtx?.destination ?? undefined;
  }

  private persist() {
    this.snapshot = {
      enabled: this.soundEnabled,
      volume: this.volume,
      alertSound: this.alertSound,
    };

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LEGACY_ENABLED_KEY, String(this.soundEnabled));
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ version: 1, data: this.snapshot }),
      );
    }

    this.listeners.forEach((listener) => listener());
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): SoundSettings {
    return this.snapshot;
  }

  public getVolume() {
    return this.volume;
  }

  public getAlertSound() {
    return this.alertSound;
  }

  public setVolume(volume: number) {
    this.volume = clampVolume(volume);
    if (this.outputGain) {
      this.outputGain.gain.value = this.volume;
    }
    this.persist();
  }

  public setAlertSound(alertSound: AlertSoundId) {
    this.alertSound = alertSound;
    this.persist();
  }

  public playAlertSound() {
    this.ensureAudioContext();
    if (this.audioCtx?.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    const previous = this.soundEnabled;
    this.soundEnabled = true;
    this.lastFloppyPlayTime = 0;

    try {
      if (this.alertSound === "click") this.playClickSound();
      else if (this.alertSound === "floppy") this.playFloppyWriteSound();
      else if (this.alertSound === "trash") this.playTrashEmptySound();
      else this.playStartupChime();
    } finally {
      this.soundEnabled = previous;
    }
  }

  /**
   * Returns whether sound is currently enabled.
   */
  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  /**
   * Enables or disables sound, saving the preference to LocalStorage.
   */
  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    this.persist();

    // Try to initialize/resume context if turning sound on
    if (enabled) {
      this.ensureAudioContext();
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        this.audioCtx.resume().catch(() => {});
      }
    }
  }

  /**
   * Synthesizes the legendary Macintosh Startup Chime (C-Major chord).
   */
  public playStartupChime() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    // Resume context if suspended (could happen if browser blocked it)
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const duration = 2.5;

    // Frequencies for C3, C4, E4, G4, C5
    const freqs = [130.81, 261.63, 329.63, 392.00, 523.25];

    // Master Gain
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.2, now + 0.05); // Smooth attack
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Simple Delay/Echo Line for volume/space
    const delay = ctx.createDelay();
    delay.delayTime.setValueAtTime(0.15, now);

    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.3, now);

    // Connections:
    // masterGain -> destination (dry)
    masterGain.connect(this.getOutput() as AudioNode);
    // masterGain -> delay -> feedback -> delay (feedback loop)
    masterGain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    // feedback -> destination (wet)
    feedback.connect(this.getOutput() as AudioNode);

    // Synthesize notes
    freqs.forEach((freq) => {
      // 1. Principal triangle oscillator (warm analog tone)
      const oscTriangle1 = ctx.createOscillator();
      oscTriangle1.type = "triangle";
      oscTriangle1.frequency.setValueAtTime(freq, now);
      oscTriangle1.detune.setValueAtTime(-6, now); // Detune left

      // 2. Detuned triangle oscillator (chorus effect)
      const oscTriangle2 = ctx.createOscillator();
      oscTriangle2.type = "triangle";
      oscTriangle2.frequency.setValueAtTime(freq, now);
      oscTriangle2.detune.setValueAtTime(6, now); // Detune right

      // 3. Sine oscillator for pure fundamental tone clarity
      const oscSine = ctx.createOscillator();
      oscSine.type = "sine";
      oscSine.frequency.setValueAtTime(freq, now);
      oscSine.detune.setValueAtTime(0, now);

      // Volume mix per node
      const triGain = ctx.createGain();
      triGain.gain.setValueAtTime(0.4, now);

      const sineGain = ctx.createGain();
      sineGain.gain.setValueAtTime(0.3, now);

      // Connect to master gain
      oscTriangle1.connect(triGain);
      oscTriangle2.connect(triGain);
      oscSine.connect(sineGain);

      triGain.connect(masterGain);
      sineGain.connect(masterGain);

      // Start and Stop
      oscTriangle1.start(now);
      oscTriangle2.start(now);
      oscSine.start(now);

      oscTriangle1.stop(now + duration);
      oscTriangle2.stop(now + duration);
      oscSine.stop(now + duration);
    });
  }

  /**
   * Synthesizes mechanical floppy drive seek & click activity on writes.
   * Throttled to avoid sound overlap chaos during continuous updates.
   */
  public playFloppyWriteSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx || !this.noiseBuffer) return;

    const nowTime = Date.now();
    if (nowTime - this.lastFloppyPlayTime < 400) return;
    this.lastFloppyPlayTime = nowTime;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // 1. Motor Hum (Low frequency triangle)
    const humOsc = ctx.createOscillator();
    humOsc.type = "triangle";
    humOsc.frequency.setValueAtTime(85, now);

    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0, now);
    humGain.gain.linearRampToValueAtTime(0.08, now + 0.02);
    humGain.gain.setValueAtTime(0.08, now + 0.18);
    humGain.gain.linearRampToValueAtTime(0, now + 0.22);

    humOsc.connect(humGain);
    humGain.connect(this.getOutput() as AudioNode);

    humOsc.start(now);
    humOsc.stop(now + 0.22);

    // 2. Head Stepper Clicks (Short Bandpass Noise Bursts)
    const clicksCount = 4;
    const clickInterval = 0.04; // 40ms between stepper clicks

    for (let i = 0; i < clicksCount; i++) {
      const clickTime = now + i * clickInterval;

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(1000 + Math.random() * 300, clickTime);
      bandpass.Q.setValueAtTime(4, clickTime);

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0, clickTime);
      clickGain.gain.linearRampToValueAtTime(0.12, clickTime + 0.002);
      clickGain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.015);

      noiseSource.connect(bandpass);
      bandpass.connect(clickGain);
      clickGain.connect(this.getOutput() as AudioNode);

      noiseSource.start(clickTime);
      noiseSource.stop(clickTime + 0.015);
    }
  }

  /**
   * Synthesizes mechanical keyboard click for Terminal typing.
   */
  public playKeyboardClick() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // Synthesize using two high-frequency sine waves to simulate mechanical contact
    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(2400, now);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1600, now);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0, now);
    clickGain.gain.linearRampToValueAtTime(0.05, now + 0.001);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);

    osc1.connect(clickGain);
    osc2.connect(clickGain);
    clickGain.connect(this.getOutput() as AudioNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.01);
    osc2.stop(now + 0.01);
  }

  /**
   * Synthesizes the trash empty sound (crumpling paper).
   */
  public playTrashEmptySound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx || !this.noiseBuffer) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const burstCount = 8;
    const duration = 0.35;

    for (let i = 0; i < burstCount; i++) {
      // Randomize timing of paper crinkles within the duration
      const burstDelay = Math.random() * (duration - 0.05);
      const burstTime = now + burstDelay;
      const burstDuration = 0.02 + Math.random() * 0.03; // 20-50ms

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      // High frequency bandpass for crisp paper crunching
      bandpass.frequency.setValueAtTime(2500 + Math.random() * 1000, burstTime);
      bandpass.Q.setValueAtTime(1.5, burstTime);

      const burstGain = ctx.createGain();
      const volume = 0.08 + Math.random() * 0.12;
      burstGain.gain.setValueAtTime(0, burstTime);
      burstGain.gain.linearRampToValueAtTime(volume, burstTime + 0.002);
      burstGain.gain.exponentialRampToValueAtTime(0.001, burstTime + burstDuration);

      noiseSource.connect(bandpass);
      bandpass.connect(burstGain);
      burstGain.connect(this.getOutput() as AudioNode);

      noiseSource.start(burstTime);
      noiseSource.stop(burstTime + burstDuration);
    }
  }

  /**
   * Synthesizes short retro pop click sound.
   */
  public playClickSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1000, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

    osc.connect(gain);
    gain.connect(this.getOutput() as AudioNode);

    osc.start(now);
    osc.stop(now + 0.012);
  }

  /**
   * Synthesizes a quick, low-volume tick for scroll feedback, throttled to 20Hz.
   */
  public playScrollSound() {
    if (!this.soundEnabled) return;

    const nowTime = Date.now();
    if (nowTime - this.lastScrollPlayTime < 50) return;
    this.lastScrollPlayTime = nowTime;

    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1600, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.015, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.005);

    osc.connect(gain);
    gain.connect(this.getOutput() as AudioNode);

    osc.start(now);
    osc.stop(now + 0.005);
  }

  /**
   * Synthesizes retro typewriter-like "tock" sound for backspaces.
   */
  public playBackspaceSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

    osc.connect(gain);
    gain.connect(this.getOutput() as AudioNode);

    osc.start(now);
    osc.stop(now + 0.015);
  }

  /**
   * Synthesizes a retro double-tone chime rising in pitch when opening a file or app.
   */
  public playOpenSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // First note
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(600, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.04, now + 0.002);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc1.connect(gain1);
    gain1.connect(this.getOutput() as AudioNode);
    osc1.start(now);
    osc1.stop(now + 0.06);

    // Second note (higher pitch, slightly offset)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(900, now + 0.04);
    gain2.gain.setValueAtTime(0, now + 0.04);
    gain2.gain.linearRampToValueAtTime(0.04, now + 0.042);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc2.connect(gain2);
    gain2.connect(this.getOutput() as AudioNode);
    osc2.start(now + 0.04);
    osc2.stop(now + 0.12);
  }

  /**
   * Synthesizes a retro double-tone chime descending in pitch when closing a file or app.
   */
  public playCloseSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // First note (higher)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(900, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.04, now + 0.002);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc1.connect(gain1);
    gain1.connect(this.getOutput() as AudioNode);
    osc1.start(now);
    osc1.stop(now + 0.06);

    // Second note (lower, slightly offset)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(600, now + 0.04);
    gain2.gain.setValueAtTime(0, now + 0.04);
    gain2.gain.linearRampToValueAtTime(0.04, now + 0.042);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc2.connect(gain2);
    gain2.connect(this.getOutput() as AudioNode);
    osc2.start(now + 0.04);
    osc2.stop(now + 0.12);
  }

  private playBeep(
    frequency: number,
    duration: number,
    type: OscillatorType = "square",
    volume = 0.05,
  ) {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.getOutput() as AudioNode);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playSpaceInvadersShoot() {
    this.playBeep(760, 0.05, "square", 0.035);
  }

  public playSpaceInvadersHit() {
    this.playBeep(180, 0.09, "square", 0.05);
  }

  public playSpaceInvadersPlayerHit() {
    this.playBeep(90, 0.22, "sawtooth", 0.07);
  }

  public playSpaceInvadersGameOver() {
    this.playBeep(140, 0.28, "square", 0.05);
  }

  public playSpaceInvadersWin() {
    this.playBeep(520, 0.12, "square", 0.045);
    this.playBeep(780, 0.16, "square", 0.04);
  }
}

export const soundManager = new SoundManager();
