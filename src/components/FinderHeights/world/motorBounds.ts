import { MathUtils } from "three";

export const footprints = [
  [62, 55], [72, 53], [66, 54], [68, 56], [74, 71],
  [68, 61], [68, 66], [68, 63], [72, 56],
].map(([width, depth]) => [width * .14, depth * .13] as const);

export const blocks = Array.from({ length: 9 }, (_, stop) => ({
  stop,
  x: (stop % 3 - 1) * 16,
  z: (Math.floor(stop / 3) - 1) * 16,
}));

type Point = { x: number; z: number };
const radius = 0.35;

export function limitWalk(p: Point, tram: Point & { yaw: number; stopped: boolean }) {
  const c = Math.cos(tram.yaw);
  const s = Math.sin(tram.yaw);
  const dx = p.x - tram.x;
  const dz = p.z - tram.z;
  const side = dx * c - dz * s;
  const along = dx * s + dz * c;
  const overlap = 1 + radius - Math.abs(side);
  const end = 3.5 + radius - Math.abs(along);
  if (tram.stopped && end > 0 && end < overlap) {
    const push = along < 0 ? -end : end;
    p.x += push * s;
    p.z += push * c;
  } else if (overlap > 0 && end > 0) {
    const push = side < 0 ? -overlap : overlap;
    p.x += push * c;
    p.z -= push * s;
  }
  for (const b of blocks) {
    const [width, depth] = footprints[b.stop];
    const x = p.x - b.x;
    const z = p.z - b.z;
    const portal = Math.abs(x) < 1.1 + (depth > 8 ? -radius : radius);
    const front = portal && z > 0 ? 4 : depth / 2;
    const ox = width / 2 + radius - Math.abs(x);
    const oz = front + radius - Math.abs(z);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += x < 0 ? -ox : ox;
    else p.z += z < 0 ? -oz : oz;
  }
  const edge = 26.4 - radius;
  p.x = MathUtils.clamp(p.x, -edge, edge);
  p.z = MathUtils.clamp(p.z, -edge, edge);
}
