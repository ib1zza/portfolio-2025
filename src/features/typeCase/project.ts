import { depot } from "./depot";
import { columns, minimumAdvance, rows, type Glyph, type Glyphs } from "./matrix";

export interface Typeface {
  family: string;
  glyphs: Glyphs;
}

export const standard: Typeface = { family: "Depot No. 9", glyphs: depot };
export const draftKey = "portfolio-2025-type-case-v1";
const signature = 0x44455054; // DEPT
const capacity = 32768;

export function fontName(text: string) {
  return Array.from(text.replace(/[\p{Cc}\p{Cf}\p{Cs}<>:"/\\|?*]+/gu, "").trim())
    .slice(0, 36).join("").replace(/[ .]+$/u, "") || "My Depot";
}

// The font travels with its own editable source. Text on the sign stays on this device.
export function encodeFace(face: Typeface) {
  const values = Object.entries(face.glyphs).map(([key, glyph]) =>
    [key.charCodeAt(0), glyph.advance, ...glyph.rows]);
  return JSON.stringify([1, fontName(face.family), values]);
}

export function readFace(text: string): Typeface {
  if (!text || text.length > capacity) throw new RangeError();
  const data: unknown = JSON.parse(text);
  if (!Array.isArray(data) || data.length !== 3 || data[0] !== 1 ||
      typeof data[1] !== "string" || !Array.isArray(data[2]) ||
      data[2].length !== Object.keys(depot).length) throw new RangeError();
  const glyphs: Record<string, Glyph> = {};
  for (const cell of data[2]) {
    if (!Array.isArray(cell) || cell.length !== 2 + rows ||
        !cell.every(Number.isInteger)) throw new RangeError();
    const [code, advance, ...lines] = cell as number[];
    const key = String.fromCharCode(code);
    if (code !== key.charCodeAt(0) || !depot[key] || glyphs[key] ||
        lines.some(row => row < 0 || row >= 2 ** columns) ||
        advance < minimumAdvance(lines) || advance > columns + 2 ||
        (key === " " && lines.some(Boolean))) throw new RangeError();
    glyphs[key] = {rows: lines, advance};
  }
  return {family: fontName(data[1]), glyphs};
}

export function sourceTable(bytes: ArrayBuffer) {
  if (bytes.byteLength > 1024 * 1024 || bytes.byteLength < 28) throw new RangeError();
  const view = new DataView(bytes);
  const count = view.getUint16(4);
  const end = 12 + count * 16;
  if (view.getUint32(0) !== 0x00010000 || count > 96 || end > bytes.byteLength) throw new RangeError();
  for (let index = 12; index < end; index += 16) {
    if (view.getUint32(index) !== signature) continue;
    const start = view.getUint32(index + 8);
    const length = view.getUint32(index + 12);
    if (start < end || length > capacity || start + length > bytes.byteLength) throw new RangeError();
    return readFace(new TextDecoder("utf-8", {fatal:true}).decode(new Uint8Array(bytes, start, length)));
  }
  throw new Error("Missing Type Case source");
}

export function readDraft() {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(draftKey);
    return {face:stored ? readFace(stored) : standard, stored, warning:""};
  } catch {
    return {face:standard, stored:undefined, warning:"Cannot read a local draft. Save a TTF to keep changes."};
  }
}

export function writeDraft(stored: string | undefined | null, face: Typeface) {
  if (stored === undefined) return {stored, warning:"Local draft unavailable. Save a TTF."};
  try {
    if (localStorage.getItem(draftKey) !== stored) {
      return {stored, warning:"Another window changed the draft. Save this copy as a TTF."};
    }
    const value = encodeFace(face);
    localStorage.setItem(draftKey, value);
    return {stored:value, warning:""};
  } catch {
    return {stored, warning:"No room for this draft. Save a TTF."};
  }
}
