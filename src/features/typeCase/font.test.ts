import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { depot } from "./depot";
import { buildFont } from "./font";
import { baseline, bit, rows } from "./matrix";

const { parse } = createRequire(import.meta.url)("opentype.js");

type Point = { x: number; y: number };

function signedArea(contour: Point[]) {
  return contour.reduce((sum, p, i) => {
    const q = contour[(i + 1) % contour.length];
    return sum + (p.x * q.y - q.x * p.y) / 2;
  }, 0);
}

describe("TrueType export", () => {
  it("preserves Unicode names, character mappings and advances", () => {
    const family = "Первый трамвай Ёж";
    const bytes = buildFont(depot, family);
    const font = parse(bytes.buffer);
    const cell = font.unitsPerEm / rows;
    expect(font.names.windows.fontFamily.en).toBe(family);
    expect(font.names.windows.postScriptName.en).toMatch(/^[a-zA-Z0-9-]{1,63}$/);
    expect(font.ascender).toBe(baseline * cell);
    expect(font.descender).toBe((baseline - rows) * cell);
    for (const [char, glyph] of Object.entries(depot)) {
      const parsed = font.charToGlyph(char);
      expect(parsed.index, char).toBeGreaterThan(0);
      expect(parsed.advanceWidth, char).toBe(glyph.advance * cell);
    }
    expect(font.charToGlyph(" ").getContours()).toEqual([]);
    expect(font.charToGlyph("\uE000").yMin).toBe(font.descender);

    const view = new DataView(bytes.buffer);
    let checksum = 0;
    for (let i = 0; i < bytes.length; i += 4) checksum += view.getUint32(i);
    expect(checksum >>> 0).toBe(0xb1b0afba);
  });

  it("merges shared edges, preserves a counter and keeps a diagonal pixel separate", () => {
    const bar = bit(0) | bit(1) | bit(2);
    const glyph = { rows: [bar, bit(0) | bit(2), bar, bit(3)], advance: 5 };
    const font = parse(buildFont({ O: glyph }, "Test").buffer);
    const unitArea = (font.unitsPerEm / rows) ** 2;
    const contours: Point[][] = font.charToGlyph("O").getContours();
    expect(contours.map(c => c.length)).toEqual([4, 4, 4]);
    expect(contours.map(c => signedArea(c) / unitArea).sort((a, b) => a - b)).toEqual([-9, -1, 1]);
  });

  it("embeds the exact editable source without including alignment padding", () => {
    const source = Uint8Array.of(0, 0x80, 255, 17, 0);
    const bytes = buildFont(depot, "Depot", source);
    const view = new DataView(bytes.buffer);
    const count = view.getUint16(4);
    const records = Array.from({ length: count }, (_, i) => 12 + i * 16);
    const record = records.find(i => String.fromCharCode(...bytes.slice(i, i + 4)) === "DEPT");
    expect(record).toBeDefined();
    const offset = view.getUint32(record! + 8);
    const length = view.getUint32(record! + 12);
    expect(bytes.slice(offset, offset + length)).toEqual(source);
    expect(parse(bytes.buffer).charToGlyph("Ё").index).toBeGreaterThan(0);
  });
});
