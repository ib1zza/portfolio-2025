import { act, cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import type { MotionCard } from "./filmstrip/motionRecorder";
import type { WorldHandle } from "./WorldCanvas";
import { useMotionCard } from "./MotionCardCapture";
import FinderHeights from "./FinderHeights";

const record = vi.fn<WorldHandle["record"]>();
let stopAt: (index: number) => void;
vi.mock("./camera", async (original) => ({
  ...await original<typeof import("./camera")>(),
  start: (_canvas: HTMLCanvasElement, _read: unknown, _time: unknown, onStop: typeof stopAt) => {
    stopAt = onStop;
    return { record, refresh: vi.fn(), dispose: vi.fn() };
  },
}));

const gif = new Blob(["moving"], { type: "image/gif" });
const still = new Blob(["still"], { type: "image/png" });
const create = vi.fn<(blob: Blob) => string>();
const revoke = vi.fn<(url: string) => void>();
let finish: (card: MotionCard) => void;
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  record.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  create.mockImplementation((blob) => "blob:" + blob.type + "-" + create.mock.calls.length);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = create;
    static revokeObjectURL = revoke;
  });
  useWindowManager.setState({ focusedWindowId: "city" });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  useWindowManager.setState({ focusedWindowId: undefined });
  history.replaceState(null, "", "/");
});

function mount(search = "?ride=Tram&line=9&stop=about") {
  history.replaceState(null, "", "/finder-heights" + search);
  const city = (active: boolean) => <FinderHeights windowId="city" active={active}
    onOpen={vi.fn()} onClose={vi.fn()} onRouteChange={vi.fn()} />;
  const { rerender, unmount } = render(city(true));
  return { deactivate: () => rerender(city(false)), unmount };
}
const scene = () => document.querySelector<HTMLCanvasElement>("canvas[data-scene]")!;
const command = () => useMenuStore.getState().fileMenuOverrides!.find((item) => item?.title === "Record postcard…")!;
const key = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const button = (name: string) => screen.getByRole("button", { name, exact: true });
const dialog = () => screen.getByRole("dialog", { name: "Moving postcard" });
const complete = async () => { await act(async () => finish({ gif, still })); };

test("the project title is fixed when the shutter opens, and a passing stop keeps the take running", async () => {
  mount();
  act(() => command().action());
  const [caption, signal, progress] = record.mock.calls[0];
  expect(caption).toBe("No. 9 / Macintosh Portfolio");
  expect(command().disabled).toBe(true);
  expect(scene()).toHaveFocus();
  key("r");
  expect(record).toHaveBeenCalledTimes(1);
  act(() => { progress(0.5); stopAt(3); });
  expect(button("Cancel recording")).toHaveTextContent("1.8 s");
  expect(signal.aborted).toBe(false);
  await complete();
  expect(dialog()).toHaveTextContent(caption);
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  key("m");
  expect(screen.getByRole("button", { name: "Tram", hidden: true })).toHaveAttribute("aria-pressed", "true");
  key("Escape");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(scene()).toHaveFocus();
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
});

test.each(["Escape", "cancel button", "change mode", "pause", "hide tab", "blur", "deactivate", "unmount"])(
  "%s cancels the recording and ignores its late result", async (action) => {
    const city = mount("?ride=Walk");
    key("r");
    const [, signal] = record.mock.calls[0];
    if (action === "Escape") key("Escape");
    if (action === "cancel button") fireEvent.click(button("Cancel recording"));
    if (action === "change mode") fireEvent.click(button("Ferry"));
    if (action === "pause") fireEvent.click(button("Pause"));
    if (action === "hide tab") {
      vi.spyOn(document, "hidden", "get").mockReturnValue(true);
      fireEvent(document, new Event("visibilitychange"));
    }
    if (action === "blur") fireEvent(window, new Event("blur"));
    if (action === "deactivate") city.deactivate();
    if (action === "unmount") city.unmount();
    expect(signal.aborted).toBe(true);
    await complete();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel recording" })).toBeNull();
    expect(create).not.toHaveBeenCalled();
    if (action === "Escape" || action === "cancel button") {
      expect(button("Walk")).toHaveAttribute("aria-pressed", "true");
      expect(scene()).toHaveFocus();
    }
  },
);

test("reduced motion waits for Play, shows one loop on request, and only Save GIF downloads", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  mount("?show=simplex");
  expect(command().disabled).toBe(true);
  key("r");
  expect(record).not.toHaveBeenCalled();
  fireEvent.click(button("Play"));
  key("r");
  await complete();
  const preview = within(dialog());
  const image = preview.getByRole("img", { name: "Simplex Clinic moving postcard" });
  expect(create).toHaveBeenLastCalledWith(still);
  fireEvent.click(preview.getByRole("button", { name: "Play" }));
  expect(create).toHaveBeenLastCalledWith(gif);
  fireEvent.load(image);
  act(() => vi.advanceTimersByTime(3600));
  expect(create).toHaveBeenLastCalledWith(still);
  expect(preview.getByRole("button", { name: "Play" })).toBeEnabled();
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  fireEvent.click(preview.getByRole("button", { name: "Save GIF" }));
  act(() => vi.runOnlyPendingTimers());
  const [download] = vi.mocked(HTMLAnchorElement.prototype.click).mock.contexts as HTMLAnchorElement[];
  expect(download.download).toBe("Finder Heights - Simplex Clinic.gif");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(revoke.mock.calls.flat().sort()).toEqual(create.mock.results.map(({ value }) => value).sort());
});

test("a late first take cannot replace the next postcard, and leaving Finder Heights discards its preview", async () => {
  const city = mount("?ride=Ferry");
  key("r");
  const abandoned = finish;
  key("Escape");
  key("r");
  await act(async () => abandoned({ gif, still }));
  expect(button("Cancel recording")).toBeEnabled();
  expect(create).not.toHaveBeenCalled();
  await complete();
  expect(dialog()).toHaveTextContent("Ferry");
  expect(create).toHaveBeenLastCalledWith(gif);
  city.deactivate();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(revoke).toHaveBeenCalledWith(create.mock.results[0].value);
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
});

test("the completed GIF stays available after leaving the tab and returning", async () => {
  mount("?ride=Ferry");
  key("r");
  await complete();
  const image = within(dialog()).getByRole("img").getAttribute("src");
  fireEvent(window, new Event("blur"));
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  hidden.mockReturnValue(false);
  fireEvent(document, new Event("visibilitychange"));
  fireEvent(window, new Event("focus"));
  expect(within(dialog()).getByRole("img")).toHaveAttribute("src", image);
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  fireEvent.click(within(dialog()).getByRole("button", { name: "Save GIF" }));
  expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
});

test("switching renderers interrupts a live take, while a finished postcard belongs to the scene", async () => {
  const fallback = vi.fn<WorldHandle["record"]>().mockResolvedValue({ gif, still });
  const error = vi.fn();
  const { result, rerender } = renderHook(({ renderer, mode }) => useMotionCard(true, mode, renderer, error),
    { initialProps: { renderer: record, mode: "Walk" } });
  act(() => { void result.current.start("About Me"); });
  const [, signal] = record.mock.calls[0];
  rerender({ renderer: fallback, mode: "Walk" });
  expect(signal.aborted).toBe(true);
  await complete();
  expect(result.current.capture).toBeUndefined();
  await act(() => result.current.start("About Me"));
  rerender({ renderer: record, mode: "Walk" });
  expect(result.current.capture).toEqual({ caption: "About Me", card: { gif, still } });
  rerender({ renderer: record, mode: "Ferry" });
  expect(result.current.capture).toBeUndefined();
  expect(error).not.toHaveBeenCalled();
});

test("a stalled camera reports a failure and allows a second take", async () => {
  record.mockRejectedValueOnce(new DOMException("Camera stalled", "TimeoutError"));
  mount("?ride=Ferry");
  await act(async () => command().action());
  expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t record this view.");
  expect(command().disabled).toBe(false);
  act(() => command().action());
  expect(screen.queryByRole("alert")).toBeNull();
  expect(button("Cancel recording")).toBeEnabled();
});
