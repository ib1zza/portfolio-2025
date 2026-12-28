export const columns = 9;
export const rows = 12;
export const baseline = 10;

// A row is a nine-bit mask. The leftmost dot is bit 8. The baseline is the
// lower edge of row 9, with two more rows available for descenders.
export type Glyph = {
  readonly rows: readonly number[];
  readonly advance: number;
};

export type Glyphs = Readonly<Record<string, Glyph>>;

export const bit = (x: number) => 1 << (columns - 1 - x);

export function minimumAdvance(lines: readonly number[]) {
  const ink = lines.reduce((used, line) => used | line, 0);
  for (let x = columns - 1; x >= 0; x -= 1) {
    if (ink & bit(x)) return x + 2;
  }
  return 2;
}
