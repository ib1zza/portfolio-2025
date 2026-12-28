import { inspectPng } from "../../features/scrapbook/disk";
import { GRID_SIZE, PIXEL_COUNT } from "./constants";
import { MAX_FRAMES } from "./flipbookModel";

export async function readFlipbookStrip(file: File): Promise<boolean[][]> {
  if (file.size > 1024 * 1024) throw new Error("PNG exceeds 1 MB");
  const { width, height } = inspectPng(new Uint8Array(await file.arrayBuffer()));
  const count = width / GRID_SIZE;
  if (height !== GRID_SIZE || !Number.isInteger(count) || count < 1 || count > MAX_FRAMES) {
    throw new Error("Invalid strip dimensions");
  }

  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width !== width || bitmap.height !== height) throw new Error("Unexpected bitmap size");
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Cannot read PNG");
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    return Array.from({ length: count }, (_, frame) =>
      Array.from({ length: PIXEL_COUNT }, (_, pixel) => {
        const x = frame * GRID_SIZE + pixel % GRID_SIZE;
        const y = Math.floor(pixel / GRID_SIZE);
        const offset = (y * width + x) * 4;
        const red = data[offset];
        if ((red !== 0 && red !== 255) || red !== data[offset + 1] ||
          red !== data[offset + 2] || data[offset + 3] !== 255) {
          throw new Error("Expected opaque black and white");
        }
        return red === 0;
      }),
    );
  } finally {
    bitmap.close();
  }
}
