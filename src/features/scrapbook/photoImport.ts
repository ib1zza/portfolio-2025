import { drawDitheredImageToSize } from "../../components/DitherStudio/ditherCanvas";
import { DEFAULT_PHOTO_DITHER_SETTINGS } from "../../components/DitherStudio/ditherTypes";
import { DiskError, inspectPng, type DiskPicture } from "./disk";
import { fitSize, MAX_SCRAPBOOK_CLIPS } from "./scrapbookImage";

const MB = 1024 * 1024;
const MAX_PIXELS = 32_000_000;

function jpegSize(view: DataView) {
  let offset = 2;
  while (offset + 9 < view.byteLength && view.getUint8(offset) === 0xff) {
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    const marker = view.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) break;
    const size = view.getUint16(offset);
    if (size < 2 || offset + size > view.byteLength) break;
    if (marker >= 0xc0 && marker <= 0xc2 && size >= 8) {
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) };
    }
    offset += size;
  }
}

function webpSize(view: DataView) {
  if (view.getUint32(4, true) + 8 !== view.byteLength) return;
  const chunk = String.fromCharCode(...new Uint8Array(view.buffer, 12, 4));
  if (chunk === "VP8X" && !(view.getUint8(20) & 2)) {
    const dimension = (offset: number) =>
      1 + view.getUint16(offset, true) + view.getUint8(offset + 2) * 65536;
    return { width: dimension(24), height: dimension(27) };
  }
  if (chunk === "VP8L" && view.getUint8(20) === 0x2f) {
    const packed = view.getUint32(21, true);
    return { width: 1 + (packed & 0x3fff), height: 1 + ((packed >>> 14) & 0x3fff) };
  }
  if (chunk === "VP8 ") {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
}

// Inspect the source before asking the browser to allocate the decoded bitmap.
async function photoSize(file: File) {
  const bytes = await file.arrayBuffer();
  const view = new DataView(bytes);
  if (view.getUint16(0) === 0xffd8) return jpegSize(view);
  if (view.getUint32(0) === 0x89504e47) return inspectPng(new Uint8Array(bytes));
  if (view.getUint32(0) === 0x52494646 && view.getUint32(8) === 0x57454250)
    return webpSize(view);
}

export async function importPhotos(
  files: readonly File[],
  signal: AbortSignal,
  progress: (index: number) => void,
): Promise<DiskPicture[]> {
  if (!files.length || files.length > MAX_SCRAPBOOK_CLIPS) {
    throw new DiskError("Choose 1 to 12 photos at a time.");
  }
  if (
    files.some((file) => file.size > 20 * MB) ||
    files.reduce((total, file) => total + file.size, 0) > 100 * MB
  ) {
    throw new DiskError("Choose photos up to 20 MB each and 100 MB in total.");
  }
  const canvas = document.createElement("canvas");
  if (
    !canvas.getContext("2d", { willReadFrequently: true }) ||
    typeof createImageBitmap !== "function"
  ) {
    throw new DiskError("This browser cannot convert photos.");
  }

  const { mode, threshold, contrast, invert } = DEFAULT_PHOTO_DITHER_SETTINGS;
  const pictures: DiskPicture[] = [];
  for (const [i, file] of files.entries()) {
    signal.throwIfAborted();
    progress(i + 1);
    const invalid = new DiskError(
      "Cannot read photo " + (i + 1) + ". Choose a still JPEG, PNG or WebP.",
    );
    const size = await photoSize(file).catch(() => undefined);
    signal.throwIfAborted();
    if (!size?.width || !size.height) throw invalid;
    if (size.width * size.height > MAX_PIXELS || Math.max(size.width, size.height) > 16384) {
      throw new DiskError(
        "Photo " +
          (i + 1) +
          " is too large. Use up to 32 megapixels and 16,384 pixels per side.",
      );
    }
    const image = await createImageBitmap(file).catch(() => null);
    if (!image) throw invalid;
    try {
      signal.throwIfAborted();
      if (image.width * image.height !== size.width * size.height) throw invalid;
      const { width, height } = fitSize(image.width, image.height);
      drawDitheredImageToSize(canvas, image, mode, threshold, contrast, invert, width, height);
      const dataUrl = canvas.toDataURL("image/png");
      if (!dataUrl.startsWith("data:image/png;base64,")) throw invalid;
      pictures.push({ name: "Photo " + String(i + 1).padStart(2, "0") + ".png", dataUrl });
    } finally {
      image.close();
    }
  }
  return pictures;
}
