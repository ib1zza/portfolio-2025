import { MathUtils, type PerspectiveCamera } from "three";
import { shopWindows } from "../shopWindows";
import { blocks } from "./motorBounds";

// Keep the walking position on the pavement, clear of the tracks at z + 8.
const pavement = 6.25;

export function printPose(index: number) {
  const [stop, offset, height, depth] = shopWindows[index];
  const block = blocks[stop];
  return {
    x: block.x + offset, z: block.z + pavement,
    yaw: 0, pitch: Math.atan2(height - 1.58, pavement - depth),
  };
}

export function framePrint(camera: PerspectiveCamera, index: number) {
  const [stop, offset, height, depth, size] = shopWindows[index];
  const block = blocks[stop];
  const distance = pavement - depth;
  const span = 2 * distance * Math.tan(MathUtils.degToRad(camera.fov / 2));
  camera.position.set(block.x + offset, height, block.z + pavement);
  camera.rotation.set(0, 0, 0, "YXZ");
  camera.zoom = .78 * Math.min(1, camera.aspect) * span / size;
  // Keep passing pedestrians out of the exposure, including when paused.
  camera.near = Math.min(distance - .08, pavement - 4.1);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
