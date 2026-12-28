import { applyOneBit, MAX_SCRAPBOOK_CLIPS, SCRAPBOOK_IMAGE_SIZE as edge } from "./scrapbookImage";
import type { ScrapbookClip } from "./useScrapbook";

// GIF starts a two-colour stream at three bits: symbols 4 and 5 clear and end it.
const clear = 4;
const end = 5;

export function compressGifFrame(pixels: Uint8ClampedArray) {
  if (pixels.length !== edge * edge * 4) throw new Error("Invalid GIF frame size");
  return encodePixels(pixels);
}

function encodePixels(pixels: Uint8ClampedArray) {
  const dictionary = new Uint16Array(4096 * 2);
  const bytes: number[] = [];
  let next = 6;
  let width = 3;
  let bits = 0;
  let count = 0;
  function write(code: number) {
    bits |= code << count;
    count += width;
    while (count >= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
      count -= 8;
    }
    // The decoder learns the previous phrase only after reading this code.
    if (next === 1 << width && width < 12) width++;
  }
  write(clear);
  let prefix = pixels[0] >>> 7;
  for (let i = 4; i < pixels.length; i += 4) {
    const colour = pixels[i] >>> 7;
    const key = prefix * 2 + colour;
    if (dictionary[key]) {
      prefix = dictionary[key];
      continue;
    }
    write(prefix);
    if (next < 4096) {
      dictionary[key] = next++;
    } else {
      write(clear);
      dictionary.fill(0);
      next = 6;
      width = 3;
    }
    prefix = colour;
  }
  write(prefix);
  write(end);
  if (count) bytes.push(bits);

  const blocks = [2];
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0);
  return new Uint8Array(blocks);
}

export async function prepareGif(pictures: readonly ScrapbookClip[], signal: AbortSignal) {
  if (pictures.length < 2 || pictures.length > MAX_SCRAPBOOK_CLIPS) {
    throw new Error("Invalid slide count");
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = edge;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("No canvas");
  pen.imageSmoothingEnabled = false;
  const frames = [];
  let poster = "";
  for (const picture of pictures) {
    if (!picture.dataUrl.startsWith("data:image/png;base64,")) throw new Error("Expected a local picture");
    const image = new Image();
    image.src = picture.dataUrl;
    await image.decode();
    signal.throwIfAborted();
    const scale = edge / Math.max(image.naturalWidth, image.naturalHeight);
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);
    pen.fillStyle = "white";
    pen.fillRect(0, 0, edge, edge);
    pen.drawImage(image, Math.floor((edge - width) / 2), Math.floor((edge - height) / 2), width, height);
    const pixels = pen.getImageData(0, 0, edge, edge);
    applyOneBit(pixels.data);
    if (!frames.length) {
      pen.putImageData(pixels, 0, 0);
      poster = canvas.toDataURL();
    }
    frames.push(compressGifFrame(pixels.data));
  }
  return { frames, poster };
}

const dimensions = [edge & 255, edge >> 8, edge & 255, edge >> 8];
const header = new Uint8Array([...dimensions, 0x80, 0, 0, 0, 0, 0, 255, 255, 255, 0x21, 0xff, 11]);
const loopForever = new Uint8Array([3, 1, 0, 0, 0]);

export function animationGif(frames: Uint8Array<ArrayBuffer>[], seconds: number) {
  return animationPatches(frames.map(data => ({ left: 0, top: 0, width: edge, height: edge, data })), seconds);
}

export type GifPatch = {
  left: number;
  top: number;
  width: number;
  height: number;
  data: Uint8Array<ArrayBuffer>;
};

// The first frame supplies the background. Later frames replace only the
// rectangle where the previous and current drawings differ.
export function changedRegion(previous: Uint8ClampedArray | null, current: Uint8ClampedArray): GifPatch {
  if (!previous) return { left: 0, top: 0, width: edge, height: edge, data: compressGifFrame(current) };
  if (previous.length !== edge * edge * 4 || current.length !== previous.length) {
    throw new Error("Invalid GIF frame size");
  }
  let x0 = edge, x1 = -1, y0 = edge, y1 = -1;
  for (let y = 0; y < edge; y++) {
    for (let x = 0, p = y * edge * 4; x < edge; x++, p += 4) {
      if ((previous[p] ^ current[p]) < 128) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  }
  if (x1 < 0) x0 = x1 = y0 = y1 = 0;
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const start = ((y + y0) * edge + x0) * 4;
    pixels.set(current.subarray(start, start + width * 4), y * width * 4);
  }
  return { left: x0, top: y0, width, height, data: encodePixels(pixels) };
}

export function animationPatches(frames: GifPatch[], seconds: number) {
  if (frames[0]?.width !== edge || frames[0]?.height !== edge) throw new Error("Missing GIF background");
  const delay = Math.round(seconds * 100);
  const records = frames.flatMap(({ left, top, width, height, data }) => [
    new Uint8Array([
      0x21, 0xf9, 4, 4, delay & 255, delay >> 8, 0, 0,
      0x2c, left & 255, left >> 8, top & 255, top >> 8,
      width & 255, width >> 8, height & 255, height >> 8, 0,
    ]),
    data,
  ]);
  return new Blob(["GIF89a", header, "NETSCAPE2.0", loopForever, ...records, ";"], { type: "image/gif" });
}
