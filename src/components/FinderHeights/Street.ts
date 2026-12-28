import { places } from "./island";
import { walker } from "./transit";
import { storefront, shopDoor, shopHeight, shopWidth } from "./StreetShops";

type Pen = CanvasRenderingContext2D;
export type StreetHit = {
  index: number;
  door: { left: number; top: number; right: number; bottom: number };
  x: number;
  y: number;
  width: number;
  height: number;
};

const black = "#000";
const white = "#fff";
const { sin, cos, PI } = Math;

function wrap(value: number) {
  return ((value % places.length) + places.length) % places.length;
}

function line(c: Pen, x: number, y: number, u: number, v: number) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}

function sky(
  c: Pen,
  time: number,
  night: boolean,
  w: number,
  horizon: number,
  vx: number,
) {
  const paper = night ? black : white;
  const ink = night ? white : black;
  c.fillStyle = paper;
  c.fillRect(0, 0, w, horizon + 1);
  c.fillStyle = c.strokeStyle = ink;
  if (night) {
    for (let i = 1; i < 175; i++) {
      const x = (w * ((i * 193) % 181)) / 181;
      const y = (horizon * ((i * 43) % 157)) / 157;
      c.fillRect(x, y, i % 3 ? 1 : 2, 2);
    }
    const r = Math.min(37, horizon * 0.17);
    c.beginPath();
    c.arc(vx - w * 0.08, horizon * 0.28, r, 0, PI * 2);
    c.fill();
  } else {
    for (let i = 0; i < 4; i++) {
      const x = vx - 164 + i * 36 + sin(time * 0.39 + i) * 28;
      const y = horizon * 0.26 + cos(time * 0.67 + i) * 17;
      const flap = sin(time * 3.2 + i * 3) * 5;
      c.lineWidth = 2;
      line(c, x - 9, y - flap, x, y);
      line(c, x, y, x + 8, y - flap);
    }
  }
  c.lineWidth = 1;
  for (let i = -10; i < 13; i++) {
    const x = vx + i * 28;
    const h = Math.round(32 + 21 * sin(i * 83));
    c.fillStyle = ink;
    c.fillRect(x, horizon - h, 26, h);
    c.fillRect(x + 15, horizon - h - 7, 5, 9);
    c.fillStyle = paper;
    for (let j = 7; j < h; j += 9)
      for (let n = 4; n < 24; n += 7) c.fillRect(x + n, horizon - j, 3, 5);
  }
  c.fillStyle = ink;
  c.fillRect(vx - 14, horizon - 90, 28, 93);
  c.fillRect(vx - 17, horizon - 94, 34, 6);
  c.fillRect(vx - 17, horizon - 62, 34, 4);
  c.beginPath();
  c.moveTo(vx - 15, horizon - 93);
  c.lineTo(vx, horizon - 130);
  c.lineTo(vx + 15, horizon - 93);
  c.fill();
  c.fillStyle = paper;
  c.beginPath();
  c.arc(vx, horizon - 76, 10, 0, PI * 2);
  c.fill();
  c.lineWidth = 2;
  line(c, vx, horizon - 76, vx, horizon - 83);
  line(c, vx, horizon - 76, vx + 5, horizon - 73);
}

function lamp(c: Pen, x: number, y: number, s: number, night: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const ink = night ? white : black;
  c.fillStyle = c.strokeStyle = ink;
  c.lineWidth = 3;
  c.fillRect(-3, -145, 6, 145);
  c.fillRect(-5, -27, 10, 27);
  c.fillRect(-9, -5, 18, 5);
  c.fillRect(-7, -33, 14, 4);
  c.fillRect(-7, -140, 14, 7);
  for (const n of [-1, 1]) {
    line(c, 0, -117, n * 17, -134);
    line(c, n * 17, -134, n * 17, -141);
    line(c, 0, -134, n * 21, -134);
    c.beginPath();
    c.arc(n * 17, -149, 10, 0, PI * 2);
    c.fillStyle = white;
    c.fill();
    c.stroke();
    if (night) {
      c.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        line(
          c,
          n * 17 + 13 * cos(a),
          -149 + 13 * sin(a),
          n * 17 + 16 * cos(a),
          -149 + 16 * sin(a),
        );
      }
    }
  }
  c.restore();
}

function streetcar(
  c: Pen,
  x: number,
  y: number,
  width: number,
  unit: number,
  night: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(width / 100, unit);
  c.fillStyle = c.strokeStyle = black;
  c.lineWidth = 2;
  c.fillRect(-39, -11, 78, 11);
  c.fillRect(-48, -104, 96, 97);
  c.fillRect(-42, -111, 84, 15);
  c.fillStyle = white;
  c.fillRect(-45, -101, 90, 90);
  c.fillRect(-39, -108, 78, 3);
  c.fillStyle = black;
  c.fillRect(-50, -102, 100, 4);
  c.fillRect(-45, -79, 90, 42);
  c.fillRect(-45, -33, 90, 18);
  c.fillRect(-26, -96, 52, 16);
  c.fillStyle = white;
  c.textAlign = "center";
  c.font = "bold 15px monospace";
  c.fillText("N° 9", 0, -83);
  for (const i of [-1, 0, 1]) {
    c.fillRect(i * 28 - 12, -75, 24, 34);
    c.fillStyle = black;
    c.fillRect(i * 28 - 12, -69, 24, 2);
    c.fillRect(i * 28 + 7, -66, 2, 14);
    c.fillStyle = white;
  }
  c.fillStyle = black;
  c.fillRect(-5, -59, 10, 10);
  c.fillRect(-8, -49, 16, 11);
  c.fillRect(-7, -61, 14, 4);
  c.fillStyle = white;
  c.fillRect(-15, -26, 30, 4);
  c.fillRect(-41, -7, 82, 2);
  for (const i of [-1, 1]) {
    c.beginPath();
    c.arc(i * 30, -24, 6, 0, PI * 2);
    c.fill();
    if (night) {
      c.fillRect(i * 30 - 9, -25, 18, 2);
      c.fillRect(i * 30 - 1, -33, 2, 18);
    }
  }
  c.strokeStyle = night ? white : black;
  line(c, -39, -110, 39, -110);
  line(c, -48, -102, -48, -10);
  line(c, 48, -102, 48, -10);
  c.restore();
}

export function drawStreet(
  c: Pen,
  position: number,
  time: number,
  night: boolean,
  selected: number,
  walking: boolean,
): StreetHit[] {
  const { width: w, height: h } = c.canvas;
  const hits: StreetHit[] = [];
  const paper = night ? black : white;
  const ink = night ? white : black;
  const streetWidth = Math.min(w, h * 2.85);
  const unit = Math.min(w / 550, h / 370, Math.max(h / 660, streetWidth / 920));
  const vx = w * 0.5 + streetWidth * 0.29;
  const horizon = h * 0.49 + (walking ? 2 * sin(position * 8 * PI) : 0);
  const depth = 115 * unit;
  const span = streetWidth * 0.397;
  const k = 0.96;
  const scale = (z: number) => 1 / (1 + k * z);
  const base = (s: number) => horizon + depth * s;
  const wall = (s: number) => vx - span * s;
  const first = Math.floor(position);
  const offset = first - position;
  c.save();
  c.fillStyle = paper;
  c.fillRect(0, 0, w, h);
  const skylineScale = Math.min(1, h / 370);
  c.save();
  c.scale(skylineScale, skylineScale);
  sky(
    c,
    time,
    night,
    w / skylineScale,
    horizon / skylineScale,
    vx / skylineScale,
  );
  c.restore();
  c.strokeStyle = c.fillStyle = ink;
  const nearest = (h - horizon) / depth;
  for (const v of [-0.61, -0.59, 0.08, 0.1, 0.31, 0.33, 0.38, 0.4]) {
    c.lineWidth = v === -0.61 || v === 0.38 ? 4 : 2;
    line(c, vx, horizon, vx + v * span * nearest, h);
  }
  c.lineWidth = 1;
  for (let i = 65; i >= -7; i--) {
    const z = i * 0.125 + offset;
    if (z <= -0.99) continue;
    const s = scale(z);
    if (s > nearest) continue;
    const y = base(s);
    line(c, wall(s), y, vx - span * 0.61 * s, y);
    line(c, vx + span * 0.4 * s, y, w, y);
    if (i % 5 === 0) continue;
    for (let j = 0; j < 11; j++) {
      const x = vx + span * s * (-0.55 + j * 0.073 + 0.016 * (i % 2));
      c.fillRect(x, y, 4 * s, 1);
    }
  }

  for (let i = 3; i >= -1; i--) {
    const z = i + offset + 0.39;
    if (z < -0.91) continue;
    const s = scale(z);
    if (s > nearest + 0.3) continue;
    c.save();
    c.translate(vx - span * 0.26 * s, base(s));
    c.scale(s * unit * 0.8, s * s * unit * 0.19);
    c.fillStyle = ink;
    c.beginPath();
    c.arc(0, 0, 22, 0, PI * 2);
    c.fill();
    c.strokeStyle = paper;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 18, 0, PI * 2);
    c.stroke();
    c.fillStyle = paper;
    for (let j = -2; j <= 2; j++)
      for (let l = -2; l <= 2; l++)
        if (j * j + l * l < 8) c.fillRect(l * 6 - 1.5, j * 6 - 1.5, 3, 3);
    c.restore();
  }

  for (let i = 10; i >= -1; i--) {
    const z = i + offset;
    const id = wrap(first + i);
    const far = scale(z + 0.5);
    if (far <= 0 || wall(far) > w || wall(far) < 0) continue;
    const near = scale(Math.max(-0.99, z - 0.5));
    const a = Math.max(0, Math.round(wall(near)));
    const b = Math.min(w, Math.round(wall(far)));
    const sheet = storefront(id, night, selected === id);
    c.imageSmoothingEnabled = false;
    for (let x = a; x < b; x++) {
      const s = (vx - x - 0.5) / span;
      const u = Math.min(
        shopWidth - 1,
        Math.max(0, Math.floor(((1 / s - 1) / k - z + 0.5) * shopWidth)),
      );
      c.drawImage(
        sheet,
        u,
        0,
        1,
        shopHeight,
        x,
        base(s) - shopHeight * s * unit,
        1,
        shopHeight * s * unit,
      );
    }
    if (b - a > streetWidth * 0.042) {
      const leftScale = scale(z + shopDoor.x / shopWidth - 0.5);
      const rightScale = scale(z + (shopDoor.x + shopDoor.width) / shopWidth - 0.5);
      const door = {
        left: wall(leftScale) / w,
        top: (base(leftScale) - (shopHeight - shopDoor.y) * leftScale * unit) / h,
        right: wall(rightScale) / w,
        bottom: (base(leftScale) - (shopHeight - shopDoor.y - shopDoor.height) * leftScale * unit) / h,
      };
      const count = Math.ceil((b - a) / 35);
      const width = (b - a) / count;
      for (let j = 0; j < count; j++) {
        const x = a + j * width;
        const s = (vx - x) / span;
        const height = 216 * unit * s;
        hits.unshift({ index: id, door, x, y: base(s) - height, width, height });
      }
    }
  }

  for (let i = 8; i >= -1; i--) {
    const z = i + offset;
    if (z <= -0.98) continue;
    const s = scale(z);
    const x = vx + span * 0.84 * s;
    if (x >= w) continue;
    const y = base(s);
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = 2;
    const height =
      unit * s * (300 + 50 * cos(((first + i) * 6 * PI) / places.length));
    c.fillRect(x, y - height, w - x, height);
    c.strokeRect(x, y - height, w - x, height);
    c.fillStyle = ink;
    for (let n = 0; n < 4; n++) {
      for (let j = 0; j < 20; j++) {
        const u = x + s * unit * (10 + 35 * j);
        if (u > w) break;
        c.fillRect(
          u,
          y - (n + 1) * 65 * unit * s,
          22 * unit * s,
          44 * unit * s,
        );
        c.fillStyle = paper;
        c.fillRect(
          u + 10 * unit * s,
          y - (n + 1) * 65 * unit * s,
          2 * unit * s,
          44 * unit * s,
        );
        c.fillStyle = ink;
      }
    }
  }
  for (let i = 6; i >= -1; i--) {
    const z = i + offset + 0.38;
    if (z <= -0.94) continue;
    const s = scale(z);
    lamp(c, vx - span * 0.75 * s, base(s), s * unit, night);
    lamp(c, vx + span * 0.45 * s, base(s), s * unit, night);
  }
  for (let i = 0; i < 5; i++) {
    const z = wrap(i * 2 + 0.25 + time * 0.24 - position) - 1;
    if (z < -0.85) continue;
    const s = scale(z);
    c.save();
    c.translate(vx + span * s * (i % 2 ? 0.54 : -0.69), base(s));
    c.scale(s * unit * 4.5, s * unit * 4.5);
    walker(c, i % 2 ? -1 : 1, -0.4, time, i);
    c.restore();
  }
  const tramZ = wrap(5.96 - position - time * 0.18) - 1;
  const tram = scale(tramZ);
  if (tram < 12) {
    const x = vx + span * 0.205 * tram;
    const height = Math.min(unit, span / 350) * tram;
    streetcar(c, x, base(tram), height * 100, height, night);
  }
  c.restore();
  return hits;
}
