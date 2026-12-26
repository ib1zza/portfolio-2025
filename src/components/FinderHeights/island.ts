import { landmark } from "./landmarks";
import { tram, walker, ferry } from "./transit";
import { tramAt, tramTrack } from "./world/tramPath";

type Pen = CanvasRenderingContext2D;
export type Point = { x: number; y: number };
export const places = [
  ["Icon Painter", "icon-painter"],
  ["Video Player", "video-player"],
  ["Clockwork", "clockwork"],
  ["Print Lab", "print-lab"],
  ["About Me", "about"],
  ["Model Viewer", "model-viewer"],
  ["Scrapbook", "scrapbook"],
  ["Dither Studio", "dither-studio"],
  ["Contact", "contact"],
].map(([name, url], id) => ({
  name,
  url,
  id,
  x: ((id % 3) - Math.floor(id / 3)) * 120,
  y: ((id % 3) + Math.floor(id / 3) - 2) * 60,
}));
const frontToBack = places.slice().sort((a, b) => b.y - a.y);

export function createPicker() {
  // The tall buildings overlap the lots behind them. Cache their silhouettes once.
  const mask = document.createElement("canvas");
  const halfWidth = 96;
  const roof = 160;
  const base = 48;
  mask.width = halfWidth * 2;
  mask.height = roof + base;
  const c = mask.getContext("2d", { willReadFrequently: true })!;
  c.translate(halfWidth, roof);
  const shapes = places.map(({ id }) => {
    c.clearRect(-halfWidth, -roof, mask.width, mask.height);
    landmark(c, id, 0, false);
    return c.getImageData(0, 0, mask.width, mask.height).data;
  });
  return (point: Point, time: number, car: ReturnType<typeof carAt>) => {
    const boat = boatAt(time);
    const near = (p: Point) =>
      Math.abs(p.x - point.x) < 33 && Math.abs(point.y - p.y + 10) < 21;
    const along = (point.x - car.x) * car.dx;
    const onTram = Math.abs(along) <= 35 &&
      Math.abs(point.y - car.y + 14 - 0.5 * along * car.dy) <= 21;
    if (near(boat)) return -3;
    let lot = -1;
    for (const p of frontToBack) {
      if (onTram && p.y < car.y) return -2;
      const dx = Math.round(point.x - p.x);
      const dy = Math.round(point.y - p.y);
      if (Math.abs(dx) + 2 * Math.abs(dy) <= 94) lot = p.id;
      if (dx < -halfWidth || dx >= halfWidth || dy < -roof || dy >= base) continue;
      const i = (dy + roof) * mask.width + dx + halfWidth;
      if (shapes[p.id][4 * i + 3] > 0) return p.id;
    }
    return onTram ? -2 : lot;
  };
}

const { sin, cos, PI } = Math;
function poly(c: Pen, fill: string, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = "black";
  c.stroke();
}
function line(c: Pen, x: number, y: number, u: number, v: number) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function disk(c: Pen, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, PI * 2);
  c.fillStyle = color;
  c.fill();
}
function diamond(c: Pen, w: number, y: number, color: string) {
  poly(c, color, -w, y, 0, y - w / 2, w, y, 0, y + w / 2);
}
function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function harbor(c: Pen, t: number, night: boolean, skylineOffset = 0) {
  const paper = night ? "black" : "white",
    ink = night ? "white" : "black";
  c.fillStyle = paper;
  c.fillRect(-1200, -620, 2400, 1240);
  const rnd = random(42);
  if (night) {
    c.fillStyle = "white";
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 1800 - 900,
        y = -174 - rnd() * 340;
      c.fillRect(x, y, 1, 1);
      if (sin(t * 1.1 + i) > 0.94) {
        c.fillRect(x - 2, y, 5, 1);
        c.fillRect(x, y - 2, 1, 5);
      }
    }
  }
  disk(c, -283, -202, 34, ink);
  if (night) disk(c, -270, -212, 31, paper);
  else {
    c.fillStyle = paper;
    for (let j = 0; j < 7; j++)
      c.fillRect(-320, -196 + j * 4, 74, 1 + j * 0.29);
  }
  for (let i = 0; i < 12; i++) {
    const x = ((i * 167 + 90 + t * 3) % 1900) - 950,
      y = -185 - rnd() * 102;
    for (let j = 0; j < 6; j++) {
      c.fillStyle = ink;
      c.fillRect(x + j * 5, y + j * 2, rnd() * 44 + 26, 1);
    }
  }
  // The 3D panorama needs a second copy without the sun and birds behind the rooftops.
  function skyline(x: number, y: number, width: number, height: number) {
    c.fillRect(x, y, width, height);
    if (skylineOffset) c.fillRect(x, y + skylineOffset, width, height);
  }
  if (skylineOffset) c.clearRect(-950, skylineOffset - 200, 1900, 56);
  for (let i = -950; i < 950; i += 9) {
    const h = 7 + rnd() * 17 + Math.max(0, Math.sin(i * 0.057)) * 11;
    c.fillStyle = ink;
    skyline(i, -148 - h, 10, h);
    if (rnd() > 0.8) skyline(i + 5, -163 - h, 1, 19);
    c.fillStyle = paper;
    for (let j = 3; j < h; j += 4)
      if (rnd() > 0.4) skyline(i + 3, -148 - h + j, 4, 1);
  }
  c.fillStyle = ink;
  skyline(-1200, -148, 2400, 2);
  for (let i = 0; i < 4700; i++) {
    const x = rnd() * 1600 - 800,
      y = rnd() * 609 - 144;
    const width = rnd() * 14 + 1;
    c.fillRect(x + sin(i + t * 1.5) * 3, y, width, 1);
    if (Math.abs(x + 283) < 34 && y < 60)
      c.fillRect(x - 5, y + 2, width * 1.6, 1);
  }
  for (let i = 0; i < 9; i++) {
    const x = 230 + sin(i * 18 + t * 0.24) * 102,
      y = -201 + cos(i + t * 0.42) * 28;
    c.strokeStyle = ink;
    const dy = 2.3 + sin(t * 3 + i) * 1.8;
    line(c, x, y, x - 5, y - dy);
    line(c, x, y, x + 5, y - dy);
  }
}
function tree(c: Pen, x: number, y: number, t: number, night: boolean) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "black";
  c.fillRect(-1, -11, 3, 11);
  c.translate(sin(x + y + t * 1.5), 0);
  for (const [a, b, r] of [
    [-3, -11, 5],
    [3, -12, 5],
    [0, -16, 6],
  ]) {
    disk(c, a, b, r + 1, "white");
    disk(c, a, b, r, "black");
    disk(c, a - 1, b - 2, night ? 1 : 2, "white");
  }
  c.restore();
}
function project(x: number, z: number) {
  return { x: (x - z) * 7.5, y: (x + z) * 3.75 };
}

function trackPaths() {
  const rails = new Path2D();
  const sleepers = new Path2D();
  for (const offset of [-0.72, 0.72]) {
    tramTrack.forEach(({ x, z, yaw }, i) => {
      const p = project(x + cos(yaw) * offset, z - sin(yaw) * offset);
      if (i === 0) rails.moveTo(p.x, p.y);
      else rails.lineTo(p.x, p.y);
    });
    rails.closePath();
  }
  tramTrack.forEach(({ x, z, yaw }, i) => {
    if (i % 2) return;
    const a = project(x + cos(yaw), z - sin(yaw));
    const b = project(x - cos(yaw), z + sin(yaw));
    sleepers.moveTo(a.x, a.y);
    sleepers.lineTo(b.x, b.y);
  });
  return { rails, sleepers };
}
let tracks: ReturnType<typeof trackPaths> | undefined;

function ground(c: Pen, night: boolean, t: number) {
  const paper = night ? "black" : "white",
    ink = night ? "white" : "black";
  c.lineWidth = 1;
  const w = 396;
  diamond(c, w, 16, "black");
  for (let i = -394; i < 395; i += 5) {
    c.fillStyle = "white";
    c.fillRect(i, (396 - Math.abs(i)) / 2 + 2, 1, 10);
  }
  diamond(c, w, 0, paper);
  c.strokeStyle = ink;
  for (let i = 0; i < 4; i++) {
    const r = w - 3 - i * 4;
    line(c, -r, 0, 0, r / 2);
    line(c, 0, r / 2, r, 0);
    line(c, -r, 0, 0, -r / 2);
    line(c, 0, -r / 2, r, 0);
  }
  for (const sign of [-1, 1]) {
    for (const k of [-60, 60]) {
      c.save();
      c.translate(k, k * 0.5 * sign);
      c.setLineDash([6, 6]);
      c.strokeStyle = ink;
      line(c, -173, 86.5 * sign, 173, -86.5 * sign);
      c.setLineDash([]);
      for (const n of [-134, -116, -17, 17, 116, 134]) {
        c.lineWidth = 2;
        for (let j = -5; j <= 5; j += 3)
          line(
            c,
            n + j - 4,
            (-n - j - 4) * 0.5 * sign,
            n + j + 4,
            (-n - j + 4) * 0.5 * sign,
          );
      }
      c.restore();
    }
  }
  tracks ??= trackPaths();
  c.strokeStyle = ink;
  c.stroke(tracks.sleepers);
  c.lineWidth = 1.5;
  c.stroke(tracks.rails);
  c.lineWidth = 1;
  for (const p of places) {
    c.save();
    c.translate(p.x, p.y);
    diamond(c, 94, 4, ink);
    diamond(c, 94, 0, "white");
    c.strokeStyle = "black";
    c.setLineDash([2, 4]);
    line(c, -87, 0, 0, 43);
    line(c, 0, 43, 87, 0);
    c.restore();
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = side * (21 + i * 56),
        y = (380 - Math.abs(x)) * 0.5;
      if (i % 2 === 0) tree(c, x, -y, t, night);
      else {
        c.fillStyle = ink;
        c.fillRect(x, -y - 21, 2, 21);
        disk(c, x + 1, -y - 21, 4, ink);
        disk(c, x + 1, -y - 21, 2, paper);
      }
    }
}

export function carAt(time: number) {
  const { x, z, yaw, stop } = tramAt(time);
  return {
    ...project(x, z),
    dx: cos(yaw) >= sin(yaw) ? 1 : -1,
    dy: -sin(yaw) >= cos(yaw) ? 1 : -1,
    stop,
  };
}
export function boatAt(time: number) {
  const f = (time * 27 + 135) % 1480;
  const x = Math.min(f, 1480 - f) - 370;
  const dx = f < 740 ? 1 : -1;
  return { x, y: 242 - Math.abs(x) * 0.5, dx, dy: x < 0 ? dx : -dx };
}
function balloon(c: Pen, t: number, night: boolean) {
  c.save();
  c.translate(-326 + sin(t * 0.19) * 23, -102 + cos(t * 0.56) * 8);
  c.strokeStyle = "black";
  c.lineWidth = 1;
  for (const i of [-1, 1]) line(c, i * 12, 5, i * 4, 27);
  c.fillStyle = "black";
  c.fillRect(-5, 25, 11, 7);
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.ellipse(0, 0, 18 - i * 4, 20, 0, 0, 2 * PI);
    c.fillStyle = (i % 2 === 1) !== night ? "white" : "black";
    c.fill();
    c.strokeStyle = night ? "white" : "black";
    c.stroke();
  }
  c.restore();
}
export function drawIsland(
  c: Pen,
  t: number,
  night: boolean,
  selected: number,
  car: ReturnType<typeof carAt>,
) {
  harbor(c, t, night);
  ground(c, night, t);
  const boat = boatAt(t);
  const actors: { y: number; draw: () => void }[] = [];
  const actor = (x: number, y: number, draw: () => void) => {
    actors.push({
      y,
      draw: () => {
        c.save();
        c.translate(Math.round(x), Math.round(y));
        draw();
        c.restore();
      },
    });
  };
  actor(car.x, car.y, () => tram(c, car.dx, car.dy, t, night));
  actor(boat.x, boat.y, () => ferry(c, boat.dx, boat.dy, t, night));
  places.forEach((p) => {
    actor(p.x, p.y, () => {
      if (p.id === selected) {
        c.lineWidth = 2;
        c.strokeStyle = "black";
        c.setLineDash([5, 4]);
        c.lineDashOffset = -t * 12;
        line(c, -88, 0, 0, 44);
        line(c, 0, 44, 88, 0);
        line(c, -88, 0, 0, -44);
        line(c, 0, -44, 88, 0);
        c.setLineDash([]);
        c.lineWidth = 1;
      }
      landmark(c, p.id, t, night);
    });
    actor(p.x - 68, p.y + 6, () => tree(c, 0, 0, t, night));
    actor(p.x + 67, p.y + 6, () => tree(c, 0, 0, t + 0.6, night));
  });
  for (let i = 0; i < 18; i++) {
    const sign = i % 2 ? 1 : -1,
      k = (i % 4 < 2 ? 60 : -60) + ((i % 3) - 1) * 4;
    const z = (t * (10 + (i % 6)) + i * 137) % 640;
    const f = Math.min(z, 640 - z) - 160;
    const dx = z < 320 ? 1 : -1;
    actor(k + f, (k - f) * 0.5 * sign, () =>
      walker(c, dx, -sign * dx, t + i, i % 4),
    );
  }
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
  balloon(c, t, night);
}
