import { afterEach, expect, it, vi } from "vitest";
import type { WorldProps } from "../WorldCanvas";
import { createWorld } from "./runtime";

const render = vi.fn();
const setPictures = vi.fn();
const capture = vi.fn(async () => []);
vi.mock("./stereo", () => ({ captureStereo: () => capture() }));
vi.mock("three", async (original) => ({
  ...await original<typeof import("three")>(),
  WebGLRenderer: class {
    constructor({ canvas }: { canvas: HTMLCanvasElement }) { this.canvas = canvas; }
    canvas: HTMLCanvasElement;
    setSize(width: number, height: number) { Object.assign(this.canvas, { width, height }); }
    dispose() {}
  },
}));
vi.mock("./inkPass", () => ({ createInkPass: () => ({ render, dispose: vi.fn() }) }));
vi.mock("./buildings", () => ({ addBuildings: () => Object.assign(vi.fn(), { setPictures }) }));
vi.mock("./environment", () => ({ addEnvironment: () => vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function setup(hz = 60) {
  let resize!: () => void;
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  let pending: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    pending = fn;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => { pending = undefined; });
  const canvas = document.createElement("canvas");
  let width = 944;
  Object.defineProperties(canvas, {
    clientWidth: { get: () => width }, clientHeight: { value: 496 },
  });
  const props: WorldProps = {
    active: true, mode: "Map", stop: 4, paused: false, night: false, ref: null,
    tramTime: { current: 0 }, onStop: vi.fn(), onRide: vi.fn(), onOpen: vi.fn(), onSelect: vi.fn(), onReady: vi.fn(),
  };
  const input = { forward: 0, right: 0, turn: 0, sprint: false, lookX: 0, lookY: 0 };
  const context = { isContextLost: () => false } as WebGL2RenderingContext;
  const world = createWorld(canvas, context, props, input, vi.fn());
  let ticks = 0;
  return {
    props, world, canvas,
    scheduled: () => Boolean(pending),
    resize(w: number) { width = w; resize(); },
    advance(count = 1) {
      for (let i = 0; i < count; i++) {
        const callback = pending;
        pending = undefined;
        callback?.(++ticks * 1000 / hz);
      }
    },
  };
}

it("waits for the first street frame at 8 FPS and leaves the paused camera asleep", async () => {
  const { world, advance, props, scheduled } = setup(8);
  advance();
  world.sync({ ...props, mode: "Walk", paused: true });
  const take = () => world.stereo(new AbortController().signal);
  const photo = take();
  await expect(take()).rejects.toMatchObject({ name: "InvalidStateError" });
  advance(13);
  await Promise.resolve();
  expect(capture).not.toHaveBeenCalled();
  advance(3);
  await expect(photo).resolves.toEqual([]);
  expect(capture).toHaveBeenCalledOnce();
  advance(3);
  expect(scheduled()).toBe(false);
  await take();
  expect(scheduled()).toBe(false);
  world.dispose();
});

it("drops a queued exposure on cancellation, blur, hidden tabs or leaving Walk", async () => {
  const { world, advance, props } = setup(8);
  advance();
  const walk = { ...props, mode: "Walk" as const };
  world.sync(walk);
  const controller = new AbortController();
  const cancelled = world.stereo(controller.signal);
  controller.abort();
  await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  const blurred = world.stereo(new AbortController().signal);
  world.sync({ ...walk, active: false });
  await expect(blurred).rejects.toMatchObject({ name: "AbortError" });
  world.sync(walk);
  const hidden = world.stereo(new AbortController().signal);
  const visibility = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  await expect(hidden).rejects.toMatchObject({ name: "AbortError" });
  visibility.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  const changed = world.stereo(new AbortController().signal);
  world.sync(props);
  await expect(changed).rejects.toMatchObject({ name: "AbortError" });
  advance(30);
  expect(capture).not.toHaveBeenCalled();
  world.dispose();
});

it("recalls a departing tram when Ride here selects its current stop", () => {
  const { world, advance, props } = setup();
  const riding = { ...props, mode: "Tram" as const };
  world.sync(riding);
  advance(270);
  expect(props.tramTime.current).toBeGreaterThan(4);
  expect(world.tramStop).toBe(4);
  world.sync({ ...riding, active: false });
  props.tramTime.current = -1;
  world.sync({ ...riding, paused: true });
  advance();
  expect(world.tramStop).toBe(4);
  expect(props.tramTime.current).toBe(0);
  world.dispose();
});

it("flies to a flipbook, suspends it on blur and hands control back to the tram", () => {
  const { world, advance, props, scheduled } = setup();
  const c = { fillRect: vi.fn(), fillText: vi.fn(), beginPath() {}, arc() {}, lineTo() {}, fill() {} };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(c as unknown as CanvasRenderingContext2D);
  const frames = [Array(1024).fill(true), Array(1024).fill(false)];
  const show = { frames, editorId: "bitmap", fps: 2 };
  const city = { ...props, mode: "Stop" as const, show, stop: 1, night: true };
  world.sync(city);
  advance(90);
  expect(c.fillText).toHaveBeenCalledWith("F L I P B O O K", 440, 565);
  expect(c.fillRect.mock.calls.filter(([x, y, w]) => x === 112 && y === 0 && w === 288)).toHaveLength(3);
  world.sync({ ...city, active: false });
  expect(scheduled()).toBe(false);
  advance(120);
  world.sync({ ...city, paused: true });
  advance();
  expect(scheduled()).toBe(false);
  expect(props.tramTime.current).toBe(0);
  world.sync({ ...props, mode: "Tram" });
  advance(160);
  expect(props.tramTime.current).toBeGreaterThan(0);
  expect(props.onRide).not.toHaveBeenCalled();
  world.dispose();
});

it("keeps a focused print still, updates the opposite window of the same stop and resumes walking", () => {
  const { world, advance, props, scheduled } = setup();
  const gallery = { ...props, mode: "Walk" as const, stop: 3, print: 0 };
  world.sync(gallery);
  advance(60);
  expect(scheduled()).toBe(false);
  expect(render).toHaveBeenCalledTimes(1);
  world.sync({ ...gallery, print: 3 });
  advance(60);
  expect(scheduled()).toBe(false);
  expect(render).toHaveBeenCalledTimes(2);
  expect(props.tramTime.current).toBe(0);
  world.sync({ ...gallery, print: undefined });
  advance(3);
  expect(scheduled()).toBe(true);
  expect(props.tramTime.current).toBeGreaterThan(0);
  expect(props.onStop).not.toHaveBeenCalled();
  world.dispose();
});

it("samples completed ink passes without rendering again, then aborts on suspension", async () => {
  const { world, advance, props, scheduled } = setup();
  const drawImage = vi.fn();
  const pen = {
    drawImage, fillRect: vi.fn(), fillText: vi.fn(), measureText: () => ({ width: 300 }),
    getImageData: () => ({ data: new Uint8ClampedArray(512 * 512 * 4) }), putImageData: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(() => {});
  const record = () => world.record("Map", new AbortController().signal, vi.fn());
  advance(6);
  expect(drawImage).not.toHaveBeenCalled();
  render.mockClear();
  const result = record();
  advance(6);
  expect(render).toHaveBeenCalledTimes(3);
  expect(drawImage).toHaveBeenCalledTimes(1);
  expect(drawImage.mock.invocationCallOrder[0]).toBeGreaterThan(render.mock.invocationCallOrder[0]);
  world.sync({ ...props, paused: true });
  advance();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  await expect(record()).rejects.toMatchObject({ name: "AbortError" });
  expect(scheduled()).toBe(false);
  world.sync(props);
  const retry = record();
  world.dispose();
  await expect(retry).rejects.toMatchObject({ name: "AbortError" });
  expect(scheduled()).toBe(false);
});

it.each([60, 120, 144])("limits only a settled map at %i Hz and preserves the tram clock", (hz) => {
  const { world, advance, props } = setup(hz);
  advance(hz);
  expect(render.mock.calls.length).toBeGreaterThanOrEqual(30);
  expect(render.mock.calls.length).toBeLessThanOrEqual(31);
  expect(props.tramTime.current).toBeCloseTo(1, 1);
  render.mockClear();
  world.pan(.1, -.1);
  advance(10);
  expect(render).toHaveBeenCalledTimes(10);
  render.mockClear();
  world.sync({ ...props, mode: "Ferry" });
  advance(hz);
  expect(render).toHaveBeenCalledTimes(hz);
  world.dispose();
});

it("repaints on paused input, night and size changes, sleeps when hidden and resumes without catch-up", () => {
  const { world, canvas, advance, props, scheduled, resize } = setup();
  const paused = { ...props, paused: true, pictures: [] };
  world.sync(paused);
  advance();
  expect(scheduled()).toBe(false);
  resize(944);
  expect(scheduled()).toBe(false);
  world.zoom(1);
  advance();
  expect(render).toHaveBeenCalledTimes(2);
  expect(scheduled()).toBe(false);
  world.sync({ ...paused, night: true });
  advance();
  expect(setPictures).toHaveBeenCalledTimes(3);
  expect(setPictures).toHaveBeenLastCalledWith(paused.pictures, paused.onPrints);
  expect(render).toHaveBeenCalledTimes(3);
  expect(props.tramTime.current).toBe(0);
  world.sync(props);
  advance();
  world.sync({ ...props, active: false });
  expect(scheduled()).toBe(false);
  resize(2400);
  expect(canvas.width).toBe(944);
  world.sync(props);
  expect(canvas.width).toBe(1300);
  advance();
  resize(0);
  expect(scheduled()).toBe(false);
  resize(944);
  expect(scheduled()).toBe(true);
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(scheduled()).toBe(false);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(scheduled()).toBe(true);
  world.dispose();
  world.requestMotion();
  expect(scheduled()).toBe(false);
});
