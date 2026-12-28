import { baseline, bit, columns, minimumAdvance, rows, type Glyph, type Glyphs } from "./matrix";

const cell = 100;
const ascent = baseline * cell;
const descent = (baseline - rows) * cell;
const missing: Glyph = {
  advance: 6,
  rows: [0, 0, 0, 0x1f0, 0x110, 0x110, 0x110, 0x110, 0x110, 0x1f0, 0, 0],
};

const words = (...values: number[]) => values.flatMap(n => [(n >>> 8) & 255, n & 255]);
const long = (n: number) => words(n >>> 16, n);
const zeros = (count: number): number[] => Array(count).fill(0);

function outline(glyph: Glyph) {
  // Each corner has four possible outgoing edges, clockwise from east.
  const stride = columns + 1;
  const steps = [1, stride, -1, -stride];
  const edges = new Set<number>();
  const filled = (x: number, y: number) => x >= 0 && x < columns && (glyph.rows[y] & bit(x));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (!filled(x, y)) continue;
      const top = y * stride + x;
      const bottom = top + stride;
      if (!filled(x, y - 1)) edges.add(top * 4);
      if (!filled(x + 1, y)) edges.add((top + 1) * 4 + 1);
      if (!filled(x, y + 1)) edges.add((bottom + 1) * 4 + 2);
      if (!filled(x - 1, y)) edges.add(bottom * 4 + 3);
    }
  }

  const xs: number[] = [];
  const ys: number[] = [];
  const ends: number[] = [];
  for (const start of edges) {
    let edge = start;
    do {
      if (edge !== start) edges.delete(edge);
      const direction = edge % 4;
      const corner = Math.floor(edge / 4) + steps[direction];
      // Keep ink on the right, turning right first at a diagonal touch.
      const right = (direction + 1) % 4;
      const straight = corner * 4 + direction;
      if (edges.has(straight)) {
        edge = straight;
      } else {
        xs.push((corner % stride) * cell);
        ys.push(ascent - Math.floor(corner / stride) * cell);
        edge = corner * 4 + (edges.has(corner * 4 + right) ? right : (direction + 3) % 4);
      }
    } while (edge !== start);
    edges.delete(start);
    ends.push(xs.length - 1);
  }

  const advance = Math.max(glyph.advance, minimumAdvance(glyph.rows)) * cell;
  const left = xs.length ? Math.min(...xs) : 0;
  const right = xs.length ? Math.max(...xs) : 0;
  const bottom = ys.length ? Math.min(...ys) : 0;
  const top = ys.length ? Math.max(...ys) : 0;
  const deltas = (axis: number[]) => axis.map((n, i) => n - (axis[i - 1] ?? 0));
  // All corners are on-curve, with signed 16-bit deltas across contour boundaries.
  const bytes = ends.length ? [
    ...words(ends.length, left, bottom, right, top, ...ends, 0),
    ...xs.map(() => 1),
    ...words(...deltas(xs), ...deltas(ys)),
  ] : [];
  return { bytes, advance, left, right, bottom, top, points: xs.length, contours: ends.length };
}

function searchFields(count: number, size: number) {
  const power = Math.floor(Math.log2(count));
  const range = size * 2 ** power;
  return [range, power, count * size - range];
}

function characterMap(codes: number[]) {
  // Unicode and Windows share one BMP format 4 subtable. Glyph zero is .notdef.
  const segments = [...codes, 0xffff];
  const count = segments.length;
  return words(
    0, 2, 0, 3, 0, 20, 3, 1, 0, 20,
    4, 16 + 8 * count, 0, 2 * count, ...searchFields(count, 2),
    ...segments, 0, ...segments,
    ...codes.map((code, index) => index + 1 - code), 1, ...zeros(count),
  );
}

function names(family: string) {
  const label = family.trim() || "Type Case";
  const ascii = label.replace(/[^A-Za-z0-9]/g, "") || "TypeCase";
  const id = label.split("").reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const postScript = `${ascii.slice(0, 40)}-${id.toString(36)}-Regular`;
  const values = [label, "Regular", `1.000;${postScript}`, label, "Version 1.000", postScript];
  const strings: number[] = [];
  const records = values.flatMap((value, i) => {
    const record = words(3, 1, 0x409, i + 1, value.length * 2, strings.length);
    for (let j = 0; j < value.length; j++) strings.push(...words(value.charCodeAt(j)));
    return record;
  });
  return [...words(0, values.length, 6 + records.length), ...records, ...strings];
}

function coverage(codes: number[]) {
  // OS/2 Unicode range bits for the blocks available in the type case.
  const blocks = [
    [0, 0x20, 0x7e], [1, 0x80, 0xff], [9, 0x400, 0x4ff], [31, 0x2000, 0x206f],
    [33, 0x20a0, 0x20cf], [35, 0x2100, 0x214f], [37, 0x2190, 0x21ff],
    [46, 0x2600, 0x26ff], [60, 0xe000, 0xf8ff],
  ];
  const ranges = zeros(4);
  for (const [index, first, last] of blocks) {
    if (codes.some(code => first <= code && code <= last)) ranges[index >>> 5] |= 1 << (index % 32);
  }
  const codePages = (ranges[0] & 1) | ((ranges[0] & (1 << 9)) ? 4 : 0);
  return { ranges: ranges.flatMap(long), codePages };
}

function checksum(bytes: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    sum += bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3];
  }
  return sum >>> 0;
}

function pack(tables: Record<string, number[]>) {
  const tags = Object.keys(tables).sort();
  const padded = (length: number) => (length + 3) & ~3;
  let offset = 12 + tags.length * 16;
  const font = new Uint8Array(offset + tags.reduce((n, tag) => n + padded(tables[tag].length), 0));
  font.set(words(1, 0, tags.length, ...searchFields(tags.length, 16)));
  let adjustment = 0;
  tags.forEach((tag, index) => {
    const bytes = tables[tag];
    if (tag === "head") adjustment = offset + 8;
    font.set([
      ...Array.from(tag, c => c.charCodeAt(0)),
      ...long(checksum(bytes)), ...long(offset), ...long(bytes.length),
    ], 12 + index * 16);
    font.set(bytes, offset);
    offset += padded(bytes.length);
  });
  font.set(long(0xb1b0afba - checksum(font)), adjustment);
  return font;
}

export function buildFont(glyphs: Glyphs, family: string, source?: Uint8Array): Uint8Array<ArrayBuffer> {
  const chars = Object.keys(glyphs).sort();
  const codes = chars.map(c => c.charCodeAt(0));
  const { ranges, codePages } = coverage(codes);
  const shapes = [missing, ...chars.map(c => glyphs[c])].map(outline);
  const height = (char: string) => glyphs[char] ? shapes[chars.indexOf(char) + 1].top : 0;
  const ink = shapes.filter(g => g.points);
  const bounds = [
    Math.min(...ink.map(g => g.left)), Math.min(...ink.map(g => g.bottom)),
    Math.max(...ink.map(g => g.right)), Math.max(...ink.map(g => g.top)),
  ];
  const advances = shapes.map(g => g.advance);
  const average = Math.round(advances.reduce((a, b) => a + b) / advances.length);
  const glyf: number[] = [];
  const loca = long(0);
  for (const shape of shapes) {
    glyf.push(...shape.bytes);
    loca.push(...long(glyf.length));
  }
  const timestamp = long(Math.floor(Date.now() / 1000) + 2082844800);
  return pack({
    ...(source && { DEPT: Array.from(source) }),
    cmap: characterMap(codes),
    glyf,
    loca,
    head: [
      ...words(1, 0, 1, 0, 0, 0), ...long(0x5f0f3cf5), ...words(3, rows * cell),
      ...zeros(4), ...timestamp, ...zeros(4), ...timestamp,
      ...words(...bounds, 0, rows, 2, 1, 0),
    ],
    hhea: words(
      1, 0, ascent, descent, 0, Math.max(...advances),
      bounds[0], Math.min(...ink.map(g => g.advance - g.right)), bounds[2],
      1, 0, 0, 0, 0, 0, 0, 0, shapes.length,
    ),
    hmtx: shapes.flatMap(g => words(g.advance, g.left)),
    maxp: words(
      1, 0, shapes.length, Math.max(...ink.map(g => g.points)), Math.max(...ink.map(g => g.contours)),
      0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0,
    ),
    name: names(family),
    "OS/2": [
      ...words(4, average, 400, 5, 0, 780, 720, 0, 90, 780, 720, 0, 420, cell, 300, 0),
      ...zeros(10), ...ranges,
      ...words(0x2020, 0x2020, 0xc0, codes[0] ?? 0, codes.at(-1) ?? 0),
      ...words(ascent, descent, 0, ascent, -descent), ...long(codePages), ...long(0),
      ...words(height("x"), height("H"), 0, 32, 1),
    ],
    post: [...words(3, 0, 0, 0, -cell, cell), ...zeros(20)],
  });
}
