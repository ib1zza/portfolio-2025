import { oneBitPng } from "./oneBitPng";

type Pen = CanvasRenderingContext2D;
type Plate = { id: string; title: string; path: string };

const margin = 36;
const gap = 24;
const top = 88;
const width = 3 * 480 + 2 * (margin + gap);
const height = top + 320 + 76;
const phases = [-2, 0, 2];

function paper(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Cannot draw the proof strip");
  return ctx;
}

function printLabel(ctx: Pen, text: string, x: number, y: number) {
  const metrics = ctx.measureText(text);
  const offset = metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent;
  ctx.fillText(text, x, y + Math.round(offset / 2));
}

function heading(ctx: Pen, plate: Plate, number: string) {
  ctx.save();
  ctx.translate(margin, 20);
  ctx.scale(2, 2);
  ctx.lineWidth = 1.8;
  ctx.stroke(new Path2D(plate.path));
  ctx.restore();

  ctx.textBaseline = "middle";
  ctx.font = '44px "ChiKareGo2", monospace';
  ctx.fillText(plate.title, margin + 64, 46);
  ctx.textAlign = "right";
  ctx.font = "34px Monaco, monospace";
  printLabel(ctx, "PLATE № " + number, width - margin, 44);

  ctx.textAlign = "center";
  ctx.font = '32px "ChiKareGo2", monospace';
  ctx.fillText("Print Lab", width / 2, 46);
  for (let y = 31; y <= 56; y += 5) {
    ctx.fillRect(400, y, 280, 2);
    ctx.fillRect(width - 680, y, 280, 2);
  }
}

function caption(ctx: Pen, x: number, index: number, phase: number) {
  const y = top + 320 + 36;
  ctx.textAlign = "center";
  ctx.fillRect(x, y - 16, 48, 32);
  ctx.font = "28px Monaco, monospace";
  ctx.fillStyle = "white";
  printLabel(ctx, "0" + (index + 1), x + 24, y);
  ctx.fillStyle = "black";
  ctx.textAlign = "right";
  printLabel(ctx, (phase > 0 ? "+" : "") + phase + " s", x + 480, y);
  for (let i = 0; i <= 20; i++) {
    const h = i % 5 === 0 ? 14 : 6;
    ctx.fillRect(x + 72 + i * 16, y - h / 2, 2, h);
  }
  ctx.fillRect(x + 68 + index * 160, y - 12, 10, 24);
}

export async function downloadStrip(
  current: HTMLCanvasElement,
  plate: Plate,
  number: string,
  paint: (ctx: Pen, offset: number) => void,
) {
  const strip = paper(width, height);
  const frame = paper(480, 320);
  strip.fillStyle = "white";
  strip.fillRect(0, 0, width, height);
  strip.fillStyle = "black";

  // Capture before yielding so the middle print matches the frame on screen.
  phases.forEach((phase, index) => {
    const x = margin + index * (480 + gap);
    strip.fillRect(x - 2, top - 2, 484, 324);
    if (phase !== 0) paint(frame, phase);
    strip.drawImage(phase === 0 ? current : frame.canvas, x, top);
  });

  await document.fonts.ready;
  heading(strip, plate, number);
  phases.forEach((phase, index) =>
    caption(strip, margin + index * (480 + gap), index, phase),
  );
  const blob = await oneBitPng(strip.getImageData(0, 0, width, height));
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = plate.id + "-" + number + "-strip.png";
  link.href = url;
  try {
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
