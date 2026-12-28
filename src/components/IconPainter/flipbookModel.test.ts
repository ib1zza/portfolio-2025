import sharp from "sharp";
import { afterEach, expect, test, vi } from "vitest";
import { bloomFrames } from "./bloom";
import { MAX_HISTORY_LENGTH, PIXEL_COUNT } from "./constants";
import { flipbookGif, flipbookStrip } from "./flipbookExport";
import { createBook, editBook, MAX_FRAMES } from "./flipbookModel";
import { createBlankPixels, paintPixel } from "./helpers";

afterEach(() => vi.restoreAllMocks());

test("a copy edits independently and redo follows structural changes", () => {
  const first = paintPixel(createBlankPixels(), 7, "pencil");
  let book = createBook([first]);
  expect(editBook(book, { type: "delete" })).toBe(book);
  book = editBook(book, { type: "duplicate" });
  expect(book.index).toBe(1);
  expect(book.frames[1]).toEqual(first);
  const second = paintPixel(book.frames[1], 11, "pencil");
  book = editBook(book, { type: "draw", pixels: second });
  expect(book.frames[0][11]).toBe(false);
  book = editBook(book, { type: "delete" });
  expect(book.index).toBe(0);
  book = editBook(book, { type: "undo" });
  expect(book.frames).toEqual([first, second]);
  expect(book.index).toBe(1);
  expect(editBook(book, { type: "redo" }).frames).toEqual([first]);
  expect(editBook(book, { type: "draw", pixels: second.slice() })).toBe(book);
  expect(editBook(book, { type: "blank" }).future).toEqual([]);
});

test("bounds both the clip count and the undo history", () => {
  let book = createBook([createBlankPixels()]);
  for (let i = 0; i < MAX_FRAMES; i++) book = editBook(book, { type: "blank" });
  expect(book.frames).toHaveLength(MAX_FRAMES);
  expect(editBook(book, { type: "duplicate" })).toBe(book);
  for (let i = 0; i < MAX_HISTORY_LENGTH; i++) {
    book = editBook(book, { type: "draw", pixels: paintPixel(createBlankPixels(), i, "pencil") });
  }
  expect(book.past).toHaveLength(MAX_HISTORY_LENGTH);
});

test("Bloom contains eight distinct 32-pixel poses and exports a gapless PNG strip", () => {
  const frames = bloomFrames();
  expect(new Set(frames.map((frame) => frame.join())).size).toBe(8);
  expect(frames.every((frame) => frame.length === PIXEL_COUNT)).toBe(true);
  const fillRect = vi.fn();
  const context = { fillRect } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
  const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("picture");
  expect(flipbookStrip(frames)).toBe("picture");
  expect(encode.mock.contexts[0]).toMatchObject({ width: 256, height: 32 });
  const expected = frames.flatMap((pixels, frame) => pixels.flatMap((on, i) =>
    on ? [[frame * 32 + i % 32, Math.floor(i / 32), 1, 1]] : []));
  expect(fillRect.mock.calls).toEqual([[0, 0, 256, 32], ...expected]);
});

test("the exported GIF plays the original frames in order at the selected speed", async () => {
  const raster = new Uint8ClampedArray(512 * 512 * 4);
  const context = {
    fillStyle: "",
    fillRect(x: number, y: number, w: number, h: number) {
      for (let row = y; row < y + h; row++) {
        const offset = (row * 512 + x) * 4;
        raster.fill(this.fillStyle === "#000" ? 0 : 255, offset, offset + w * 4);
      }
    },
    getImageData: () => ({ data: raster }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  const frames = bloomFrames();
  const gif = flipbookGif(frames, 5);
  const image = sharp(Buffer.from(await gif.arrayBuffer()), { animated: true });
  expect(await image.metadata()).toMatchObject({
    format: "gif", pages: 8, width: 512, pageHeight: 512, loop: 0, delay: Array(8).fill(200),
  });
  const data = await image.greyscale().raw().toBuffer();
  const expected = Buffer.from(frames.flatMap((frame) => frame.map((on) => on ? 0 : 255)));
  const actual = Buffer.alloc(expected.length);
  for (let i = 0; i < actual.length; i++) {
    actual[i] = data[Math.floor(i / 32) * 16 * 512 + (i % 32) * 16];
  }
  expect(actual.equals(expected)).toBe(true);
});
