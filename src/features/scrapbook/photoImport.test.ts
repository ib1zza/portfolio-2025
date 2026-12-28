import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { drawDitheredImageToSize } from "../../components/DitherStudio/ditherCanvas";
import { importPhotos } from "./photoImport";

vi.mock("../../components/DitherStudio/ditherCanvas", () => ({
  drawDitheredImageToSize: vi.fn(),
}));

const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4//8/AAX+Av5Y8msOAAAAAElFTkSuQmCC";
const pixel = new File([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], "private.png");
const jpeg = (w: number, h: number) => {
  const header = [0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h, w >> 8, w];
  return new File([new Uint8Array([...header, 1, 1, 1, 1, 0xff, 0xd9])], "private.jpg");
};
const dataUrl = "data:image/png;base64," + png;
const decode = vi.fn();
const convert = (files: File[], signal = new AbortController().signal) =>
  importPhotos(files, signal, vi.fn());

describe("guest photo disk", () => {
  beforeEach(() => {
    vi.stubGlobal("createImageBitmap", decode);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      {} as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(dataUrl);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("uses the oriented bitmap, releases it before the next decode and omits source names", async () => {
    const first = { width: 1200, height: 600, close: vi.fn() };
    const second = { width: 1, height: 1, close: vi.fn() };
    decode.mockResolvedValueOnce(first).mockImplementationOnce(async () => {
      expect(first.close).toHaveBeenCalledOnce();
      return second;
    });
    const progress = vi.fn();
    const photos = await importPhotos(
      [jpeg(600, 1200), pixel],
      new AbortController().signal,
      progress,
    );
    expect(photos).toEqual([
      { name: "Photo 01.png", dataUrl },
      { name: "Photo 02.png", dataUrl },
    ]);
    expect(progress.mock.calls).toEqual([[1], [2]]);
    expect(drawDitheredImageToSize).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      first,
      "bayer",
      128,
      0,
      false,
      512,
      256,
    );
    expect(second.close).toHaveBeenCalledOnce();
  });

  it("refuses oversized or unsupported input before decoding", async () => {
    await expect(convert(Array(13).fill(pixel))).rejects.toThrow("1 to 12");
    const large = new File(["x"], "large.png");
    Object.defineProperty(large, "size", { value: 20 * 1024 * 1024 });
    await expect(convert(Array(6).fill(large))).rejects.toThrow("100 MB");
    await expect(convert([jpeg(8000, 5000)])).rejects.toThrow("32 megapixels");
    await expect(
      convert([new File(["<svg/>"], "x.jpg", { type: "image/jpeg" })]),
    ).rejects.toThrow("photo 1");
    expect(decode).not.toHaveBeenCalled();
  });

  it("accepts lossless, lossy and extended WebP but refuses an animation", async () => {
    const [lossless, lossy, extended] = [
      "UklGRhoAAABXRUJQVlA4TA4AAAAvAAAAAAcQEf0PRET/Aw==",
      "UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v02aAA=",
      "UklGRkAAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAIAAAAAgFZQOCAYAAAAMAEAnQEqAQABAAFAJiWkAANwAP79NmgA",
    ].map((value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));
    const files = [lossless, lossy, extended].map((bytes) => new File([bytes], "x.webp"));
    decode.mockResolvedValue({ width: 1, height: 1, close: vi.fn() });
    await expect(convert(files)).resolves.toHaveLength(3);
    extended[20] |= 2;
    await expect(convert([new File([extended], "x.webp")])).rejects.toThrow("photo 1");
    expect(decode).toHaveBeenCalledTimes(3);
  });

  it("rejects the entire batch on a bad photo and discards a pending bitmap on cancel", async () => {
    const image = { width: 1, height: 1, close: vi.fn() };
    decode.mockResolvedValueOnce(image);
    await expect(convert([pixel, new File(["GIF89a"], "x.gif")])).rejects.toThrow("photo 2");
    const controller = new AbortController();
    decode.mockImplementationOnce(async () => {
      controller.abort();
      return image;
    });
    await expect(convert([pixel, pixel], controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(image.close).toHaveBeenCalledTimes(2);
    expect(decode).toHaveBeenCalledTimes(2);
    expect(drawDitheredImageToSize).toHaveBeenCalledOnce();
  });
});
