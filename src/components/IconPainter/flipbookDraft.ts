import { PIXEL_COUNT, STORAGE_KEY } from "./constants";
import { MAX_SCRAPBOOK_CLIPS as MAX_FRAMES } from "../../features/scrapbook/scrapbookImage";

export function draftKey(savedIconId?: string) {
  return `${STORAGE_KEY}-flipbook-v1${savedIconId ? ":" + savedIconId : ""}`;
}

export function readDraft(key: string): boolean[][] | null {
  try {
    const value = window.localStorage.getItem(key);
    if (!value) return null;
    const rows = value.split(",");
    if (rows.length > MAX_FRAMES || rows.some((row) => row.length !== PIXEL_COUNT || /[^01]/.test(row))) {
      return null;
    }
    return rows.map((row) => Array.from(row, (bit) => bit === "1"));
  } catch {
    return null;
  }
}

export function storeDraft(key: string, frames: boolean[][] | null): boolean {
  try {
    if (frames) {
      const encoded = frames.map((frame) => frame.map(Number).join("")).join(",");
      window.localStorage.setItem(key, encoded);
    } else {
      window.localStorage.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}
