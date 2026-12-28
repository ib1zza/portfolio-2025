import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import { loadView, routeQuery, type View } from "./camera";
import { requestFlipbookShow, useFlipbookShow } from "./flipbookShow";
import FinderHeights from "./FinderHeights";

let view: () => View;
const postcard = vi.fn(() => document.createElement("canvas"));
vi.mock("./camera", async (original) => ({
  ...await original<typeof import("./camera")>(),
  start: (_: HTMLCanvasElement, read: () => View) => {
    view = read;
    return { refresh: vi.fn(), dispose: vi.fn(), postcard };
  },
}));
vi.mock("./filmstrip/print", async (original) => ({
  ...await original<typeof import("./filmstrip/print")>(),
  freezeFrame: (_: HTMLCanvasElement, mode: string, caption: string, night: boolean) =>
    ({ mode, caption, night, preview: "data:image/png;base64,AA==" }),
}));

afterEach(() => {
  history.replaceState(null, "", "/");
  useFlipbookShow.setState({ pending: null });
  useWindowManager.setState({ windows: {}, focusedWindowId: undefined });
  usePictureDisk.getState().eject();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const editorId = "iconPainter";
function show(fps = 5) {
  const frames = [Array(1024).fill(false), Array(1024).fill(true)];
  act(() => requestFlipbookShow({ frames, fps, editorId }));
  return frames;
}

function mount(active = true, search = "") {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  history.replaceState(null, "", "/finder-heights" + search);
  const editor = { id: editorId, title: "Bitmap", zIndex: 1, position: { x: 0, y: 0 }, size: { width: 400, height: 300 } };
  useWindowManager.setState({ windows: { [editorId]: editor }, focusedWindowId: active ? "city" : editorId });
  const onRouteChange = vi.fn();
  const city = (active: boolean) => <div data-window-id="city" tabIndex={-1}>
    <FinderHeights windowId="city" active={active} onOpen={vi.fn()} onClose={vi.fn()} onRouteChange={onRouteChange} />
  </div>;
  const { rerender, unmount } = render(city(active));
  function focus(active: boolean) {
    act(() => useWindowManager.setState({ focusedWindowId: active ? "city" : editorId }));
    rerender(city(active));
  }
  return { focus, unmount, onRouteChange };
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const escape = () => fireEvent.keyDown(document.body, { key: "Escape" });

test("the projector takes focus from the window frame on first open", () => {
  const { focus } = mount(false);
  show();
  document.querySelector<HTMLElement>('[data-window-id="city"]')!.focus();
  focus(true);
  expect(screen.getByRole("img", { name: "Flipbook Cinema" })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(view()).toEqual(loadView(""));
});

test("the pending clip is a private snapshot, consumed once on focus and replaced on a repeat visit", () => {
  const { focus, unmount } = mount(false);
  const frames = show();
  frames[0][0] = true;
  expect(useFlipbookShow.getState().pending?.frames[0][0]).toBe(false);
  focus(true);
  expect(useFlipbookShow.getState().pending).toBeNull();
  expect(view()).toMatchObject({ night: true, paused: false, show: { fps: 5 } });
  expect(routeQuery(view())).toBe("");
  expect(screen.getByRole("img", { name: "Flipbook Cinema" })).toBeVisible();
  focus(false);
  expect(view().paused).toBe(true);
  show(10);
  focus(true);
  expect(view()).toMatchObject({ paused: false, show: { fps: 10 } });
  click("Edit");
  expect(useWindowManager.getState().focusedWindowId).toBe(editorId);
  expect(view()).toEqual(loadView(""));
  unmount();
  mount();
  expect(view().show).toBeUndefined();
});

test("Escape restores the paused daylight project, including its URL, and keeps the strip", () => {
  const search = "?show=simplex&night=0";
  const { onRouteChange } = mount(true, search);
  click("Pause");
  show();
  click("Filmstrip");
  click("Snap 1/3");
  expect(postcard).toHaveBeenCalled();
  escape();
  expect(screen.getByRole("button", { name: "Retake frame 1, Flipbook at night" })).toBeVisible();
  expect(view()).toEqual({ ...loadView(search), paused: true });
  expect(onRouteChange.mock.calls.every(([query]) => query === search)).toBe(true);
  show();
  click("Cinema");
  expect(typeof view().show).toBe("string");
});

test("Back cancels both a pending visit and an active show, and closing the editor drops the show", () => {
  const { focus } = mount(false);
  const back = () => act(() => { window.dispatchEvent(new PopStateEvent("popstate")); });
  show();
  back();
  focus(true);
  expect(view().show).toBeUndefined();
  show();
  history.replaceState(null, "", "/finder-heights?ride=Ferry");
  back();
  expect(view()).toEqual(loadView("?ride=Ferry"));
  show();
  act(() => useWindowManager.setState({ windows: {} }));
  expect(view()).toEqual(loadView("?ride=Ferry"));
});

test("reduced motion waits for Play, and a guide ride takes over from the screening", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  mount();
  show();
  expect(view().paused).toBe(true);
  click("Play");
  expect(view().paused).toBe(false);
  const item = useMenuStore.getState().fileMenuOverrides?.find((item) => item?.title === "Route Guide…");
  act(() => item!.action());
  expect(view().paused).toBe(true);
  click("Ride here");
  expect(view()).toMatchObject({ ride: "Tram", gallery: true });
  expect(view().show).toBeUndefined();
});

test("a guest exhibition survives a screening and a new disk visit supersedes a pending show", () => {
  const { focus } = mount(false);
  const picture = { id: "guest", name: "Guest", createdAt: 0, dataUrl: "data:image/png;base64,AA==" };
  act(() => usePictureDisk.setState({ exhibition: [picture] }));
  show();
  focus(true);
  click("Done");
  expect(usePictureDisk.getState().exhibition).toEqual([picture]);
  expect(screen.getByRole("button", { name: "Eject disk" })).toBeVisible();
  focus(false);
  show();
  act(() => usePictureDisk.setState({ exhibition: [picture], visitRequested: true }));
  focus(true);
  expect(view().ride).toBe("Walk");
  expect(useFlipbookShow.getState().pending).toBeNull();
});
