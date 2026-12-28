import { edge } from "./scene";

const bayer = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function printmaker(background: Uint8Array, mask?: Uint8Array) {
  function dot(x: number, y: number, ink = 1) {
    if (x < 0 || y < 0 || x >= edge || y >= edge) return;
    const index = y * edge + x;
    // Two-pixel screen cells survive nearest-neighbour scaling to 256 px.
    background[index] = Number(ink * 16 > bayer[((y >> 1) & 3) * 4 + ((x >> 1) & 3)]);
    if (mask) mask[index] = 1;
  }

  function rect(x: number, y: number, w: number, h: number, ink = 1) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) dot(i, j, ink);
    }
  }

  function oval(cx: number, cy: number, rx: number, ry: number, ink = 1) {
    for (let y = -ry; y <= ry; y++) {
      const span = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
      rect(cx - span, cy + y, span * 2 + 1, 1, ink);
    }
  }

  function line(x: number, y: number, x2: number, y2: number, width = 1, ink = 1) {
    const steps = Math.max(1, Math.abs(x2 - x), Math.abs(y2 - y));
    const pad = Math.floor(width / 2);
    for (let i = 0; i <= steps; i++) {
      const left = Math.round(x + (x2 - x) * i / steps) - pad;
      const top = Math.round(y + (y2 - y) * i / steps) - pad;
      rect(left, top, width, width, ink);
    }
  }

  function polygon(points: number[], ink = 1) {
    const rows = points.filter((_, i) => i % 2);
    const bottom = Math.max(...rows);
    for (let y = Math.min(...rows); y < bottom; y++) {
      const cuts: number[] = [];
      for (let i = 0; i < points.length; i += 2) {
        const [x1, y1] = [points[i], points[i + 1]];
        const next = (i + 2) % points.length;
        const [x2, y2] = [points[next], points[next + 1]];
        if ((y1 > y) !== (y2 > y)) {
          cuts.push(Math.round(x1 + (y - y1) * (x2 - x1) / (y2 - y1)));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2) rect(cuts[i], y, cuts[i + 1] - cuts[i], 1, ink);
    }
  }

  return { dot, rect, oval, line, polygon };
}

export type Press = ReturnType<typeof printmaker>;
