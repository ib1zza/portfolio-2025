import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { useMenuStore } from "../../store/useMenuStore";
import { useFlipbookShow } from "../FinderHeights/flipbookShow";
import { WindowOpenAnimationContext } from "../WindowOpenAnimation/WindowOpenAnimationContext";
import { Flipbook } from "./Flipbook";
import { IconPainter } from "./IconPainter";
import { draftKey, readDraft } from "./flipbookDraft";
import * as strip from "./flipbookImport";
import { createBlankPixels, paintPixel } from "./helpers";

const icon = paintPixel(createBlankPixels(), 45, "pencil");
const command = (title: string) => {
  const item = useMenuStore.getState().customTabs[0]?.submenu.find((entry) => entry?.title === title);
  if (!item) throw new Error(`Missing Flipbook command: ${title}`);
  return item;
};
const click = (name: string) => fireEvent.click(screen.getByText(name));
const open = (savedIconId?: string) =>
  render(<Flipbook focused icon={icon} savedIconId={savedIconId} onBack={vi.fn()} />);

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
});

afterEach(() => {
  vi.restoreAllMocks();
  useFlipbookShow.setState({ pending: null });
  window.localStorage.removeItem(draftKey());
  window.localStorage.removeItem(draftKey("other"));
});

test("reopens personal frames only, starts from this icon, and forgets the copy without erasing the canvas", () => {
  const first = open();
  expect(command("Forget Local Draft…").disabled).toBe(true);
  click("New frame");
  click("Try Bloom");
  click("Duplicate");
  first.unmount();
  const second = open("other");
  expect(screen.getByText("Flipbook · 1 / 1")).toBeInTheDocument();
  second.unmount();

  const third = open();
  expect(screen.getByText("Flipbook · 1 / 2")).toBeInTheDocument();
  expect(screen.getByText("undo").closest("button")).toBeDisabled();
  click("Try Bloom");
  expect(screen.getByText("Bloom · 1 / 8")).toBeInTheDocument();
  act(() => command("New from Icon").action());
  expect(readDraft(draftKey())).toEqual([icon]);
  click("undo");
  expect(readDraft(draftKey())).toEqual([icon, createBlankPixels()]);
  act(() => command("Forget Local Draft…").action());
  click("Forget");
  expect(readDraft(draftKey())).toBeNull();
  expect(screen.getByText("Flipbook · 1 / 2")).toBeInTheDocument();
  click("Try Bloom");
  click("My flipbook");
  third.unmount();
  open();
  expect(screen.getByText("Flipbook · 1 / 1")).toBeInTheDocument();
});

test("bad storage does not prevent editing or undo", () => {
  window.localStorage.setItem(draftKey(), "wrong");
  expect(readDraft(draftKey())).toBeNull();
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
  open();
  click("Duplicate");
  expect(screen.getByRole("status")).toHaveTextContent("Save a PNG strip");
  click("undo");
  expect(screen.getByText("Flipbook · 1 / 1")).toBeInTheDocument();
});

test("retries an unsaved strip on return without reviving a forgotten local draft", async () => {
  const two = [icon, createBlankPixels()];
  const three = [...two, icon];
  vi.spyOn(strip, "readFlipbookStrip").mockResolvedValueOnce(two).mockResolvedValueOnce(three);
  const importStrip = async (count: number) => {
    act(() => command("Open PNG Strip…").action());
    fireEvent.change(screen.getByLabelText("PNG strip file"), {
      target: { files: [new File(["x"], "strip.png")] },
    });
    await screen.findByText(`Flipbook · 1 / ${count}`);
  };
  const original = Storage.prototype.setItem;
  let full = false;
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage, key: string, value: string,
  ) {
    if (full && key === draftKey()) throw new DOMException("Full", "QuotaExceededError");
    original.call(this, key, value);
  });
  const app = render(<IconPainter />);
  click("Flipbook");
  await importStrip(2);
  full = true;
  await importStrip(3);
  expect(readDraft(draftKey())).toEqual(two);
  expect(screen.getByRole("status")).toHaveTextContent("Save a PNG strip");
  click("Back to icon");
  click("Flipbook");
  expect(screen.getByRole("status")).toHaveTextContent("Save a PNG strip");
  click("Back to icon");
  full = false;
  click("Flipbook");
  expect(readDraft(draftKey())).toEqual(three);
  expect(screen.queryByRole("status")).toBeNull();
  app.unmount();
  render(<IconPainter />);
  click("Flipbook");
  expect(screen.getByText("Flipbook · 1 / 3")).toBeInTheDocument();
  act(() => command("Forget Local Draft…").action());
  click("Forget");
  write.mockClear();
  click("Back to icon");
  click("Flipbook");
  expect(readDraft(draftKey())).toBeNull();
  expect(write).not.toHaveBeenCalledWith(draftKey(), expect.any(String));
  expect(screen.getByText("Flipbook · 1 / 3")).toBeInTheDocument();
});

test("a failed import leaves history intact and a retry is one undoable edit", async () => {
  const replacement = [createBlankPixels(), icon, createBlankPixels()];
  const read = vi.spyOn(strip, "readFlipbookStrip")
    .mockRejectedValueOnce(new Error("bad format"))
    .mockResolvedValueOnce(replacement);
  const choose = () => fireEvent.change(screen.getByLabelText("PNG strip file"), {
    target: { files: [new File(["x"], "strip.png")] },
  });
  open();
  click("Duplicate");
  act(() => command("Open PNG Strip…").action());
  expect(screen.getByText(/256 × 32 px/)).toBeInTheDocument();
  choose();
  expect(await screen.findByRole("alert")).toHaveTextContent("unchanged");
  expect(readDraft(draftKey())).toEqual([icon, icon]);
  choose();
  expect(await screen.findByText("Flipbook · 1 / 3")).toBeInTheDocument();
  expect(read).toHaveBeenCalledTimes(2);
  expect(readDraft(draftKey())).toEqual(replacement);
  click("undo");
  expect(screen.getByText("Flipbook · 2 / 2")).toBeInTheDocument();
  expect(readDraft(draftKey())).toEqual([icon, icon]);
  click("redo");
  expect(readDraft(draftKey())).toEqual(replacement);
});

test("cancelling while the browser decodes a strip ignores its late result", async () => {
  let resolve!: (frames: boolean[][]) => void;
  const pending = new Promise<boolean[][]>((done) => { resolve = done; });
  vi.spyOn(strip, "readFlipbookStrip").mockReturnValue(pending);
  open();
  act(() => command("Open PNG Strip…").action());
  fireEvent.change(screen.getByLabelText("PNG strip file"), {
    target: { files: [new File(["x"], "strip.png")] },
  });
  click("Cancel");
  await act(async () => resolve([icon, icon]));
  expect(screen.getByText("Flipbook · 1 / 1")).toBeInTheDocument();
  expect(readDraft(draftKey())).toBeNull();
});

test("Show in City snapshots the focused window's latest stroke, speed and personal frames", () => {
  const openWindowAnimated = vi.fn();
  const animation = { openWindowAnimated, closeWindowAnimated: vi.fn(), cancelPendingOpens: vi.fn() };
  render(
    <WindowOpenAnimationContext.Provider value={animation}>
      <Flipbook focused icon={icon} windowId="my-window" onBack={vi.fn()} />
    </WindowOpenAnimationContext.Provider>,
  );
  expect(command("Show in City").disabled).toBe(true);
  click("Duplicate");
  click("5 fps");
  click("4 fps");
  const area = screen.getByLabelText(/^Frame canvas/);
  area.setPointerCapture = vi.fn();
  vi.spyOn(area, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 256, 256));
  fireEvent.pointerDown(area, { pointerId: 1, clientX: 4, clientY: 4, buttons: 1 });
  expect(useFlipbookShow.getState().pending).toBeNull();
  act(() => command("Show in City").action());
  const frames = [icon, paintPixel(icon, 0, "pencil")];
  expect(readDraft(draftKey())).toEqual(frames);
  expect(useFlipbookShow.getState().pending).toEqual({ editorId: "my-window", fps: 4, frames });
  expect(openWindowAnimated).toHaveBeenCalledWith(expect.objectContaining({
    id: "finderHeights", openerWindowId: "my-window", sourceRect: expect.any(Function),
  }));
  click("undo");
  expect(readDraft(draftKey())).toEqual([icon, icon]);
  expect(useFlipbookShow.getState().pending?.frames).toEqual(frames);
});
