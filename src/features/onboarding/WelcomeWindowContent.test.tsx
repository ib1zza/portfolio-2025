import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBalloonHelp } from "../balloon-help/useBalloonHelp";
import { useFullscreen } from "../../hooks/useFullscreen";
import { soundManager } from "../../utils/soundManager";
import { useOnboarding } from "./useOnboarding";
import { WelcomeWindowContent } from "./WelcomeWindowContent";
import { useWindowManager } from "../../store/useWindowManager";

describe("WelcomeWindowContent", () => {
  beforeEach(() => {
    useOnboarding.setState({ seen: false });
    useBalloonHelp.setState({ enabled: true, hoveredItemId: null });
    useFullscreen.setState({ isFullscreen: false, preferredFullscreen: false });
    soundManager.setSoundEnabled(true);
    soundManager.setVolume(1);
    useWindowManager.setState({
      windows: {
        welcome: {
          id: "welcome",
          title: "Welcome to This Macintosh",
          position: { x: 100, y: 100 },
          size: { width: 440, height: 350 },
          zIndex: 10,
        },
      },
      windowIds: ["welcome"],
      focusedWindowId: "welcome",
    });
  });

  it("toggles sound, balloon help and fullscreen", async () => {
    const setSoundEnabled = vi.spyOn(soundManager, "setSoundEnabled");
    const setBalloonsEnabled = vi.spyOn(
      useBalloonHelp.getState(),
      "setEnabled",
    );
    const toggleFullscreen = vi.spyOn(
      useFullscreen.getState(),
      "toggleFullscreen",
    );

    render(<WelcomeWindowContent />);

    expect(screen.getAllByText("On")).toHaveLength(2);
    expect(screen.getAllByText("Off")).toHaveLength(1);

    await userEvent.click(
      screen.getByRole("button", { name: "System sounds" }),
    );
    expect(setSoundEnabled).toHaveBeenCalledWith(false);

    await userEvent.click(
      screen.getByRole("button", { name: "Balloon Help" }),
    );
    expect(setBalloonsEnabled).toHaveBeenCalledWith(false);

    await userEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(toggleFullscreen).toHaveBeenCalled();
  });

  it("marks seen, closes welcome window and triggers explore", async () => {
    const onExplore = vi.fn();
    const closeWindowSpy = vi.spyOn(useWindowManager.getState(), "closeWindow");

    render(<WelcomeWindowContent onExplore={onExplore} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Explore Desktop" }),
    );

    expect(useOnboarding.getState().seen).toBe(true);
    expect(closeWindowSpy).toHaveBeenCalledWith("welcome");
    expect(onExplore).toHaveBeenCalledTimes(1);
  });

  it("marks seen and opens Mikhail.cv", async () => {
    const onOpenCv = vi.fn();
    const closeWindowSpy = vi.spyOn(useWindowManager.getState(), "closeWindow");

    render(<WelcomeWindowContent onOpenCv={onOpenCv} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Open Mikhail.cv" }),
    );

    expect(useOnboarding.getState().seen).toBe(true);
    expect(closeWindowSpy).toHaveBeenCalledWith("welcome");
    expect(onOpenCv).toHaveBeenCalledTimes(1);
  });

  it("marks seen when window is unmounted/closed", () => {
    const { unmount } = render(<WelcomeWindowContent />);
    expect(useOnboarding.getState().seen).toBe(false);

    unmount();
    expect(useOnboarding.getState().seen).toBe(true);
  });
});
