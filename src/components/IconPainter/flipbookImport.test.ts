import sharp from "sharp";
import { afterEach, expect, test, vi } from "vitest";
import { bloomFrames } from "./bloom";
import { readFlipbookStrip } from "./flipbookImport";
import { MAX_FRAMES } from "./flipbookModel";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function png(width: number, height: number, pixels: Buffer) {
  const bytes = await sharp(pixels, { raw: { width, height, channels: 4 } }).png().toBuffer();
  return new File([new Uint8Array(bytes)], "strip.png", { type: "image/png" });
}

function installDecoder() {
  const close = vi.fn();
  const decode = vi.fn(async (file: File) => {
    const { data, info } = await sharp(Buffer.from(await file.arrayBuffer())).raw()
      .ensureAlpha().toBuffer({ resolveWithObject: true });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
      getImageData: () => ({ data }),
    } as unknown as CanvasRenderingContext2D);
    return { width: info.width, height: info.height, close };
  });
  vi.stubGlobal("createImageBitmap", decode);
  return { close, decode };
}

test.each([1, 8, MAX_FRAMES])("reads all pixels in order from a %i-frame PNG", async (count) => {
  const { close } = installDecoder();
  const source = bloomFrames();
  const frames = Array.from({ length: count }, (_, i) => source[i % source.length]);
  const width = count * 32;
  const pixels = Buffer.alloc(width * 32 * 4, 255);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < width; x++) {
      if (!frames[Math.floor(x / 32)][y * 32 + x % 32]) continue;
      const offset = (y * width + x) * 4;
      pixels.fill(0, offset, offset + 3);
    }
  }
  expect(await readFlipbookStrip(await png(width, 32, pixels))).toEqual(frames);
  expect(close).toHaveBeenCalledOnce();
});

test("rejects malformed, oversized, partial and extra frames before allocating an image", async () => {
  const { decode } = installDecoder();
  for (const [width, height] of [[31, 32], [64, 64], [416, 32]]) {
    const file = await png(width, height, Buffer.alloc(width * height * 4, 255));
    await expect(readFlipbookStrip(file)).rejects.toThrow("dimensions");
  }
  const bytes = new Uint8Array(await (await png(32, 32, Buffer.alloc(4096, 255))).arrayBuffer());
  bytes[bytes.length - 1] ^= 1;
  await expect(readFlipbookStrip(new File([bytes], "damaged.png"))).rejects.toThrow();
  await expect(readFlipbookStrip(new File(["x".repeat(1048577)], "large.png"))).rejects.toThrow("1 MB");
  expect(decode).not.toHaveBeenCalled();
});

test("rejects colour or transparency without silently changing the artwork", async () => {
  const { close } = installDecoder();
  for (const channel of [0, 3]) {
    const pixels = Buffer.alloc(4096, 255);
    pixels[channel] = 0;
    await expect(readFlipbookStrip(await png(32, 32, pixels))).rejects.toThrow("opaque");
  }
  expect(close).toHaveBeenCalledTimes(2);
});
