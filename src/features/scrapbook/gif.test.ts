import sharp from "sharp";
import { afterEach, expect, test, vi } from "vitest";
import { animationGif, prepareGif } from "./gif";

const pictures = ["a", "b"].map((id) => ({
  id, name: id + ".png", dataUrl: "data:image/png;base64,AA==", createdAt: 1,
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("the two-colour stream survives dictionary resets and preserves frame order and timing", async () => {
  const first = new Uint8ClampedArray(512 * 512 * 4).fill(255);
  const last = first.slice();
  let state = 874;
  for (let i = 0; i < last.length; i += 4) {
    state = Math.imul(state, 1664525) + 1013904223;
    const grey = state >>> 31 ? 205 : 50;
    last[i] = last[i + 1] = last[i + 2] = grey;
  }
  const expected = Buffer.concat([Buffer.from(first), Buffer.from(last.map((value) => value >= 128 ? 255 : 0))]);
  const actual = [first, last];
  vi.stubGlobal("Image", class {
    naturalWidth = 512;
    naturalHeight = 512;
    decode = async () => {};
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("poster");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(), fillRect: vi.fn(), putImageData: vi.fn(),
    getImageData: () => ({ data: actual.shift() }),
  } as unknown as CanvasRenderingContext2D);
  const { frames, poster } = await prepareGif(pictures, new AbortController().signal);
  expect(poster).toBe("poster");
  for (const delay of [0.5, 3]) {
    const gif = animationGif(frames, delay);
    expect(gif.type).toBe("image/gif");
    const image = sharp(Buffer.from(await gif.arrayBuffer()), { animated: true });
    expect(await image.metadata()).toMatchObject({
      format: "gif", pages: 2, width: 512, pageHeight: 512, loop: 0,
      delay: [delay * 1000, delay * 1000],
    });
    const pixels = await image.ensureAlpha().raw().toBuffer();
    expect(pixels.equals(expected)).toBe(true);
  }
});

test("the GIF needs at least two pictures and accepts at most one full tray", async () => {
  const signal = new AbortController().signal;
  await expect(prepareGif(pictures.slice(0, 1), signal)).rejects.toThrow("slide count");
  await expect(prepareGif(Array(13).fill(pictures[0]), signal)).rejects.toThrow("slide count");
});
