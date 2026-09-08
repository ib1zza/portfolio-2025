import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SoundManager } from "./soundManager";

// ─── Web Audio API Mocks ──────────────────────────────────────────────────────

class AudioNodeMock {
  connect = vi.fn();
  disconnect = vi.fn();
}

class AudioParamMock {
  value = 0;
  setValueAtTime = vi.fn().mockReturnThis();
  linearRampToValueAtTime = vi.fn().mockReturnThis();
  exponentialRampToValueAtTime = vi.fn().mockReturnThis();
}

class OscillatorNodeMock extends AudioNodeMock {
  type: OscillatorType = "sine";
  frequency = new AudioParamMock();
  detune = new AudioParamMock();
  start = vi.fn();
  stop = vi.fn();
}

class GainNodeMock extends AudioNodeMock {
  gain = new AudioParamMock();
}

class DelayNodeMock extends AudioNodeMock {
  delayTime = new AudioParamMock();
}

class BiquadFilterNodeMock extends AudioNodeMock {
  type: BiquadFilterType = "lowpass";
  frequency = new AudioParamMock();
  Q = new AudioParamMock();
}

class AudioBufferSourceNodeMock extends AudioNodeMock {
  buffer: AudioBuffer | null = null;
  start = vi.fn();
  stop = vi.fn();
}

class AudioBufferMock {
  sampleRate: number;
  length: number;
  duration: number;
  numberOfChannels: number;
  private channelData: Float32Array;

  constructor(numberOfChannels: number, length: number, sampleRate: number) {
    this.numberOfChannels = numberOfChannels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
    this.channelData = new Float32Array(length);
  }

  getChannelData() {
    return this.channelData;
  }
}

const constructorSpy = vi.fn();
let lastContextInstance: AudioContextMock | null = null;

class AudioContextMock {
  state: AudioContextState = "suspended";
  currentTime = 10; // offset to verify start/stop scheduling
  sampleRate = 44100;
  destination = {} as AudioDestinationNode;

  createGain = vi.fn(() => new GainNodeMock() as unknown as GainNode);
  createOscillator = vi.fn(() => new OscillatorNodeMock() as unknown as OscillatorNode);
  createDelay = vi.fn(() => new DelayNodeMock() as unknown as DelayNode);
  createBiquadFilter = vi.fn(() => new BiquadFilterNodeMock() as unknown as BiquadFilterNode);
  createBufferSource = vi.fn(() => new AudioBufferSourceNodeMock() as unknown as AudioBufferSourceNode);
  createBuffer = vi.fn((chan: number, len: number, rate: number) => new AudioBufferMock(chan, len, rate) as unknown as AudioBuffer);

  constructor() {
    constructorSpy();
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    lastContextInstance = this;
  }

  resume = vi.fn(async () => {
    this.state = "running";
  });

  suspend = vi.fn(async () => {
    this.state = "suspended";
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("SoundManager", () => {
  let manager: SoundManager;

  beforeEach(() => {
    vi.stubGlobal("AudioContext", AudioContextMock);
    constructorSpy.mockClear();
    lastContextInstance = null;
    window.localStorage.removeItem("portfolio-2025-sound-enabled");
    window.localStorage.removeItem("portfolio-2025-sound");
    manager = new SoundManager();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should initialize with sound enabled by default", () => {
    expect(manager.isSoundEnabled()).toBe(true);
  });

  it("should load sound settings from localStorage", () => {
    window.localStorage.setItem("portfolio-2025-sound-enabled", "false");
    const disabledManager = new SoundManager();
    expect(disabledManager.isSoundEnabled()).toBe(false);

    window.localStorage.setItem("portfolio-2025-sound-enabled", "true");
    const enabledManager = new SoundManager();
    expect(enabledManager.isSoundEnabled()).toBe(true);
  });

  it("should enable and disable sound and persist preference", () => {
    manager.setSoundEnabled(false);
    expect(manager.isSoundEnabled()).toBe(false);
    expect(window.localStorage.getItem("portfolio-2025-sound-enabled")).toBe("false");

    manager.setSoundEnabled(true);
    expect(manager.isSoundEnabled()).toBe(true);
    expect(window.localStorage.getItem("portfolio-2025-sound-enabled")).toBe("true");
  });

  it("persists volume and alert sound", () => {
    manager.setVolume(0.5);
    manager.setAlertSound("floppy");
    expect(manager.getVolume()).toBe(0.5);
    expect(manager.getAlertSound()).toBe("floppy");

    const stored = JSON.parse(window.localStorage.getItem("portfolio-2025-sound") ?? "{}");
    expect(stored.data.volume).toBe(0.5);
    expect(stored.data.alertSound).toBe("floppy");

    const restored = new SoundManager();
    expect(restored.getVolume()).toBe(0.5);
    expect(restored.getAlertSound()).toBe("floppy");
  });

  it("should attach event listeners on init", () => {
    const addEventListenerSpy = vi.spyOn(window, "addEventListener");
    manager.init();
    expect(addEventListenerSpy).toHaveBeenCalledWith("click", expect.any(Function), { capture: true });
    expect(addEventListenerSpy).toHaveBeenCalledWith("pointerdown", expect.any(Function), { capture: true });
    expect(addEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function), { capture: true });
  });

  it("should play Startup Chime and initialize AudioContext", () => {
    const playSpy = vi.spyOn(manager, "playStartupChime");
    
    // Simulate user click
    const listeners: Record<string, EventListener[]> = {};
    vi.spyOn(window, "addEventListener").mockImplementation(
      (event, cb) => {
        if (!listeners[event]) {
          listeners[event] = [];
        }
        listeners[event].push(cb as EventListener);
      }
    );

    manager.init();
    
    // Fire click
    if (listeners.click) {
      listeners.click.forEach((cb) => cb(new MouseEvent("click")));
    }

    expect(playSpy).toHaveBeenCalled();
  });

  it("should synthesize Startup Chime with multiple oscillators and envelopes", () => {
    manager.playStartupChime();
    
    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createGain).toHaveBeenCalled();
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createDelay).toHaveBeenCalled();
  });

  it("should play floppy write sound if enabled, throttled correctly", () => {
    manager.playFloppyWriteSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createBuffer).toHaveBeenCalled();
    expect(instance.createBufferSource).toHaveBeenCalled();

    // Reset mocks to test throttling
    vi.clearAllMocks();
    constructorSpy.mockClear();

    // Call immediately again (should be throttled, i.e., no new context created)
    manager.playFloppyWriteSound();
    expect(constructorSpy).not.toHaveBeenCalled();
  });

  it("should play keyboard click sound", () => {
    manager.playKeyboardClick();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should play trash empty sound", () => {
    manager.playTrashEmptySound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createBuffer).toHaveBeenCalled();
    expect(instance.createBufferSource).toHaveBeenCalled();
    expect(instance.createBiquadFilter).toHaveBeenCalled();
  });

  it("should play click sound", () => {
    manager.playClickSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should play scroll sound, throttled correctly", () => {
    manager.playScrollSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();

    // Clear calls
    vi.clearAllMocks();
    constructorSpy.mockClear();

    // Call immediately (should be throttled)
    manager.playScrollSound();
    expect(constructorSpy).not.toHaveBeenCalled();
  });

  it("should play backspace sound", () => {
    manager.playBackspaceSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should play open sound", () => {
    manager.playOpenSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should play close sound", () => {
    manager.playCloseSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should not play any sound when muted", () => {
    manager.setSoundEnabled(false);
    manager.playStartupChime();
    manager.playKeyboardClick();
    manager.playTrashEmptySound();
    manager.playFloppyWriteSound();
    manager.playClickSound();
    manager.playScrollSound();
    manager.playBackspaceSound();
    manager.playOpenSound();
    manager.playCloseSound();
    manager.playSpaceInvadersShoot();
    manager.playSpaceInvadersHit();
    manager.playSpaceInvadersPlayerHit();
    manager.playSpaceInvadersGameOver();
    manager.playSpaceInvadersWin();
    manager.playEasterEggFound();
    manager.playSystemCrashSound();

    // AudioContext should not be instantiated for actual playback if disabled
    expect(constructorSpy).not.toHaveBeenCalled();
  });

  it("should play Space Invaders shoot sound", () => {
    manager.playSpaceInvadersShoot();

    expect(lastContextInstance).not.toBeNull();
    expect(lastContextInstance!.createOscillator).toHaveBeenCalled();
  });

  it("should play easter egg found sound", () => {
    manager.playEasterEggFound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should play system crash sound", () => {
    manager.playSystemCrashSound();

    expect(lastContextInstance).not.toBeNull();
    const instance = lastContextInstance!;
    expect(instance.createOscillator).toHaveBeenCalled();
    expect(instance.createBufferSource).toHaveBeenCalled();
    expect(instance.createBiquadFilter).toHaveBeenCalled();
    expect(instance.createGain).toHaveBeenCalled();
  });

  it("should start and stop retro beat", () => {
    expect(manager.isRetroBeatActive()).toBe(false);

    manager.startRetroBeat();
    expect(manager.isRetroBeatActive()).toBe(true);
    expect(lastContextInstance).not.toBeNull();

    manager.stopRetroBeat();
    expect(manager.isRetroBeatActive()).toBe(false);
  });
});
