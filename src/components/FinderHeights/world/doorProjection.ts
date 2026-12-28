import { Box3, Vector3, type PerspectiveCamera } from "three";
import { canvasRect } from "../doorRect";
import { blocks } from "./motorBounds";

export function projectDoor(canvas: HTMLCanvasElement, camera: PerspectiveCamera, stop: number) {
  const block = blocks[stop];
  if (!block || camera.position.z <= block.z + 4) return null;

  // Use the fixed opening even when the hinged panel is swinging inward.
  const corners = [[-.878, .072], [.878, .072], [.878, 2.592], [-.878, 2.592]]
    .map(([x, y]) => new Vector3(block.x + x, y, block.z + 4).applyMatrix4(camera.matrixWorldInverse));
  const bounds = new Box3();
  const near = -camera.near;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length];
    if (a.z <= near) bounds.expandByPoint(a.clone().applyMatrix4(camera.projectionMatrix));
    // At arm's length a tilted camera can cut through the doorway.
    if ((a.z <= near) !== (b.z <= near)) {
      const edge = a.clone().lerp(b, (near - a.z) / (b.z - a.z));
      bounds.expandByPoint(edge.applyMatrix4(camera.projectionMatrix));
    }
  }
  const { min, max } = bounds;
  if (bounds.isEmpty() || min.z > 1) return null;
  return canvasRect(canvas, (1 + min.x) / 2, (1 - max.y) / 2, (1 + max.x) / 2, (1 - min.y) / 2);
}
