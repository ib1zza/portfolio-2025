import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Clockwork from "./Clockwork";

vi.mock("./render", () => ({ paint: vi.fn() }));

describe("Clockwork replay", () => {
  const title = document.title;
  const url = location.href;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    history.replaceState(null, "", url);
    document.title = title;
  });

  it("keeps edits on the first frame when rewind is unavailable", () => {
    render(<Clockwork />);
    expect(screen.getByRole("slider")).toBeDisabled();
    expect(screen.getByRole("button", { name: /2s/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    fireEvent.keyDown(window, { key: "b" });
    fireEvent.keyDown(window, { key: "r" });
    expect(screen.getByRole("button", { name: /Ball 24/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Fixed" })).toBeEnabled();
  });

  it("shows all eight seconds and rewinds two seconds per keypress", () => {
    render(<Clockwork />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => vi.advanceTimersByTime(8200));
    const slider = screen.getByRole("slider");
    expect(slider).toHaveValue("240");
    fireEvent.keyDown(window, { key: "r" });
    expect(slider).toHaveValue("180");
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
    fireEvent.change(slider, { target: { value: "0" } });
    fireEvent.keyDown(window, { key: "b" });
    fireEvent.keyDown(window, { key: "r" });
    expect(screen.getByRole("button", { name: /Ball 24/ })).toBeEnabled();
  });

  it("loops recorded frames without truncating them, then stops at the edited frame", () => {
    render(<Clockwork />);
    const loop = screen.getByRole("button", { name: "Loop" });
    const slider = screen.getByRole("slider") as HTMLInputElement;
    expect(loop).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => vi.advanceTimersByTime(1100));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    const end = slider.max;
    fireEvent.keyDown(window, { code: "KeyL" });
    expect(loop).toHaveAttribute("aria-pressed", "true");
    expect(slider.value).toBe("0");
    act(() => vi.advanceTimersByTime(1400));
    expect(slider.max).toBe(end);
    expect(Number(slider.value)).toBeGreaterThan(0);
    expect(Number(slider.value)).toBeLessThan(14);
    fireEvent.keyDown(window, { key: "b" });
    expect(loop).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Play" })).toBeVisible();
    const cursor = slider.value;
    act(() => vi.advanceTimersByTime(400));
    expect(slider.value).toBe(cursor);
    expect(screen.getByRole("button", { name: /Ball 24/ })).toBeEnabled();
  });

  it("preserves edits when scrubbing away from a paused frame and back", () => {
    render(<Clockwork />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    act(() => vi.advanceTimersByTime(1100));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    const slider = screen.getByRole("slider") as HTMLInputElement;
    const end = slider.value;
    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    fireEvent.keyDown(window, { key: "b" });
    fireEvent.change(slider, { target: { value: "0" } });
    expect(screen.getByRole("button", { name: /Ball 23/ })).toBeEnabled();
    fireEvent.change(slider, { target: { value: end } });
    expect(screen.getByRole("button", { name: /Ball 24/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Fixed" })).toBeEnabled();
  });
});
