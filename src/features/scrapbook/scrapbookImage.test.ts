import { describe, expect, it, vi } from "vitest";

import {
  MAX_CLIP_EDGE,
  SCRAPBOOK_IMAGE_SIZE,
  applyOneBit,
  fitSize,
  rasterizeToClip,
} from "./scrapbookImage";

describe("scrapbookImage", () => {
  it("defaults to SCRAPBOOK_IMAGE_SIZE and MAX_CLIP_EDGE = 512", () => {
    expect(SCRAPBOOK_IMAGE_SIZE).toBe(512);
    expect(MAX_CLIP_EDGE).toBe(512);
    expect(fitSize(1024, 1024)).toEqual({ width: 512, height: 512 });
  });

  it("fits a landscape image inside the max edge", () => {
    expect(fitSize(1024, 512, 256)).toEqual({ width: 256, height: 128 });
    expect(fitSize(1024, 512)).toEqual({ width: 512, height: 256 });
  });

  it("does not upscale small images in fitSize", () => {
    expect(fitSize(64, 32, 256)).toEqual({ width: 64, height: 32 });
    expect(fitSize(256, 256)).toEqual({ width: 256, height: 256 });
    expect(fitSize(512, 512)).toEqual({ width: 512, height: 512 });
  });

  it("thresholds luminance to black or white", () => {
    const data = new Uint8ClampedArray([
      10, 10, 10, 128, 240, 240, 240, 80,
    ]);
    applyOneBit(data);
    expect([...data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
  });

  it("preserves 512x512 canvas toDataURL directly", async () => {
    const canvas = {
      width: 512,
      height: 512,
      toDataURL: vi.fn(() => "data:image/png;base64,exact-512"),
    } as unknown as HTMLCanvasElement;

    const result = await rasterizeToClip(canvas);
    expect(result).toBe("data:image/png;base64,exact-512");
    expect(canvas.toDataURL).toHaveBeenCalledWith("image/png");
  });

  it("rasterizes non-512 canvas onto a 512x512 canvas", async () => {
    const mockContext = {
      imageSmoothingEnabled: true,
      fillStyle: "",
      fillRect: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(512 * 512 * 4) })),
      putImageData: vi.fn(),
    };
    const mockTargetCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => mockContext),
      toDataURL: vi.fn(() => "data:image/png;base64,rasterized-512"),
    };
    vi.spyOn(document, "createElement").mockReturnValueOnce(
      mockTargetCanvas as unknown as HTMLElement,
    );

    const canvas256 = {
      width: 256,
      height: 256,
      toDataURL: vi.fn(),
    } as unknown as HTMLCanvasElement;

    const result = await rasterizeToClip(canvas256);
    expect(result).toBe("data:image/png;base64,rasterized-512");
    expect(mockTargetCanvas.width).toBe(512);
    expect(mockTargetCanvas.height).toBe(512);
    expect(mockContext.drawImage).toHaveBeenCalledWith(
      canvas256,
      0,
      0,
      512,
      512,
    );
  });
});

