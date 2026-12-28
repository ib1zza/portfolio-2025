import type { Actor, Scenery } from "./scene";
import { edge, spriteSize } from "./scene";
import type { Pose } from "./timeline";
import { backdrop, stepInto } from "./timeline";
import { ripple } from "./quay";

export type ScenePlan = {
  scenery: Scenery;
  river: boolean;
  poses: Pose[];
  actor: Actor;
  size: number;
};

export function sceneFrames({ scenery, river, actor, poses, size }: ScenePlan) {
  const clean = river ? null : backdrop(scenery.background);
  return (i: number) => {
    let pixels;
    if (clean) {
      pixels = clean.slice();
    } else {
      const field = scenery.background.slice();
      ripple(field, i / poses.length);
      pixels = backdrop(field);
    }
    stepInto(pixels, scenery, actor, poses[i], size);
    return pixels;
  };
}

export async function shoot(plan: ScenePlan, ms: number, signal: AbortSignal, progress: (percent: number) => void) {
  const { animationPatches, changedRegion } = await import("../../../features/scrapbook/gif");
  const frames = [];
  const render = sceneFrames(plan);
  let previous = null;
  let last = performance.now();
  for (let i = 0; i < plan.poses.length; i++) {
    signal.throwIfAborted();
    const pixels = render(i);
    frames.push(changedRegion(previous, pixels));
    previous = pixels;
    if (performance.now() - last >= 16) {
      progress(Math.round(100 * i / plan.poses.length));
      await new Promise(resolve => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  signal.throwIfAborted();
  return animationPatches(frames, ms / 1000);
}

export async function fromPicture(dataUrl: string, signal: AbortSignal): Promise<Scenery> {
  const image = new Image();
  if (!dataUrl.startsWith("data:image/png;base64,")) throw new Error("Choose a picture from Scrapbook.");
  image.src = dataUrl;
  await image.decode();
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = edge;
  try {
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("No canvas available.");
    const zoom = Math.max(edge / image.naturalWidth, edge / image.naturalHeight);
    const w = Math.round(image.naturalWidth * zoom);
    const h = Math.round(image.naturalHeight * zoom);
    pen.imageSmoothingEnabled = false;
    pen.fillStyle = "white";
    pen.fillRect(0, 0, edge, edge);
    pen.drawImage(image, Math.floor((edge - w) / 2), Math.floor((edge - h) / 2), w, h);
    const data = pen.getImageData(0, 0, edge, edge).data;
    const background = new Uint8Array(edge * edge);
    for (let j = 0; j < background.length; j++) background[j] = data[j * 4] < 128 ? 1 : 0;
    return {
      background, mask: new Uint8Array(edge * edge),
      path: [{ x: -40, y: 421 }, { x: 552, y: 421 }],
    };
  } finally { canvas.width = canvas.height = 0; }
}

export function asPlayer(bodies: boolean[][] | null): Actor | null {
  if (!bodies?.some(frame => frame.includes(true))) return null;
  const frames = bodies.map(body => {
    const sheet = new Uint8Array(spriteSize * spriteSize);
    body.forEach((on, index) => {
      if (!on) return;
      sheet[index] = 1;
      const column = index % spriteSize;
      for (const p of [index - spriteSize, index + spriteSize, column ? index - 1 : -1,
        column < spriteSize - 1 ? index + 1 : -1]) {
        if (sheet[p] === 0) sheet[p] = 2;
      }
    });
    return sheet;
  });
  return { name: "Flipbook", frames, stride: Math.max(12, frames.length * 3) };
}
