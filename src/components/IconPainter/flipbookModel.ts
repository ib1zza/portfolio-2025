import { MAX_SCRAPBOOK_CLIPS } from "../../features/scrapbook/scrapbookImage";
import { MAX_HISTORY_LENGTH } from "./constants";
import { arePixelsEqual, createBlankPixels } from "./helpers";

export const MAX_FRAMES = MAX_SCRAPBOOK_CLIPS;

interface Strip {
  frames: boolean[][];
  index: number;
}

export interface Book extends Strip {
  past: Strip[];
  future: Strip[];
}

export type Edit =
  | { type: "draw"; pixels: boolean[] }
  | { type: "replace"; frames: boolean[][] }
  | { type: "select"; index: number }
  | { type: "blank" | "duplicate" | "delete" | "undo" | "redo" };

export function createBook(frames: boolean[][]): Book {
  return { frames, index: 0, past: [], future: [] };
}

export function editBook(book: Book, edit: Edit): Book {
  const { frames, index, past, future } = book;
  const current = { frames, index };
  if (edit.type === "select") {
    return frames[edit.index] ? { ...book, index: edit.index } : book;
  }
  if (edit.type === "undo") {
    const previous = past.at(-1);
    return previous
      ? { ...previous, past: past.slice(0, -1), future: [...future, current] }
      : book;
  }
  if (edit.type === "redo") {
    const next = future.at(-1);
    return next
      ? { ...next, past: [...past, current], future: future.slice(0, -1) }
      : book;
  }

  let next = frames.slice();
  let selected = index;
  switch (edit.type) {
    case "replace":
      if (!edit.frames.length || edit.frames.length > MAX_FRAMES) return book;
      next = edit.frames;
      selected = 0;
      break;
    case "draw":
      if (arePixelsEqual(frames[index], edit.pixels)) return book;
      next[index] = edit.pixels;
      break;
    case "delete":
      if (frames.length === 1) return book;
      next.splice(index, 1);
      selected = Math.min(index, next.length - 1);
      break;
    case "blank":
    case "duplicate":
      if (frames.length >= MAX_FRAMES) return book;
      selected++;
      next.splice(selected, 0, edit.type === "blank" ? createBlankPixels() : frames[index].slice());
      break;
  }
  return {
    frames: next,
    index: selected,
    past: [...past.slice(1 - MAX_HISTORY_LENGTH), current],
    future: [],
  };
}
