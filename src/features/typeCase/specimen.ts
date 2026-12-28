import { bit, columns, rows, type Glyph, type Glyphs } from "./matrix";
import { groups, tram } from "./editor";
import type { Typeface } from "./project";

type Pen = CanvasRenderingContext2D;

export function dots(ctx: Pen, glyph: Glyph, x: number, y: number, scale = 1) {
  glyph.rows.forEach((mask, row) => {
    for (let col = 0; col < columns; col++) {
      if (mask & bit(col)) ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  });
}

function letters(glyphs: Glyphs, text:string) {
  return Array.from(text.normalize(), char => glyphs[char] ?? glyphs["?"]);
}

function extent(line: readonly Glyph[]) {
  return Math.max(1, line.reduce((n, glyph) => n + glyph.advance, 0) - 1);
}

function line(ctx: Pen, glyphs: Glyphs, text: string, x: number, y: number, width: number, size = 1, center = false) {
  const shape = letters(glyphs, text);
  const measure = extent(shape);
  const unit = Math.max(1, Math.min(size, Math.floor(width / measure)));
  let left = center ? x + Math.floor((width - measure * unit) / 2) : x;
  const top = y + Math.floor((size - unit) * rows / 2);
  for (const glyph of shape) {
    if (left + (glyph.advance - 1) * unit > x + width) break;
    dots(ctx, glyph, left, top, unit);
    left += glyph.advance * unit;
  }
}

function destination(ctx: Pen, glyphs: Glyphs, sample: string, width: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, 54);
  ctx.fillStyle = "#fff";
  ctx.fillRect(3, 3, 46, 48);
  ctx.fillStyle = "#000";
  line(ctx, glyphs, "9", 3, 3, 46, 4, true);
  ctx.fillStyle = "#fff";
  dots(ctx, glyphs[tram], width - 37, 9, 3);
  line(ctx, glyphs, sample, 56, 3, width - 107, 4, true);
}

export function paintSign(canvas: HTMLCanvasElement, glyphs: Glyphs, sample: string) {
  const ctx = canvas.getContext("2d", {alpha:false})!;
  const width = Math.max(300, extent(letters(glyphs,sample)) + 117);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== 54) canvas.height = 54;
  destination(ctx, glyphs, sample, width);
}

// Keep both the large download and the Scrapbook rendition on whole-pixel boundaries.
export function makeSpecimen(face: Typeface, sample: string, scale: number) {
  const canvas = document.createElement("canvas");
  const width = 400;
  canvas.width = width * scale;
  canvas.height = 500 * scale;
  const ctx = canvas.getContext("2d", {alpha:false})!;
  ctx.scale(scale, scale);
  const {glyphs} = face;
  ctx.fillStyle = "white";
  ctx.fillRect(0,0,width,500);
  ctx.fillStyle = "black";
  if (extent(letters(glyphs,face.family)) > 314) {
    const name = Array.from(face.family);
    const split = Math.ceil(name.length / 2);
    line(ctx,glyphs,name.slice(0,split).join(""),16,16,314);
    line(ctx,glyphs,name.slice(split).join(""),16,32,314);
  } else {
    line(ctx,glyphs,face.family,16,14,314,3);
  }
  dots(ctx,glyphs["★"],354,14,3);
  ctx.save();
  ctx.translate(16, 62);
  destination(ctx,glyphs,sample,368);
  ctx.restore();
  const sets = groups(face);
  for (let i=0; i<sets.length; i++) {
    const y = 132 + i*48;
    ctx.fillRect(16,y,368,1);
    line(ctx,glyphs,"0" + (i+1),16,y+15,33);
    const chars = sets[i].trimEnd();
    const half = Math.ceil(chars.length/2);
    line(ctx,glyphs,chars.slice(0,half),58,y,324,2);
    line(ctx,glyphs,chars.slice(half),58,y+21,324,2);
  }
  ctx.fillRect(16,420,368,1);
  line(ctx,glyphs,"0 1 2 3 4 5 6 7 8 9",16,425,368,3,true);
  for (let x=16; x<384; x+=6) ctx.fillRect(x,465,3,1);
  line(ctx,glyphs,"TYPE CASE",16,475,120);
  line(ctx,glyphs,String(Object.keys(glyphs).length)+" GLYPHS",140,475,120,1,true);
  line(ctx,glyphs,"9 x 12",324,475,60,1,true);
  return canvas;
}
