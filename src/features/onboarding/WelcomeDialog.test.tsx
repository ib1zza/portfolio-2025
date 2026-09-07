import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBalloonHelp } from "../balloon-help/useBalloonHelp";
import { useFullscreen } from "../../hooks/useFullscreen";
import { soundManager } from "../../utils/soundManager";
import { useOnboarding } from "./useOnboarding";
import { WelcomeDialog } from "./WelcomeDialog";

describe("WelcomeDialog", () => {
  beforeEach(() => {
    useOnboarding.setState({ seen: false });
    useBalloonHelp.setState({ enabled: true, hoveredItemId: null });
    useFullscreen.setState({ isFullscreen: false, preferredFullscreen: false });
    soundManager.setSoundEnabled(true);
    soundManager.setVolume(1);
  });

  it("toggles sound, balloon help and fullscreen", async () => {
    const setSoundEnabled = vi.spyOn(soundManager, "setSoundEnabled");
    const setBalloonsEnabled = vi.spyOn(useBalloonHelp.getState(), "setEnabled");
    const toggleFullscreen = vi.spyOn(useFullscreen.getState(), "toggleFullscreen");

    render(<WelcomeDialog onExplore={vi.fn()} onOpenCv={vi.fn()} />);

    expect(screen.getAllByText("On")).toHaveLength(2);
    expect(screen.getAllByText("Off")).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: "System sounds" }));
    expect(setSoundEnabled).toHaveBeenCalledWith(false);

    await userEvent.click(screen.getByRole("button", { name: "Balloon Help" }));
    expect(setBalloonsEnabled).toHaveBeenCalledWith(false);

    await userEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(toggleFullscreen).toHaveBeenCalled();
  });

  it("marks seen and opens the CV from the body button", async () => {
    const onExplore = vi.fn();
    const onOpenCv = vi.fn();

    render(<WelcomeDialog onExplore={onExplore} onOpenCv={onOpenCv} />);

    await userEvent.click(screen.getByRole("button", { name: "Open Mikhail.cv" }));

    expect(useOnboarding.getState().seen).toBe(true);
    expect(onOpenCv).toHaveBeenCalled();
    expect(onExplore).not.toHaveBeenCalled();
  });

  it("marks seen when exploring or pressing Escape", async () => {
    const onExplore = vi.fn();

    render(<WelcomeDialog onExplore={onExplore} onOpenCv={vi.fn()} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Explore Desktop" }),
    );
    expect(useOnboarding.getState().seen).toBe(true);
    expect(onExplore).toHaveBeenCalledTimes(1);

    useOnboarding.setState({ seen: false });
    onExplore.mockClear();

    await userEvent.keyboard("{Escape}");
    expect(useOnboarding.getState().seen).toBe(true);
    expect(onExplore).toHaveBeenCalledTimes(1);
  });
});
