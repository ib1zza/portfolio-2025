import { describe, expect, it } from 'vitest';
import { depot } from './depot';
import { columns, minimumAdvance, rows } from './matrix';

describe('Depot', () => {
  it('covers printable ASCII, Russian and the tram signage', () => {
    const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32));
    const russian = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
    const signs = '«»—–…№₽€•→←↑↓’“”★♥\uE000';
    const required = [...ascii, ...russian, ...russian.toLowerCase(), ...signs];

    expect(required.filter(letter => !depot[letter])).toEqual([]);
  });

  it('fits the grid with at least one clear column between glyphs', () => {
    for (const [letter, glyph] of Object.entries(depot)) {
      expect(glyph.rows, letter).toHaveLength(rows);
      expect(glyph.rows.some(Boolean), letter).toBe(letter !== ' ');
      expect(glyph.rows.every(row => Number.isInteger(row) && row >= 0 && row < 2 ** columns), letter).toBe(true);
      expect(glyph.advance, letter).toBeGreaterThanOrEqual(minimumAdvance(glyph.rows));
      expect(glyph.advance, letter).toBeLessThanOrEqual(columns + 2);
    }
  });

  it('keeps timetable digits aligned while spacing letters proportionally', () => {
    const widths = [...'0123456789'].map(digit => depot[digit]?.advance);
    expect(new Set(widths).size).toBe(1);
    expect(depot.i?.advance).toBeLessThan(depot.W!.advance);
  });
});
