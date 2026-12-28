import { PerspectiveCamera, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer } from "three";
import { expect, it, vi } from "vitest";
import { captureStereo, placeEye } from "./stereo";

it("keeps a tilted facade in register while objects in front and behind move in opposite directions", () => {
  const center = new PerspectiveCamera(88, 1.8, .045, 178);
  center.position.set(7.6, 1.58, 9.6);
  center.rotation.set(.49, .9, 0, "YXZ");
  center.updateMatrixWorld();
  const camera = center.clone();
  const project = (depth: number) =>
    new Vector3(.3, .7, -depth).applyMatrix4(center.matrixWorld).project(camera);
  placeEye(camera, center, 7, 0);
  const subject = project(7);
  const near = project(3);
  const far = project(26);
  for (const eye of [-2, -1, 1, 2]) {
    placeEye(camera, center, 7, eye);
    expect(project(7).distanceTo(subject)).toBeCloseTo(0, 10);
    expect(project(3).y).toBeCloseTo(near.y, 10);
    expect((project(3).x - near.x) * eye).toBeLessThan(0);
    expect((project(26).x - far.x) * eye).toBeGreaterThan(0);
  }
});

it("restores street culling and the previous target before readback, then releases the shot on abort", async () => {
  const camera = new PerspectiveCamera(88, 1.8, .045, 178);
  const lens = camera.projectionMatrix.clone();
  const previous = new WebGLRenderTarget();
  let bound = previous;
  const release = vi.fn();
  const renderer = {
    getRenderTarget: () => bound,
    setRenderTarget: (target: WebGLRenderTarget) => { bound = target; },
    render: vi.fn(),
    readRenderTargetPixelsAsync(target: WebGLRenderTarget) {
      target.addEventListener("dispose", release);
      return new Promise(() => {});
    },
  } as unknown as WebGLRenderer;
  const controller = new AbortController();
  const positions: number[] = [];
  const shot = captureStereo(renderer, new Scene(), camera, () => positions.push(camera.position.x), controller.signal);
  expect(positions).toHaveLength(6);
  expect(positions.slice(0, 5)).toEqual([...positions.slice(0, 5)].sort((a, b) => a - b));
  expect(positions[2]).toBe(0);
  expect(positions[5]).toBe(0);
  expect(camera.projectionMatrix.equals(lens)).toBe(true);
  expect(bound).toBe(previous);
  controller.abort();
  await expect(shot).rejects.toMatchObject({ name: "AbortError" });
  expect(release).toHaveBeenCalledOnce();
});
