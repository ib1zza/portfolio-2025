import { step, type Rail, type Ball } from "./physics";

export type Point = { x: number; y: number };
export const names = ["Twin drive", "Orrery", "Cascade"];
export const limit = 40;
const wheel = (x: number, y: number, r: number, spin: number) => ({
  x,
  y,
  r,
  spin,
});
const rail = (x: number, y: number, u: number, v: number) => ({ x, y, u, v });

function layout(index: number) {
  if (index === 1) {
    const wheels = [wheel(300, 200, 69, 1.4)],
      rails: Rail[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      wheels.push(
        wheel(
          300 + 198 * Math.cos(a),
          200 + 139 * Math.sin(a),
          i % 2 ? 34 : 27,
          i % 2 ? -1.7 : 1.9,
        ),
      );
    }
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        rails.push(
          rail(300 + i * 195, 200 + j * 153, 300 + i * 258, 200 + j * 91),
        );
      }
    return { wheels, rails };
  }
  if (index === 2) {
    const wheels = [
      wheel(102, 90, 42, 1.8),
      wheel(498, 90, 42, -1.8),
      wheel(300, 162, 36, 1.4),
      wheel(180, 259, 45, 2),
      wheel(420, 259, 45, -2),
      wheel(300, 325, 27, -2),
    ];
    const rails = [
      rail(30, 148, 222, 204),
      rail(570, 148, 378, 204),
      rail(221, 99, 150, 51),
      rail(379, 99, 450, 51),
      rail(300, 225, 230, 302),
      rail(300, 225, 370, 302),
      rail(37, 254, 175, 357),
      rail(563, 254, 425, 357),
    ];
    return { wheels, rails };
  }
  const wheels = [
    wheel(169, 162, 69, 1.04),
    wheel(431, 238, 69, -1.04),
    wheel(273, 115, 41, -1.72),
    wheel(327, 285, 41, 1.72),
    wheel(83, 233, 38, -1.9),
    wheel(517, 167, 38, 1.9),
    wheel(421, 67, 30, 1.5),
    wheel(179, 333, 30, -1.5),
  ];
  const rails = [
    rail(44, 119, 124, 39),
    rail(476, 361, 556, 281),
    rail(140, 278, 234, 228),
    rail(460, 122, 366, 172),
    rail(49, 304, 108, 352),
    rail(551, 96, 492, 48),
  ];
  return { wheels, rails };
}

export function distance(p: Point, r: Rail) {
  const dx = r.u - r.x,
    dy = r.v - r.y;
  const f = Math.max(
    0,
    Math.min(
      1,
      ((p.x - r.x) * dx + (p.y - r.y) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  return Math.hypot(p.x - r.x - dx * f, p.y - r.y - dy * f);
}
export function machine(index: number) {
  const { wheels, rails } = layout(index);
  const balls: Ball[] = [];
  const tracks = new Map<Ball, Point[]>();
  const state = {
    index,
    wheels,
    rails,
    balls,
    tracks,
    time: 0,
    gravity: 1.45,
    rotate: true,
    magnet: null as Point | null,
    selected: -1,
    preview: null as Rail | null,
    base: rails.length,
  };
  for (let i = 0; i < 23; i++) drop(state);
  return state;
}
export type Machine = ReturnType<typeof machine>;
export function drop(m: Machine, aim?: Point) {
  if (m.balls.length >= limit) return;
  for (let a = 0; a < 70; a++) {
    const x =
      aim && a < 22
        ? aim.x + Math.sin(a * 2.4) * a * 3
        : 26 + Math.random() * 548;
    const y =
      aim && a < 22
        ? aim.y + Math.cos(a * 2.4) * a * 3
        : 26 + Math.random() * 348;
    if (x < 18 || x > 582 || y < 18 || y > 382) continue;
    if (
      m.wheels.some((w) => Math.hypot(w.x - x, w.y - y) < w.r + 9) ||
      m.rails.some((r) => distance({ x, y }, r) < 12) ||
      m.balls.some((b) => Math.hypot(b.x - x, b.y - y) < 17)
    )
      continue;
    const b = {
      x,
      y,
      vx: Math.random() * 350 - 175,
      vy: Math.random() * 350 - 175,
    };
    m.balls.push(b);
    m.tracks.set(b, []);
    return;
  }
}
export function reposition(m: Machine, p: Point) {
  const w = m.wheels[m.selected];
  if (
    !w ||
    p.x < w.r + 12 ||
    p.x > 588 - w.r ||
    p.y < w.r + 12 ||
    p.y > 388 - w.r
  )
    return;
  if (
    m.wheels.some(
      (other) =>
        other !== w &&
        Math.hypot(other.x - p.x, other.y - p.y) < w.r + other.r + 2,
    ) ||
    m.rails.some((r) => distance(p, r) < w.r + 5)
  )
    return;
  w.x = p.x;
  w.y = p.y;
}
export function tick(m: Machine, dt: number) {
  m.time += dt;
  if (m.rotate) m.gravity += dt * 0.71;
  for (const b of m.balls) {
    const trail = m.tracks.get(b)!;
    trail.push({ x: b.x, y: b.y });
    if (trail.length > 9) trail.shift();
    if (m.magnet) {
      const dx = m.magnet.x - b.x,
        dy = m.magnet.y - b.y;
      const gain = (dt * 1950) / Math.max(28, Math.hypot(dx, dy));
      b.vx += dx * gain;
      b.vy += dy * gain;
    }
  }
  step(
    m.balls,
    m.rails,
    m.wheels,
    440 * Math.cos(m.gravity),
    440 * Math.sin(m.gravity),
    dt,
  );
}
