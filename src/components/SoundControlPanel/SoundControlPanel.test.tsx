import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

import { SoundControlPanel } from "./SoundControlPanel";
import { soundManager } from "../../utils/soundManager";

vi.mock("../../utils/soundManager", () => {
  let isBeat = false;
  const listeners = new Set<() => void>();
  let snapshot = {
    enabled: true,
    volume: 0.8,
    alertSound: "chime" as const,
    retroBeatActive: false,
  };

  return {
    soundManager: {
      setVolume: vi.fn(),
      setAlertSound: vi.fn(),
      playAlertSound: vi.fn(),
      setSoundEnabled: vi.fn(),
      startRetroBeat: vi.fn(() => {
        isBeat = true;
        snapshot = { ...snapshot, retroBeatActive: true };
        listeners.forEach((l) => l());
      }),
      stopRetroBeat: vi.fn(() => {
        isBeat = false;
        snapshot = { ...snapshot, retroBeatActive: false };
        listeners.forEach((l) => l());
      }),
      isRetroBeatActive: vi.fn(() => isBeat),
      subscribe: vi.fn((fn: () => void) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      }),
      getSnapshot: vi.fn(() => snapshot),
    },
  };
});

describe("SoundControlPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders sound controls and labels", () => {
    render(<SoundControlPanel />);

    expect(screen.getByText("Sound")).toBeInTheDocument();
    expect(screen.getByText("Volume:")).toBeInTheDocument();
    expect(screen.getByText("Alert Sound:")).toBeInTheDocument();
    expect(screen.getByText("3D Retro Beat:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "System sounds" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Test" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Beat" })).toBeInTheDocument();
  });

  it("calls playAlertSound when Test button is clicked", () => {
    render(<SoundControlPanel />);

    const testBtn = screen.getByRole("button", { name: "Test" });
    fireEvent.click(testBtn);

    expect(soundManager.playAlertSound).toHaveBeenCalled();
  });

  it("toggles 3D retro beat when Play Beat button is clicked", () => {
    render(<SoundControlPanel />);

    const beatBtn = screen.getByRole("button", { name: "Play Beat" });
    fireEvent.click(beatBtn);

    expect(soundManager.startRetroBeat).toHaveBeenCalled();
  });

  it("toggles system sound enabled state", () => {
    render(<SoundControlPanel />);

    const toggleBtn = screen.getByRole("button", { name: "System sounds" });
    fireEvent.click(toggleBtn);

    expect(soundManager.setSoundEnabled).toHaveBeenCalledWith(false);
  });
});
