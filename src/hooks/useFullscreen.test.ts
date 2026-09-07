import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  exitFullscreenMode,
  isFullscreenActive,
  requestFullscreenMode,
  useFullscreen,
} from "./useFullscreen";

describe("useFullscreen", () => {
  beforeEach(() => {
    useFullscreen.setState({
      isFullscreen: false,
      preferredFullscreen: false,
    });
  });

  it("detects fullscreen inactive by default", () => {
    expect(isFullscreenActive()).toBe(false);
    expect(useFullscreen.getState().isFullscreen).toBe(false);
  });

  it("handles requestFullscreenMode and exitFullscreenMode utility functions", async () => {
    const requestSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestSpy,
      writable: true,
    });
    expect(await requestFullscreenMode()).toBe(true);
    expect(requestSpy).toHaveBeenCalled();

    const exitSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitSpy,
      writable: true,
    });
    expect(await exitFullscreenMode()).toBe(true);
    expect(exitSpy).toHaveBeenCalled();
  });

  it("sets preferred fullscreen and triggers requestFullscreen", async () => {
    const requestSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestSpy,
      writable: true,
    });

    const success = await useFullscreen.getState().enterFullscreen();
    expect(requestSpy).toHaveBeenCalled();
    expect(success).toBe(true);
    expect(useFullscreen.getState().preferredFullscreen).toBe(true);
  });

  it("exits fullscreen and resets preferred fullscreen", async () => {
    const exitSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitSpy,
      writable: true,
    });

    useFullscreen.setState({
      isFullscreen: true,
      preferredFullscreen: true,
    });

    const success = await useFullscreen.getState().exitFullscreen();
    expect(exitSpy).toHaveBeenCalled();
    expect(success).toBe(true);
    expect(useFullscreen.getState().preferredFullscreen).toBe(false);
  });

  it("toggles fullscreen mode", async () => {
    const requestSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestSpy,
      writable: true,
    });

    await useFullscreen.getState().toggleFullscreen();
    expect(requestSpy).toHaveBeenCalled();
  });

  it("updates isFullscreen state on fullscreenchange event", () => {
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: document.documentElement,
      writable: true,
    });

    document.dispatchEvent(new Event("fullscreenchange"));
    expect(useFullscreen.getState().isFullscreen).toBe(true);

    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null,
      writable: true,
    });

    document.dispatchEvent(new Event("fullscreenchange"));
    expect(useFullscreen.getState().isFullscreen).toBe(false);
  });
});
