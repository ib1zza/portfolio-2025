import { drawWheel, drawFrame } from "./engrave";
import { type Machine, type Point } from "./machine";
import type { Rail } from "./physics";

type Pen = CanvasRenderingContext2D;
function disc(c: Pen, x: number, y: number, r: number, color = "black") {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function pipe(c: Pen, r: Rail) {
  c.save();
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(r.x, r.y);
  c.lineTo(r.u, r.v);
  c.lineWidth = 7;
  c.strokeStyle = "black";
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = "white";
  c.stroke();
  c.setLineDash([2, 4]);
  c.lineWidth = 1;
  c.strokeStyle = "black";
  c.stroke();
  for (const p of [
    { x: r.x, y: r.y },
    { x: r.u, y: r.v },
  ]) {
    disc(c, p.x, p.y, 5);
    disc(c, p.x, p.y, 3, "white");
    disc(c, p.x, p.y, 1);
  }
  c.restore();
}
function ball(c: Pen, x: number, y: number) {
  x = Math.round(x);
  y = Math.round(y);
  disc(c, x, y, 8, "white");
  disc(c, x, y, 7.3);
  disc(c, x - 1, y - 1, 4.7, "white");
  disc(c, x + 0.2, y + 0.2, 4);
  disc(c, x - 2, y - 2, 2, "white");
  c.fillStyle = "white";
  c.fillRect(x + 2, y + 2, 1, 1);
}
function reticle(c: Pen, { x, y }: Point) {
  c.beginPath();
  c.moveTo(x - 13, y);
  c.lineTo(x + 13, y);
  c.moveTo(x, y - 13);
  c.lineTo(x, y + 13);
  c.lineWidth = 6;
  c.strokeStyle = "white";
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = "black";
  c.stroke();
}
function dial(c: Pen, m: Machine) {
  c.save();
  c.translate(300, 200);
  for (let i = 0; i < 60; i++) {
    c.rotate(Math.PI / 30);
    c.fillStyle = "black";
    c.fillRect(-0.6, 34, 1.2, i % 5 ? 2 : 6);
  }
  disc(c, 0, 0, 30);
  disc(c, 0, 0, 28, "white");
  c.rotate(m.gravity);
  c.beginPath();
  c.moveTo(24, 0);
  c.lineTo(-18, 10);
  c.lineTo(-12, 0);
  c.lineTo(-18, -10);
  c.closePath();
  c.fillStyle = "black";
  c.fill();
  disc(c, 0, 0, 4, "white");
  disc(c, 0, 0, 2);
  c.restore();
}

export function paint(c: Pen, m: Machine, keyboardPoint?: Point | null) {
  c.save();
  drawFrame(c, m.time);
  if (m.index === 0) dial(c, m);
  if (m.index === 1) {
    c.beginPath();
    c.ellipse(300, 200, 198, 139, 0, 0, Math.PI * 2);
    c.lineWidth = 2;
    c.strokeStyle = "black";
    c.setLineDash([3, 5]);
    c.lineDashOffset = -m.time * 14;
    c.stroke();
    c.setLineDash([]);
  }
  for (const r of m.rails) pipe(c, r);
  m.wheels.forEach((w, i) => {
    c.save();
    if (i === m.selected) {
      c.beginPath();
      c.arc(w.x, w.y, w.r + 6, 0, Math.PI * 2);
      c.setLineDash([3, 3]);
      c.strokeStyle = "black";
      c.stroke();
      c.setLineDash([]);
    }
    drawWheel(c, w.x, w.y, w.r, m.time * w.spin, (i + m.index) % 3);
    c.restore();
  });
  if (m.preview) {
    c.strokeStyle = "black";
    c.setLineDash([5, 4]);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(m.preview.x, m.preview.y);
    c.lineTo(m.preview.u, m.preview.v);
    c.stroke();
    c.setLineDash([]);
  }
  if (m.magnet) {
    c.save();
    c.translate(m.magnet.x, m.magnet.y);
    c.strokeStyle = "black";
    c.lineWidth = 1.5;
    c.setLineDash([5, 4]);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(
        0,
        0,
        12 + ((i * 19 + 58 - ((m.time * 34) % 57)) % 57),
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    c.restore();
  }
  for (const trail of m.tracks.values()) {
    trail.forEach((p, i) => {
      if (i % 2 === 0) disc(c, p.x, p.y, 1 + i * 0.19);
    });
  }
  for (const b of m.balls) ball(c, b.x, b.y);
  if (keyboardPoint) reticle(c, keyboardPoint);
  c.restore();
  const pixels = c.getImageData(0, 0, 600, 400);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const tone = pixels.data[i] < 135 ? 0 : 255;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = tone;
  }
  c.putImageData(pixels, 0, 0);
}
