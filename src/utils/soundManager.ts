export type AlertSoundId =
  | "chime"
  | "click"
  | "floppy"
  | "trash"
  | "easter-egg"
  | "crash"
  | "retro-beat";

const LEGACY_ENABLED_KEY = "portfolio-2025-sound-enabled";
const SETTINGS_KEY = "portfolio-2025-sound";

interface SoundSettings {
  enabled: boolean;
  volume: number;
  alertSound: AlertSoundId;
  retroBeatActive: boolean;
}

const DEFAULT_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 1,
  alertSound: "chime",
  retroBeatActive: false,
};

const ALERT_SOUNDS: AlertSoundId[] = [
  "chime",
  "click",
  "floppy",
  "trash",
  "easter-egg",
  "crash",
  "retro-beat",
];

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
        retroBeatActive: false,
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
  private retroBeatInterval: ReturnType<typeof setInterval> | null = null;
  private retroBeatGain: GainNode | null = null;
  private retroBeatActive = false;
  private retroBeatNextStepTime = 0;
  private retroBeatCurrentStep = 0;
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
      retroBeatActive: this.retroBeatActive,
    };

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LEGACY_ENABLED_KEY, String(this.soundEnabled));
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          version: 1,
          data: {
            enabled: this.soundEnabled,
            volume: this.volume,
            alertSound: this.alertSound,
          },
        }),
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
      else if (this.alertSound === "easter-egg") this.playEasterEggFound();
      else if (this.alertSound === "crash") this.playSystemCrashSound();
      else if (this.alertSound === "retro-beat") {
        if (this.retroBeatActive) {
          this.stopRetroBeat();
        } else {
          this.startRetroBeat();
        }
      } else this.playStartupChime();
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
      if (this.retroBeatActive && this.retroBeatGain && this.audioCtx) {
        const now = this.audioCtx.currentTime;
        this.retroBeatGain.gain.cancelScheduledValues?.(now);
        this.retroBeatGain.gain.setValueAtTime(0, now);
        this.retroBeatGain.gain.linearRampToValueAtTime(0.6, now + 0.5);
      }
    } else {
      if (this.retroBeatGain && this.audioCtx) {
        const now = this.audioCtx.currentTime;
        this.retroBeatGain.gain.cancelScheduledValues?.(now);
        this.retroBeatGain.gain.setValueAtTime(0, now);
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

  /**
   * Synthesizes a bright, rewarding retro ascending arpeggio when finding an easter egg.
   */
  public playEasterEggFound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // Ascending major pentatonic scale: C5, E5, G5, B5, D6, G6
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    const noteDuration = 0.07;

    notes.forEach((freq, index) => {
      const startTime = now + index * noteDuration;
      const duration = index === notes.length - 1 ? 0.45 : 0.11;

      const osc = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      oscHarmonic.type = "triangle";
      oscHarmonic.frequency.setValueAtTime(freq * 2, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.06, startTime + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      oscHarmonic.connect(gain);
      gain.connect(this.getOutput() as AudioNode);

      osc.start(startTime);
      oscHarmonic.start(startTime);
      osc.stop(startTime + duration);
      oscHarmonic.stop(startTime + duration);
    });
  }

  /**
   * Synthesizes the bomb drop whistle followed by the retro Macintosh Sad Mac "Chimes of Doom" crash chord.
   */
  public playSystemCrashSound() {
    if (!this.soundEnabled) return;
    this.ensureAudioContext();
    if (!this.audioCtx || !this.noiseBuffer) return;

    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    // 1. Bomb falling whistle (pitch drop ~800Hz down to 140Hz with fuse fizz)
    const whistleOsc = ctx.createOscillator();
    const whistleGain = ctx.createGain();

    whistleOsc.type = "sine";
    whistleOsc.frequency.setValueAtTime(800, now);
    whistleOsc.frequency.exponentialRampToValueAtTime(140, now + 0.65);

    whistleGain.gain.setValueAtTime(0, now);
    whistleGain.gain.linearRampToValueAtTime(0.06, now + 0.05);
    whistleGain.gain.setValueAtTime(0.06, now + 0.55);
    whistleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    whistleOsc.connect(whistleGain);
    whistleGain.connect(this.getOutput() as AudioNode);

    whistleOsc.start(now);
    whistleOsc.stop(now + 0.68);

    // Fuse noise burst
    const fuseSource = ctx.createBufferSource();
    fuseSource.buffer = this.noiseBuffer;
    const fuseFilter = ctx.createBiquadFilter();
    fuseFilter.type = "bandpass";
    fuseFilter.frequency.setValueAtTime(3200, now);
    fuseFilter.Q.setValueAtTime(3, now);

    const fuseGain = ctx.createGain();
    fuseGain.gain.setValueAtTime(0, now);
    fuseGain.gain.linearRampToValueAtTime(0.04, now + 0.04);
    fuseGain.gain.setValueAtTime(0.04, now + 0.55);
    fuseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    fuseSource.connect(fuseFilter);
    fuseFilter.connect(fuseGain);
    fuseGain.connect(this.getOutput() as AudioNode);

    fuseSource.start(now);
    fuseSource.stop(now + 0.68);

    // 2. The Sad Mac "Chimes of Doom" crash chord (starts around 0.7s when bomb lands and Sad Mac appears)
    const crashTime = now + 0.7;
    const crashDuration = 1.6;

    // Authentic discordant minor crash chord: F#2 (92.5Hz), C3 (130.81Hz), D#3 (155.56Hz), A3 (220Hz)
    const crashFreqs = [92.5, 130.81, 155.56, 220.0];

    // Crash explosion impact (low rumble noise)
    const impactSource = ctx.createBufferSource();
    impactSource.buffer = this.noiseBuffer;
    const impactFilter = ctx.createBiquadFilter();
    impactFilter.type = "lowpass";
    impactFilter.frequency.setValueAtTime(250, crashTime);
    impactFilter.frequency.exponentialRampToValueAtTime(60, crashTime + 0.4);

    const impactGain = ctx.createGain();
    impactGain.gain.setValueAtTime(0, crashTime);
    impactGain.gain.linearRampToValueAtTime(0.12, crashTime + 0.01);
    impactGain.gain.exponentialRampToValueAtTime(0.001, crashTime + 0.45);

    impactSource.connect(impactFilter);
    impactFilter.connect(impactGain);
    impactGain.connect(this.getOutput() as AudioNode);

    impactSource.start(crashTime);
    impactSource.stop(crashTime + 0.45);

    // Sad Mac Death Chords
    crashFreqs.forEach((freq, i) => {
      const oscSaw = ctx.createOscillator();
      const oscTri = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(900, crashTime);
      filter.frequency.exponentialRampToValueAtTime(200, crashTime + crashDuration);

      oscSaw.type = "sawtooth";
      oscSaw.frequency.setValueAtTime(freq, crashTime);
      oscSaw.detune.setValueAtTime(-5 + i * 3, crashTime);

      oscTri.type = "triangle";
      oscTri.frequency.setValueAtTime(freq, crashTime);
      oscTri.detune.setValueAtTime(5 - i * 3, crashTime);

      noteGain.gain.setValueAtTime(0, crashTime);
      noteGain.gain.linearRampToValueAtTime(0.05, crashTime + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.001, crashTime + crashDuration);

      oscSaw.connect(filter);
      oscTri.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(this.getOutput() as AudioNode);

      oscSaw.start(crashTime);
      oscTri.start(crashTime);
      oscSaw.stop(crashTime + crashDuration);
      oscTri.stop(crashTime + crashDuration);
    });
  }

  private playBeatKick(time: number, outGain: GainNode) {
    if (!this.audioCtx) return;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.09);

    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    osc.connect(gain);
    gain.connect(outGain);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private playBeatSnare(time: number, outGain: GainNode) {
    if (!this.audioCtx || !this.noiseBuffer) return;
    const noise = this.audioCtx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, time);
    filter.Q.setValueAtTime(1.5, time);

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(outGain);
    noise.start(time);
    noise.stop(time + 0.14);

    const tone = this.audioCtx.createOscillator();
    const toneGain = this.audioCtx.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(180, time);
    tone.frequency.exponentialRampToValueAtTime(80, time + 0.05);
    toneGain.gain.setValueAtTime(0.06, time);
    toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    tone.connect(toneGain);
    toneGain.connect(outGain);
    tone.start(time);
    tone.stop(time + 0.06);
  }

  private playBeatHiHat(time: number, outGain: GainNode, accented = false) {
    if (!this.audioCtx || !this.noiseBuffer) return;
    const noise = this.audioCtx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(7000, time);

    const gain = this.audioCtx.createGain();
    const vol = accented ? 0.035 : 0.018;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(outGain);
    noise.start(time);
    noise.stop(time + 0.03);
  }

  private playBeatBass(freq: number, time: number, duration: number, outGain: GainNode) {
    if (!this.audioCtx) return;
    const osc = this.audioCtx.createOscillator();
    const filter = this.audioCtx.createBiquadFilter();
    const gain = this.audioCtx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    // Deep sub-bass notes (specifically F1 at 43.65 Hz and G1 at 49 Hz) cause excessive cone excursion
    // and harsh distortion ("broken radio" rattle) on laptop/desktop speakers, especially when colliding with the kick.
    // Soften the cutoff, peak gain, and add a smooth attack ramp to eliminate harsh clipping and distortion.
    const isSubBass = freq < 50;
    const initialCutoff = isSubBass ? 200 : 320;
    const peakGain = isSubBass ? 0.045 : 0.08;

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(initialCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(120, time + duration);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(outGain);
    osc.start(time);
    osc.stop(time + duration);
  }

  private playBeatArp(freq: number, time: number, duration: number, outGain: GainNode) {
    if (!this.audioCtx) return;
    const osc = this.audioCtx.createOscillator();
    const filter = this.audioCtx.createBiquadFilter();
    const gain = this.audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1800, time);

    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(outGain);
    osc.start(time);
    osc.stop(time + duration);
  }

  public isRetroBeatActive(): boolean {
    return this.retroBeatActive;
  }

  public startRetroBeat() {
    this.retroBeatActive = true;
    this.snapshot = {
      ...this.snapshot,
      retroBeatActive: true,
    };
    this.listeners.forEach((listener) => listener());
    if (typeof window === "undefined") return;

    this.ensureAudioContext();
    if (!this.audioCtx) return;

    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }

    if (!this.retroBeatGain) {
      this.retroBeatGain = this.audioCtx.createGain();
      this.retroBeatGain.connect(this.getOutput() as AudioNode);
    }

    const now = this.audioCtx.currentTime;
    this.retroBeatGain.gain.cancelScheduledValues?.(now);
    this.retroBeatGain.gain.setValueAtTime(0, now);
    if (this.soundEnabled) {
      this.retroBeatGain.gain.linearRampToValueAtTime(0.6, now + 1.0);
    }

    if (this.retroBeatInterval) {
      clearInterval(this.retroBeatInterval);
    }

    const stepDuration = 60 / 108 / 4; // ~0.1388s per 16th note
    this.retroBeatNextStepTime = now + 0.05;
    this.retroBeatCurrentStep = 0;

    const bassFreqs = [
      [55, 55, 110, 55, 110, 82.41],
      [43.65, 43.65, 87.31, 43.65, 87.31, 65.41],
      [65.41, 65.41, 130.81, 65.41, 130.81, 98.00],
      [49.00, 49.00, 98.00, 49.00, 98.00, 73.42],
    ];

    const arpNotes = [
      [440, 523.25, 659.25, 880, 659.25, 523.25, 659.25, 523.25],
      [349.23, 440, 523.25, 698.46, 523.25, 440, 523.25, 440],
      [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 783.99, 659.25],
      [392, 493.88, 587.33, 783.99, 587.33, 493.88, 587.33, 493.88],
    ];

    const bassSteps = [0, 3, 6, 8, 10, 14];

    this.retroBeatInterval = setInterval(() => {
      if (!this.retroBeatActive || !this.audioCtx || !this.retroBeatGain) return;
      const ctx = this.audioCtx;
      const lookahead = 0.15;

      while (this.retroBeatNextStepTime < ctx.currentTime + lookahead) {
        const stepTime = this.retroBeatNextStepTime;
        const step = this.retroBeatCurrentStep;
        const bar = Math.floor(step / 16);
        const stepInBar = step % 16;

        if (this.soundEnabled) {
          if (stepInBar === 0 || stepInBar === 8) {
            this.playBeatKick(stepTime, this.retroBeatGain);
          }

          if (stepInBar === 4 || stepInBar === 12) {
            this.playBeatSnare(stepTime, this.retroBeatGain);
          }

          if (step % 2 === 0) {
            this.playBeatHiHat(stepTime, this.retroBeatGain, stepInBar === 0 || stepInBar === 8);
          }

          const bassIndex = bassSteps.indexOf(stepInBar);
          if (bassIndex !== -1) {
            const freq = bassFreqs[bar][bassIndex];
            this.playBeatBass(freq, stepTime, stepDuration * 1.8, this.retroBeatGain);
          }

          if (step % 2 === 0) {
            const arpIndex = Math.floor(stepInBar / 2) % 8;
            const freq = arpNotes[bar][arpIndex];
            this.playBeatArp(freq, stepTime, stepDuration * 1.4, this.retroBeatGain);
          }
        }

        this.retroBeatNextStepTime += stepDuration;
        this.retroBeatCurrentStep = (this.retroBeatCurrentStep + 1) % 64;
      }
    }, 45);
  }

  public stopRetroBeat() {
    this.retroBeatActive = false;
    this.snapshot = {
      ...this.snapshot,
      retroBeatActive: false,
    };
    this.listeners.forEach((listener) => listener());
    if (this.retroBeatInterval) {
      clearInterval(this.retroBeatInterval);
      this.retroBeatInterval = null;
    }

    if (this.retroBeatGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.retroBeatGain.gain.cancelScheduledValues?.(now);
      this.retroBeatGain.gain.setValueAtTime(this.retroBeatGain.gain.value ?? 0.6, now);
      this.retroBeatGain.gain.linearRampToValueAtTime(0.001, now + 0.6);
      setTimeout(() => {
        if (!this.retroBeatActive && this.retroBeatGain) {
          try {
            this.retroBeatGain.disconnect();
          } catch {
            // Ignore
          }
          this.retroBeatGain = null;
        }
      }, 700);
    }
  }
}

export const soundManager = new SoundManager();
