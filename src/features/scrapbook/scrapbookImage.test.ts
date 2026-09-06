import { describe, expect, it } from "vitest";

import { applyOneBit, fitSize } from "./scrapbookImage";

describe("scrapbookImage", () => {
  it("fits a landscape image inside the max edge", () => {
    expect(fitSize(1024, 512, 256)).toEqual({ width: 256, height: 128 });
  });

  it("does not upscale small images", () => {
    expect(fitSize(64, 32, 256)).toEqual({ width: 64, height: 32 });
  });

  it("thresholds luminance to black or white", () => {
    const data = new Uint8ClampedArray([
      10, 10, 10, 128, 240, 240, 240, 80,
    ]);
    applyOneBit(data);
    expect([...data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
  });
});
