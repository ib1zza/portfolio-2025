import { describe, expect, it } from "vitest";
import { isLatinLine, latinEdit, latinText, toLatinOnly } from "./latinInput";

describe("Mac text repertoire", () => {
  const printable = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join("");

  it("allows all 95 printable ASCII characters without stripping spaces", () => {
    expect(isLatinLine(printable)).toBe(true);
    expect(latinText(printable, false)).toBe(printable);
    expect(isLatinLine("ABЖ")).toBe(false);
    expect(isLatinLine("A\nB")).toBe(false);
    expect(isLatinLine("A\tB")).toBe(false);
  });

  it("keeps badge whitespace for legacy callers and only LF in editable paragraphs", () => {
    const text = "АB\r\nC\rD\tE🙂É中\u200b";
    expect(toLatinOnly(text)).toBe("B\r\nC\rD\tE");
    expect(latinText(text, true)).toBe("B\nC\nDE");
    expect(latinText(text, false)).toBe("BCDE");
  });

  it("preserves imported characters outside the edit", () => {
    expect(latinEdit("Диск", "Диск 2", false, false)).toBeNull();
    expect(latinEdit("Диск.A", "Диск-я2.A", false, false)).toEqual({
      value: "Диск-2.A", start: 6, end: 6,
    });
    expect(latinEdit("abc", "aяc", false, false)).toEqual({ value: "abc", start: 1, end: 2 });
    expect(latinEdit("abc", "aДва словаc", false, false)).toEqual({ value: "abc", start: 1, end: 2 });
  });
});
