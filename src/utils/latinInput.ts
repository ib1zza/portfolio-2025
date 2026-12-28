export const LATIN_HINT = "Use A-Z, numbers and punctuation.";

export const toLatinOnly = (value: string) =>
  value.replace(/[^\x20-\x7e\n\r\t]/g, "");

export const isLatinLine = (value: string) => !/[^\x20-\x7e]/.test(value);

export function latinText(value: string, multiline: boolean) {
  return multiline
    ? value.replace(/\r\n?/g, "\n").replace(/[^\x20-\x7e\n]/g, "")
    : value.replace(/[^\x20-\x7e]/g, "");
}

// Only inspect the edit. Existing names may contain characters the Mac cannot render.
export function latinEdit(previous: string, next: string, multiline: boolean, rejectMixed: boolean) {
  let start = 0;
  while (start < previous.length && previous[start] === next[start]) start++;
  let end = previous.length;
  let nextEnd = next.length;
  while (end > start && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  const inserted = next.slice(start, nextEnd);
  const clean = latinText(inserted, multiline);
  if (clean === inserted) return null;
  if (!clean.trim() || rejectMixed) return { value: previous, start, end };
  const caret = start + clean.length;
  return {
    value: previous.slice(0, start) + clean + previous.slice(end),
    start: caret,
    end: caret,
  };
}
