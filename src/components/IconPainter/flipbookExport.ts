import { animationGif, compressGifFrame } from "../../features/scrapbook/gif";
import { SCRAPBOOK_IMAGE_SIZE } from "../../features/scrapbook/scrapbookImage";
import { GRID_SIZE } from "./constants";
import { drawPixels } from "./helpers";

export function flipbookGif(frames: boolean[][], fps: number) {
  const size = SCRAPBOOK_IMAGE_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Cannot render GIF");
  const encoded = frames.map((pixels) => {
    drawPixels(canvas, pixels, size / GRID_SIZE);
    return compressGifFrame(context.getImageData(0, 0, size, size).data);
  });
  return animationGif(encoded, 1 / fps);
}

export function flipbookStrip(frames: boolean[][]) {
  const canvas = document.createElement("canvas");
  canvas.width = GRID_SIZE * frames.length;
  canvas.height = GRID_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot render PNG");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  frames.forEach((frame, offset) => {
    frame.forEach((pixel, i) => {
      if (pixel) context.fillRect(offset * GRID_SIZE + i % GRID_SIZE, Math.floor(i / GRID_SIZE), 1, 1);
    });
  });
  return canvas.toDataURL("image/png");
}

export function downloadFlipbook(frames: boolean[][], fps: number, format: "gif" | "png") {
  const link = document.createElement("a");
  if (format === "gif") {
    const url = URL.createObjectURL(flipbookGif(frames, fps));
    link.href = url;
    link.download = "Flipbook.gif";
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    link.href = flipbookStrip(frames);
    link.download = "Flipbook-32x32.png";
  }
  link.click();
}
