import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import type { StlMesh } from "../../features/modelViewer/stl";
import ReliefViewer, { type ReliefTools } from "./ReliefViewer";
import { createReliefPrint } from "./reliefPrint";

vi.mock("./reliefPrint", () => ({ createReliefPrint: vi.fn() }));

const mesh: StlMesh = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  min: [0, 0, 0], max: [1, 1, 0], triangles: 1,
};

function setup() {
  vi.useFakeTimers();
  const print = {
    rotate: vi.fn(), reset: vi.fn(), render: vi.fn(), dispose: vi.fn(),
    capture: vi.fn(() => document.createElement("canvas")),
  };
  vi.mocked(createReliefPrint).mockReturnValue(print);
  const onReady = vi.fn<(tools: ReliefTools | null) => void>();
  const viewer = (light: number, isActive = true) => (
    <ReliefViewer mesh={mesh} light={light} isActive={isActive} className="" onReady={onReady} />
  );
  const view = render(viewer(315));
  const canvas = screen.getByRole("application", { name: /3D model/ });
  Object.defineProperties(canvas, { clientWidth: { value: 420 }, clientHeight: { value: 330 } });
  return { ...view, viewer, canvas, print, onReady };
}

function frame() {
  act(() => vi.advanceTimersToNextFrame());
}

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it("coalesces keyboard changes and keeps the latest light while inactive", async () => {
  const { viewer, rerender, canvas, print, onReady, unmount } = setup();
  frame();
  const tools = onReady.mock.lastCall?.[0];
  expect(print.render).toHaveBeenLastCalledWith(315, 330);
  fireEvent.keyDown(canvas, { key: "ArrowLeft", shiftKey: true });
  fireEvent.keyDown(canvas, { key: "ArrowDown" });
  expect(print.rotate.mock.calls).toEqual([[-1, 0], [0, 10]]);
  frame();
  frame();
  expect(print.render).toHaveBeenCalledTimes(2);
  rerender(viewer(135, false));
  frame();
  expect(print.render).toHaveBeenCalledTimes(2);
  rerender(viewer(135));
  frame();
  expect(print.render).toHaveBeenLastCalledWith(135, 330);
  const { signal } = new AbortController();
  await tools?.capture(signal);
  expect(print.capture).toHaveBeenCalledWith(135, signal);
  fireEvent.keyDown(canvas, { key: "Home" });
  expect(print.reset).toHaveBeenCalledOnce();
  unmount();
  frame();
  expect(print.render).toHaveBeenCalledTimes(3);
  expect(print.dispose).toHaveBeenCalledOnce();
  expect(onReady).toHaveBeenLastCalledWith(null);
});

it("withdraws the capture tools until WebGL restores the preview", () => {
  const { canvas, onReady, print } = setup();
  frame();
  const lost = new Event("webglcontextlost", { cancelable: true });
  fireEvent(canvas, lost);
  expect(lost.defaultPrevented).toBe(true);
  expect(screen.getByRole("alert")).toBeVisible();
  expect(onReady).toHaveBeenLastCalledWith(null);
  fireEvent(canvas, new Event("webglcontextrestored"));
  frame();
  expect(print.render).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(onReady).toHaveBeenLastCalledWith(expect.objectContaining({ capture: expect.any(Function) }));
});

it("reports an unavailable graphics context without exposing capture tools", () => {
  const { onReady } = setup();
  vi.mocked(createReliefPrint).mockImplementationOnce(() => { throw new Error("No GL"); });
  frame();
  expect(screen.getByRole("alert")).toHaveTextContent("WebGL 2");
  expect(onReady).toHaveBeenLastCalledWith(null);
});
