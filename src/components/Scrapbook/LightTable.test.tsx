import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SCRAPBOOK_CLIPS,
  useScrapbook,
} from "../../features/scrapbook/useScrapbook";
import { Scrapbook } from "./Scrapbook";
import { STORAGE, useTraySelection } from "../../features/scrapbook/selection";

const pictures = ["one", "two"].map((id) => ({
  id,
  name: id + ".png",
  dataUrl: "data:image/png;base64,abc",
  createdAt: 1,
}));

describe("Light Table", () => {
  beforeEach(() => {
    const modal = HTMLDialogElement.prototype;
    if (!modal.showModal)
      modal.showModal = function () {
        this.open = true;
      };
    if (!modal.close)
      modal.close = function () {
        this.open = false;
      };
  });

  afterEach(() => {
    localStorage.removeItem(STORAGE);
    vi.restoreAllMocks();
  });

  it("uses only surviving IDs, once, in the chosen order", () => {
    localStorage.setItem(
      STORAGE,
      JSON.stringify(["two", "missing", "one", "two"]),
    );
    const { result } = renderHook(() => useTraySelection(pictures));
    expect(result.current).toEqual([pictures[1], pictures[0]]);
    localStorage.setItem(STORAGE, "[]");
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: STORAGE })));
    expect(result.current).toEqual([]);
    localStorage.setItem(STORAGE, "broken");
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: STORAGE })));
    expect(result.current).toEqual(pictures);
  });

  it("edits tray order without moving or deleting originals", async () => {
    const user = userEvent.setup();
    useScrapbook.setState({ clips: pictures, index: 0 });
    const { result } = renderHook(() => useTraySelection(pictures));
    render(<Scrapbook />);
    const click = (name: string) =>
      user.click(screen.getByRole("button", { name }));
    await click("Light Table…");
    await click("Move earlier: two.png");
    expect(result.current).toEqual([pictures[1], pictures[0]]);
    expect(screen.getByRole("button", { name: "Move later: two.png" })).toHaveFocus();
    await click("Remove from tray: one.png");
    expect(screen.getByRole("button", { name: "Add to tray: one.png" })).toHaveFocus();
    await click("Remove from tray: two.png");
    expect(screen.getByRole("button", { name: "Play tray" })).toBeDisabled();
    await click("Add to tray: two.png");
    expect(screen.getByRole("button", { name: "Remove from tray: two.png" })).toHaveFocus();
    expect(result.current).toEqual([pictures[1]]);
    expect(useScrapbook.getState().clips).toEqual(pictures);
    await click("Use all");
    expect(result.current).toEqual(pictures);
    expect(localStorage.getItem(STORAGE)).toBeNull();
    const third = { ...pictures[0], id: "three", name: "three.png" };
    act(() => useScrapbook.setState({ clips: [...pictures, third] }));
    expect(screen.getByText("Slide tray · 3 of 3")).toBeInTheDocument();
  });

  it("shares the session order while storage is full and recovers on Use all", async () => {
    const user = userEvent.setup();
    useScrapbook.setState({ clips: pictures, index: 0 });
    const { result } = renderHook(() => useTraySelection(pictures));
    render(<Scrapbook />);
    await user.click(screen.getByRole("button", { name: "Light Table…" }));
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new Error("Quota exceeded");
    });
    await user.click(screen.getByRole("button", { name: "Remove from tray: one.png" }));
    expect(result.current).toEqual([pictures[1]]);
    expect(screen.getByRole("alert")).toHaveTextContent("reload the page");
    await user.click(screen.getByRole("button", { name: "Use all" }));
    expect(result.current).toEqual(pictures);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("plays the ordered tray without the system memo and returns on Escape", async () => {
    const user = userEvent.setup();
    useScrapbook.setState({ clips: [...DEFAULT_SCRAPBOOK_CLIPS, ...pictures], index: 0 });
    render(<Scrapbook />);
    const click = (name: string) =>
      user.click(screen.getByRole("button", { name }));
    expect(screen.getByRole("button", { name: "Slide Show…" })).toBeDisabled();
    await click("Light Table…");
    expect(screen.getByText("Slide tray · 2 of 2")).toBeInTheDocument();
    await click("Move earlier: two.png");
    const section = screen.getByRole("region", { name: "Light Table" }).querySelector("section")!;
    section.scrollTop = 120;
    await click("Play tray");
    const show = within(screen.getByRole("dialog", { name: "Scrapbook slide show" }));
    expect(show.getByText("two.png")).toBeInTheDocument();
    expect(useScrapbook.getState().index).toBe(2);
    await user.keyboard("{ArrowLeft}");
    expect(show.getByText("one.png")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(show.getByText("two.png")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Play tray" })).toHaveFocus();
    expect(section).toBeInTheDocument();
    expect(section.scrollTop).toBe(120);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Light Table" })).toBeNull();
    expect(screen.getByRole("button", { name: "Light Table…" })).toHaveFocus();
  });

  it("only changes slides for a deliberate horizontal swipe", async () => {
    const user = userEvent.setup();
    useScrapbook.setState({ clips: pictures, index: 0 });
    render(<Scrapbook />);
    await user.click(screen.getByRole("button", { name: "Slide Show…" }));
    const figure = screen.getByRole("figure");
    const start = () => fireEvent.touchStart(figure, {
      touches: [{ clientX: 220, clientY: 200 }],
    });
    const end = (clientX: number, clientY: number) =>
      fireEvent.touchEnd(figure, { changedTouches: [{ clientX, clientY }] });
    start();
    end(160, 355);
    expect(screen.getByText("one.png")).toBeInTheDocument();
    start();
    end(180, 203);
    expect(screen.getByText("one.png")).toBeInTheDocument();
    start();
    fireEvent.touchMove(figure, { touches: [{ clientX: 150, clientY: 202 }] });
    expect(figure).toHaveAttribute("data-dragging");
    fireEvent.touchCancel(figure);
    expect(figure).not.toHaveAttribute("data-dragging");
    end(110, 200);
    expect(screen.getByText("one.png")).toBeInTheDocument();
    start();
    end(110, 200);
    expect(screen.getByText("two.png")).toBeInTheDocument();
  });

  it("returns to the table if the last picture disappears during playback", async () => {
    const user = userEvent.setup();
    useScrapbook.setState({ clips: pictures, index: 0 });
    render(<Scrapbook />);
    await user.click(screen.getByRole("button", { name: "Light Table…" }));
    await user.click(screen.getByRole("button", { name: "Play tray" }));
    act(() => useScrapbook.setState({ clips: [], index: 0 }));
    expect(screen.getByRole("button", { name: "Play tray" })).toBeDisabled();
    expect(screen.queryByText("Add a picture from the shelf to start a show.")).toBeNull();
    act(() => useScrapbook.setState({ clips: pictures, index: 0 }));
    expect(screen.getByRole("button", { name: "Play tray" })).toBeEnabled();
    expect(screen.queryByRole("dialog", { name: "Scrapbook slide show" })).toBeNull();
  });
});
