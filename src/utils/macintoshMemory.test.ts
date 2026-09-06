import { describe, expect, it, vi, afterEach } from "vitest";

import { formatMemoryKb, getMacintoshMemory } from "./macintoshMemory";

describe("getMacintoshMemory", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to window count when performance.memory is missing", () => {
    vi.stubGlobal("performance", {});
    expect(getMacintoshMemory(2)).toEqual({ usedKb: 1792, unusedKb: 6400 });
  });

  it("uses performance.memory when available", () => {
    vi.stubGlobal("performance", {
      memory: { usedJSHeapSize: 2 * 1024 * 1024 },
    });
    expect(getMacintoshMemory(0).usedKb).toBe(2048);
  });
});

describe("formatMemoryKb", () => {
  it("keeps small values in K", () => {
    expect(formatMemoryKb(384)).toBe("384 K");
  });

  it("formats megabytes", () => {
    expect(formatMemoryKb(2048)).toBe("2.0 MB");
  });
});
