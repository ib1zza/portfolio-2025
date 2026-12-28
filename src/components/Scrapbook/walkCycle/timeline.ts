import { edge, spriteSize } from "./scene";
import type { Actor, Position, Scenery } from "./scene";

export type Pose = Position & { frame: number; left: boolean };

function distance(a: Position, b: Position) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function outside(p: Position) {
  return p.x < 0 || p.y < 0 || p.x >= edge || p.y >= edge;
}

export function smoothPath(path: Position[]) {
  if (path.length < 3) return path;
  const smooth: Position[] = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const current = path[i];
    smooth.push({
      x: (path[i - 1].x + 2 * current.x + path[i + 1].x) / 4,
      y: (path[i - 1].y + 2 * current.y + path[i + 1].y) / 4,
    });
  }
  smooth.push(path[path.length - 1]);
  return smooth;
}

function measurement(path: Position[]) {
  const offset = [0];
  for (let i = 1; i < path.length; i++) offset.push(offset[i - 1] + distance(path[i - 1], path[i]));
  const length = offset[offset.length - 1];
  function at(travelled: number) {
    let a = 0, b = path.length - 1;
    while (b - a > 1) {
      const halfway = (a + b) >>> 1;
      if (offset[halfway] <= travelled) a = halfway;
      else b = halfway;
    }
    const ratio = (travelled - offset[a]) / (offset[b] - offset[a] || 1);
    return {
      x: path[a].x + ratio * (path[b].x - path[a].x),
      y: path[a].y + ratio * (path[b].y - path[a].y),
    };
  }
  return { length, at };
}

export function choreography(path: Position[], actor: Actor, size: number): Pose[] {
  const origin = path[0], end = path[path.length - 1];
  if (!origin || path.length < 2) return [];
  const crossing = outside(origin) && outside(end);
  const closed = distance(origin, end) <= 14;
  const { length, at } = measurement(closed ? path.concat(origin) : path);
  if (length < 16) return [];

  // A line inside the picture is walked in both directions. A route through
  // the edges or around a circuit loops without an on-screen jump.
  const trip = crossing || closed ? length : length * 2;
  const steps = actor.frames.length;
  const count = Math.min(160, Math.max(24, Math.round(trip / (size * 2.4))));
  // Keep the walk visible if a long route hits the frame budget.
  const limit = Math.floor(count / Math.min(steps, 7));
  const strides = Math.min(limit, Math.max(1, Math.round(trip / (actor.stride * size))));
  let left = false;
  return Array.from({ length: count }, (_, index) => {
    const position = index / count * trip;
    const returning = position > length;
    const d = returning ? trip - position : position;
    const before = at(Math.max(0, d - 6));
    const after = at(Math.min(length, d + 6));
    const vx = (after.x - before.x) * (returning ? -1 : 1);
    if (Math.abs(vx) > .9) left = vx < 0;
    const point = at(d);
    return {
      x: Math.round(point.x),
      y: Math.round(point.y),
      left,
      frame: Math.floor(position * strides * steps / trip) % steps,
    };
  });
}

export function setInk(image: Uint8ClampedArray, index: number, black: boolean) {
  const p = index * 4;
  image[p] = image[p + 1] = image[p + 2] = black ? 0 : 255;
  image[p + 3] = 255;
}

export function backdrop(background: Uint8Array) {
  const pixels = new Uint8ClampedArray(edge * edge * 4);
  for (let i = 0; i < background.length; i++) setInk(pixels, i, !!background[i]);
  return pixels;
}

export function stepInto(pixels: Uint8ClampedArray, view: Scenery, actor: Actor, pose: Pose, size: number) {
  const figure = actor.frames[pose.frame];
  for (let y = 0; y < spriteSize; y++) {
    const top = pose.y + 1 + (y - spriteSize) * size;
    for (let x = 0; x < spriteSize; x++) {
      const ink = figure[y * spriteSize + (pose.left ? spriteSize - x - 1 : x)];
      if (!ink) continue;
      const start = pose.x + (x - spriteSize / 2) * size;
      for (let row = Math.max(top, 0); row < Math.min(edge, top + size); row++) {
        for (let column = Math.max(start, 0); column < Math.min(edge, start + size); column++) {
          const index = row * edge + column;
          if (!view.mask[index]) setInk(pixels, index, ink === 1);
        }
      }
    }
  }
}

export function brush(mask: Uint8Array, from: Position, to: Position, radius: number, cover: boolean) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / Math.max(1, radius * .4)));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(from.x + (to.x - from.x) * i / steps);
    const y = Math.round(from.y + (to.y - from.y) * i / steps);
    for (let row = Math.max(0, y - radius); row <= Math.min(edge - 1, y + radius); row++) {
      const half = Math.floor(Math.sqrt(radius * radius - (row - y) ** 2));
      mask.fill(cover ? 1 : 0, row * edge + Math.max(0, x - half), row * edge + Math.min(edge, x + half + 1));
    }
  }
}
