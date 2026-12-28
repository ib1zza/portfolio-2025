import { bit, columns, minimumAdvance, rows, type Glyph } from "./matrix";
import type { Typeface } from "./project";

export const tram = "\uE000";
export const labelOf = (char: string) => char === " " ? "Space" : char === tram ? "Tram" : char;
const roman = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const russian = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
const figures = "0123456789№₽€#$%&@!?*/+-=.,:;()[]<>_ ";
const featured = [roman, roman.toLowerCase(), russian, russian.toLowerCase(), figures];

export function groups(face: Typeface) {
  const letters = featured.join("");
  const other = Object.keys(face.glyphs).filter(key => !letters.includes(key)).join("");
  return [...featured, other];
}

export type Point = { x:number; y:number };
export const same = (a: Glyph, b: Glyph) => a.advance === b.advance && a.rows.every((n,i) => n === b.rows[i]);

export function stroke(glyph: Glyph, from: Point, to: Point, draw: boolean): Glyph {
  const lines = [...glyph.rows];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let n = 0; n <= steps; n++) {
    const x = Math.round(from.x + dx * n / steps);
    const y = Math.round(from.y + dy * n / steps);
    if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
    lines[y] = draw ? lines[y] | bit(x) : lines[y] & ~bit(x);
  }
  return {rows:lines, advance:Math.max(glyph.advance, minimumAdvance(lines))};
}

export interface Selection {
  face: Typeface;
  letter: string;
}

export interface CaseHistory extends Selection {
  past: Selection[];
  future: Selection[];
}

const remember = ({face,letter}: Selection, older:Selection[]) => [{face,letter}, ...older.slice(0,63)];

export function newCase(face: Typeface, letter = "N"): CaseHistory {
  return {face, letter, past:[], future:[]};
}

export type Command =
  | {type:"select"; letter:string}
  | {type:"draw"; glyph:Glyph}
  | {type:"open"; face:Typeface}
  | {type:"undo" | "redo"};

export function edit(state: CaseHistory, command: Command): CaseHistory {
  const {face, letter, past, future} = state;
  switch (command.type) {
    case "select":
      return face.glyphs[command.letter] ? {...state, letter:command.letter} : state;
    case "draw": {
      if (same(face.glyphs[letter], command.glyph)) return state;
      const glyphs = {...face.glyphs, [letter]:command.glyph};
      return {...newCase({...face, glyphs}, letter), past:remember(state,past)};
    }
    case "open":
      return {...newCase(command.face, letter), past:remember(state,past)};
    case "undo":
      return past.length ? {...past[0], past:past.slice(1), future:remember(state,future)} : state;
    case "redo":
      return future.length ? {...future[0], future:future.slice(1), past:remember(state,past)} : state;
  }
}
