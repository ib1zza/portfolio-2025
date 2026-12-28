import { drawDitheredImageToSize } from "../../DitherStudio/ditherCanvas";
import { DEFAULT_PHOTO_DITHER_SETTINGS } from "../../DitherStudio/ditherTypes";
import type { ScrapbookClip } from "../../../features/scrapbook/useScrapbook";

export async function makeScreen(clip: ScrapbookClip) {
  if (!clip.dataUrl.startsWith("data:image/")) throw new Error("Missing image");
  const source = new Image();
  source.src = clip.dataUrl;
  await source.decode();
  const canvas = document.createElement("canvas");
  const side = 256;
  const scale = side / Math.max(source.naturalWidth, source.naturalHeight);
  const { mode, threshold, contrast, invert } = DEFAULT_PHOTO_DITHER_SETTINGS;
  try {
    drawDitheredImageToSize(canvas, source, mode, threshold, contrast, invert,
      source.naturalWidth * scale, source.naturalHeight * scale);
    const url = canvas.toDataURL("image/png");
    if (!url.startsWith("data:image/png;base64,") || url.length > 256 * 1024) throw new Error("Could not print screen");
    return url;
  } finally { canvas.width = canvas.height = 0; }
}
