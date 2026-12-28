import { crc32, inflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { portablePNG } from "./pack";

class StreamableBlob extends Blob {
  stream() {
    return new ReadableStream<Uint8Array<ArrayBuffer>>({
      start: (controller) => {
        const reader = new FileReader();
        reader.onload = () => {
          controller.enqueue(new Uint8Array(reader.result as ArrayBuffer));
          controller.close();
        };
        reader.readAsArrayBuffer(this);
      },
    });
  }
}

function canvasWithPixels(width: number, height: number, data: Uint8ClampedArray) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const getImageData = vi.fn(() => ({ width, height, data }));
  vi.spyOn(canvas, "getContext").mockReturnValue({ getImageData } as unknown as CanvasRenderingContext2D);
  const fallback = vi.spyOn(canvas, "toDataURL").mockReturnValue("native PNG");
  return { canvas, fallback, getImageData };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("portablePNG", () => {
  it.each([8, 13])("round-trips every pixel of a %i-pixel-wide monochrome canvas", async (width) => {
    vi.stubGlobal("Blob", StreamableBlob);
    const height = 3;
    const samples = Array.from({ length: width * height }, (_, i) => (i % 3 === 1 ? 0 : 255));
    const rgba = new Uint8ClampedArray(samples.flatMap(value => [value, value, value, 255]));
    const { canvas } = canvasWithPixels(width, height, rgba);
    const url = await portablePNG(canvas);
    expect(url).toMatch(/^data:image\/png;base64,/);
    const png = Buffer.from(url.split(",")[1], "base64");
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);

    const chunks = new Map<string, Buffer>();
    for (let offset = 8; offset < png.length;) {
      const length = png.readUInt32BE(offset);
      const end = offset + 8 + length;
      const type = png.toString("ascii", offset + 4, offset + 8);
      expect(png.readUInt32BE(end)).toBe(crc32(png.subarray(offset + 4, end)));
      chunks.set(type, png.subarray(offset + 8, end));
      offset = end + 4;
    }
    expect([...chunks.keys()]).toEqual(["IHDR", "IDAT", "IEND"]);
    const header = chunks.get("IHDR")!;
    expect([header.readUInt32BE(0), header.readUInt32BE(4)]).toEqual([width, height]);
    expect([...header.subarray(8)]).toEqual([1, 0, 0, 0, 0]);
    const raw = inflateSync(chunks.get("IDAT")!);
    const stride = 1 + Math.ceil(width / 8);
    expect(raw.length).toBe(stride * height);
    for (let y = 0; y < height; y++) {
      expect(raw[y * stride]).toBe(0);
      for (let x = 0; x < width; x++) {
        const byte = raw[y * stride + 1 + Math.floor(x / 8)];
        expect((byte & (128 >> (x % 8))) ? 255 : 0).toBe(samples[y * width + x]);
      }
    }
  });

  it.each([[0, 255, 0, 255], [127, 127, 127, 255], [255, 255, 255, 254]])(
    "keeps RGBA (%i,%i,%i,%i) in the native PNG", async (...rgba) => {
      vi.stubGlobal("Blob", StreamableBlob);
      const { canvas, fallback } = canvasWithPixels(1, 1, new Uint8ClampedArray(rgba));
      expect(await portablePNG(canvas)).toBe("native PNG");
      expect(fallback).toHaveBeenCalledWith("image/png");
    },
  );

  it("copies a decoded image at its intrinsic size when compression is unavailable", async () => {
    vi.stubGlobal("CompressionStream", undefined);
    const image = new Image(1, 1);
    Object.defineProperties(image, { naturalWidth: { value: 13 }, naturalHeight: { value: 3 } });
    const { canvas, fallback } = canvasWithPixels(1, 1, new Uint8ClampedArray());
    const drawImage = vi.fn();
    vi.mocked(canvas.getContext).mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    vi.spyOn(document, "createElement").mockReturnValue(canvas);
    expect(await portablePNG(image)).toBe("native PNG");
    expect([canvas.width, canvas.height]).toEqual([13, 3]);
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 13, 3);
    expect(fallback).toHaveBeenCalledWith("image/png");
  });
});
