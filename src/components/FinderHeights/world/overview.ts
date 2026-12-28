import { MathUtils, Matrix4, type PerspectiveCamera } from "three";
import { boatAt, carAt, createPicker, places } from "../island";
import type { Ride } from "../camera";
import type { WalkPose } from "./contracts";
import { projectMap } from "./motorMap";

export const overhead = (mode: Ride) => mode !== "Walk" && mode !== "Tram";

export function createOverview(camera: PerspectiveCamera) {
  const projection = new Matrix4();
  let pickAt: ReturnType<typeof createPicker> | undefined;
  let x = 0, y = 0, zoom = 1;
  let baseZoom = 1;
  let panX = 0, panY = 0, magnification = 1;
  const scale = () => Math.min(camera.aspect / 833, 1 / 550);

  function offsetCenter(dx: number, dy: number) {
    panX = MathUtils.clamp(panX - dx * camera.aspect / scale(), -370, 370);
    panY = MathUtils.clamp(panY - dy / scale(), -245, 245);
  }

  function reset() {
    panX = panY = 0;
    magnification = 1;
  }

  return {
    reset,
    pan(dx: number, dy: number) {
      const target = baseZoom * magnification;
      offsetCenter(dx / target, dy / target);
    },
    zoom(delta: number, u = 0.5, v = 0.5) {
      const before = 1 / (baseZoom * magnification);
      magnification = MathUtils.clamp(magnification * 1.22 ** delta, 1 / baseZoom, 3.5 / baseZoom);
      const after = 1 / (baseZoom * magnification);
      offsetCenter((u - 0.5) * (after - before), (v - 0.5) * (after - before));
    },
    locate(pose: WalkPose) {
      // Ground projection of the pedestrian and the direction of their next step.
      const u = 0.5 + ((pose.x - pose.z) * 7.5 - x) * scale() * zoom / camera.aspect;
      const v = 0.5 + ((pose.x + pose.z) * 3.75 - y) * scale() * zoom;
      const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
      return { u, v, angle: Math.atan2(c - s, (c + s) / 2) };
    },
    pick(u: number, v: number, time: number, tramTime: number) {
      const px = x + (u - 0.5) * camera.aspect / (scale() * zoom);
      const py = y + (v - 0.5) / (scale() * zoom);
      const boat = boatAt(time);
      if (Math.abs(px - boat.x) < 33 && Math.abs(py - boat.y - 7) < 20) return -3;
      pickAt ??= createPicker();
      return pickAt({ x: px, y: py }, time, carAt(tramTime));
    },
    project(mode: Ride, stop: number, time: number, amount: number, progress: number) {
      let settled = false;
      if (progress === 1) {
        const ferry = mode === "Ferry", selected = mode === "Stop";
        const target = ferry ? boatAt(time) : selected ? places[stop] : null;
        const toX = (target?.x ?? 0) + panX;
        const toY = (target?.y ?? 0) + panY + (ferry ? 7 : selected ? -43 : 0);
        baseZoom = ferry ? 2.9 : selected ? 2.45 : 1;
        const toZoom = baseZoom * magnification;
        x = Math.abs(toX - x) < .02 ? toX : MathUtils.lerp(x, toX, amount);
        y = Math.abs(toY - y) < .02 ? toY : MathUtils.lerp(y, toY, amount);
        // Interpolate the visible span so the point under the cursor stays fixed during zoom.
        zoom = Math.abs(toZoom - zoom) < .0001 ? toZoom : 1 / MathUtils.lerp(1 / zoom, 1 / toZoom, amount);
        settled = !ferry && x === toX && y === toY && zoom === toZoom;
        projectMap(camera, 1);
        camera.updateMatrixWorld();
      }
      const blend = MathUtils.smootherstep(progress, .54, 1);
      const z = MathUtils.lerp(1, zoom, blend);
      const offset = 2 * scale() * z * blend;
      projection.set(
        z, 0, 0, -x * offset / camera.aspect,
        0, z, 0, y * offset,
        0, 0, 1, 0,
        0, 0, 0, 1,
      );
      camera.projectionMatrix.premultiply(projection);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      return settled;
    },
  };
}
