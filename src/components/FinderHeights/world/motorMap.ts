import { MathUtils, Vector3, type PerspectiveCamera } from "three";

import type { TramPose } from "./contracts";

const angle = Math.PI / 4;
const elevation = Math.PI / 6;
const mapView = new Vector3().setFromSphericalCoords(72, Math.PI / 2 - elevation, angle);
const pixelsPerUnit = (120 * Math.SQRT2) / 16;

export function blendAngle(from: number, to: number, t: number) {
  const delta = to - from;
  return from + Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
}

export function tramCameraProgress(progress: number) {
  return Math.max(0, (progress - 0.3) / 0.7);
}

export function projectMap(camera: PerspectiveCamera, progress: number, tram?: TramPose, seatShift = 0) {
  if (tram) {
    // Stay beside the roof until the camera is level with the rear passenger window.
    const slide = MathUtils.smoothstep(progress, 0, 0.3);
    const across = 1.65 * slide;
    const along = (1.875 - seatShift) * MathUtils.smoothstep(progress, 0, 0.14);
    camera.position.x += across * Math.cos(tram.yaw) + along * Math.sin(tram.yaw);
    camera.position.z += along * Math.cos(tram.yaw) - across * Math.sin(tram.yaw);
    progress = tramCameraProgress(progress);
  }
  const t = MathUtils.smootherstep(progress, 0, 1);
  const position = camera.position;
  const height = MathUtils.lerp(position.y, mapView.y, t);
  // Rise between the platforms before crossing the neighbouring rooftops.
  const above = MathUtils.smoothstep(height, 13, 30);
  position.x += (mapView.x - position.x) * above * t;
  position.z += (mapView.z - position.z) * above * t;
  position.y = height;
  const aim = MathUtils.smootherstep(progress, 0, 0.64);
  camera.rotation.set(
    MathUtils.lerp(camera.rotation.x, -elevation, aim),
    blendAngle(camera.rotation.y, angle, aim),
    0,
    "YXZ",
  );

  // Fade perspective depth before the map scale takes over to avoid zooming out mid-descent.
  const { aspect, far } = camera;
  const scale = Math.min(aspect / 833, 1 / 550);
  const focal = 1 / Math.tan(MathUtils.degToRad(camera.fov / 2));
  const w = (t * focal) / (2 * scale * pixelsPerUnit);
  const perspective = (1 - t) ** 5;
  // As the lens widens its virtual eye moves behind the physical camera.
  // Keep the near plane above street level even on a portrait viewport.
  const portrait = 1 - MathUtils.smoothstep(aspect, 1, 1.5);
  const shift = portrait * Math.min(64, 0.9 * w / Math.max(0.0001, perspective));
  const near = camera.near - shift * (1 - MathUtils.smoothstep(progress, 0.55, 0.9));
  const front = perspective * near + w;
  const back = perspective * far + w;
  camera.projectionMatrix.set(
    focal / aspect, 0, 0, 0,
    0, focal, 0, 0,
    0, 0, -(front + back) / (far - near), -(back * near + front * far) / (far - near),
    0, 0, -perspective, w,
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
