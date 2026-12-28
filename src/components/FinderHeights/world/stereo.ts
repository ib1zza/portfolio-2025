import {
  Mesh, Raycaster, Vector2, WebGLRenderTarget,
  type PerspectiveCamera, type Scene, type WebGLRenderer,
} from "three";
import { SCRAPBOOK_IMAGE_SIZE as edge } from "../../../features/scrapbook/scrapbookImage";
import { shopWindows } from "../shopWindows";
import { createInkPass } from "./inkPass";
import { blocks } from "./motorBounds";

const eyes = [-2, -1, 0, 1, 2];
const columns = 3;

function focusDistance(camera: PerspectiveCamera, scene: Scene, print?: number) {
  if (print !== undefined) {
    const [stop, , , depth] = shopWindows[print];
    return camera.position.z - blocks[stop].z - depth;
  }
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2(), camera);
  ray.near = camera.near;
  ray.far = 14;
  const surfaces: Mesh[] = [];
  scene.traverseVisible((object) => {
    if (object instanceof Mesh && !("isInstancedMesh" in object)) surfaces.push(object);
  });
  return ray.intersectObjects(surfaces, false)[0]?.distance ?? 7;
}

export function placeEye(camera: PerspectiveCamera, center: PerspectiveCamera, focus: number, eye: number) {
  camera.copy(center, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  const projection = camera.projectionMatrix.elements;
  const offset = eye * Math.min(.13, .02 * focus / projection[0]);
  camera.translateX(offset);
  // Parallel axes keep rows aligned. Shift the frustum to pin the subject in every view.
  projection[8] -= offset * projection[0] / focus;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}

function expose(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera,
  target: WebGLRenderTarget, cull: () => void, print?: number) {
  const previous = renderer.getRenderTarget();
  const original = camera.clone();
  const center = camera.clone();
  const focus = focusDistance(camera, scene, print);
  // Leave room for the doorway and the pavement around a flat shop print.
  if (print !== undefined) center.zoom *= .65 / Math.min(1, center.aspect);
  const pass = createInkPass(renderer, camera);
  try {
    target.scissorTest = true;
    for (const [index, eye] of eyes.entries()) {
      placeEye(camera, center, focus, eye);
      cull();
      target.viewport.set(index % columns * edge, Math.floor(index / columns) * edge, edge, edge);
      target.scissor.copy(target.viewport);
      pass.render(scene, target);
    }
  } finally {
    renderer.setRenderTarget(previous);
    pass.dispose();
    camera.copy(original, false);
    cull();
  }
}

function unpack(pixels: Uint8Array) {
  const stride = edge * 4;
  return eyes.map((_, index) => {
    const image = new ImageData(edge, edge);
    const x = index % columns;
    const y = Math.floor(index / columns) * edge;
    for (let row = 0; row < edge; row++) {
      const start = ((y + edge - 1 - row) * columns + x) * stride;
      image.data.set(pixels.subarray(start, start + stride), row * stride);
    }
    if (image.data[3] !== 255) throw new Error("Missing stereo exposure");
    return image;
  });
}

export async function captureStereo(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera,
  cull: () => void, signal: AbortSignal, print?: number): Promise<readonly ImageData[]> {
  signal.throwIfAborted();
  const target = new WebGLRenderTarget(columns * edge, 2 * edge, { depthBuffer: false });
  const { width, height } = target;
  const pixels = new Uint8Array(width * height * 4);
  const listeners = new AbortController();
  try {
    expose(renderer, scene, camera, target, cull, print);
    signal.throwIfAborted();
    const read = await new Promise<boolean>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { signal: listeners.signal });
      renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height, pixels)
        .then(() => resolve(true), () => resolve(false));
    });
    signal.throwIfAborted();
    if (renderer.getContext().isContextLost()) throw new DOMException("Camera stopped", "AbortError");
    if (!read) throw new Error("Cannot read stereo exposure");
    return unpack(pixels);
  } finally {
    listeners.abort();
    target.dispose();
  }
}
