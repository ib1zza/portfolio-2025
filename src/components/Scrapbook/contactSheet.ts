import {
  applyOneBit,
  MAX_SCRAPBOOK_CLIPS,
} from "../../features/scrapbook/scrapbookImage";
import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";

const MARGIN = 28;
const GAP = 18;
const FRAME_WIDTH = 332;
const FRAME_HEIGHT = 370;
const GRID_TOP = 85;
const PREVIEW_SIZE = 312;
const DISPLAY_FONT = ' "ChiKareGo2", monospace';
const LABEL_FONT = ' "FindersKeepers", monospace';

function loadClip(clip: ScrapbookClip): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Could not load a clip for the contact sheet"));
    image.src = clip.dataUrl;
  });
}

function truncateLabel(
  context: CanvasRenderingContext2D,
  label: string,
  maxWidth: number,
): string {
  if (context.measureText(label).width <= maxWidth) return label;

  const characters = Array.from(label).slice(0, maxWidth);
  while (context.measureText(characters.join("") + "…").width > maxWidth) {
    characters.pop();
  }
  return characters.join("") + "…";
}

function drawClip(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  clip: ScrapbookClip,
  number: number,
  x: number,
  y: number,
): void {
  context.lineWidth = 2;
  context.strokeRect(x + 1, y + 1, FRAME_WIDTH - 2, FRAME_HEIGHT - 2);
  context.lineWidth = 1;
  context.strokeRect(x + 5.5, y + 5.5, FRAME_WIDTH - 11, FRAME_HEIGHT - 11);

  const scale =
    PREVIEW_SIZE / Math.max(image.naturalWidth, image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const left = x + Math.floor((FRAME_WIDTH - width) / 2);
  const top = y + 10 + Math.floor((PREVIEW_SIZE - height) / 2);
  context.drawImage(image, left, top, width, height);

  const labelY = y + 329;
  context.fillStyle = "#000";
  context.fillRect(x + 10, labelY, 35, 29);
  context.font = "16px" + DISPLAY_FONT;
  context.fillStyle = "#fff";
  context.fillText(String(number).padStart(2, "0"), x + 17, labelY + 6);
  context.font = "22px" + LABEL_FONT;
  context.fillStyle = "#000";
  context.fillText(
    truncateLabel(context, clip.name, FRAME_WIDTH - 66),
    x + 54,
    labelY + 2,
  );
}

function encodePng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not encode the contact sheet as PNG"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export async function downloadContactSheet(
  clips: ScrapbookClip[],
): Promise<void> {
  if (clips.length === 0 || clips.length > MAX_SCRAPBOOK_CLIPS) {
    throw new Error("A contact sheet needs 1 to 12 clips");
  }

  const columns = Math.ceil(Math.sqrt(clips.length));
  const rows = Math.ceil(clips.length / columns);
  const canvas = document.createElement("canvas");
  canvas.width = MARGIN * 2 + columns * FRAME_WIDTH + (columns - 1) * GAP;
  canvas.height = GRID_TOP + rows * FRAME_HEIGHT + (rows - 1) * GAP + MARGIN;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not create the contact sheet canvas");

  const images = await Promise.all(clips.map(loadClip));
  await document.fonts?.ready;

  context.imageSmoothingEnabled = false;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  context.fillRect(MARGIN, MARGIN, canvas.width - MARGIN * 2, 39);

  context.textBaseline = "top";
  context.fillStyle = "#fff";
  context.font = "23px" + DISPLAY_FONT;
  context.fillText("Scrapbook Contact Sheet", MARGIN + 12, MARGIN + 7);
  context.font = "19px" + LABEL_FONT;
  context.textAlign = "right";
  context.fillText(
    clips.length === 1 ? "1 clip" : clips.length + " clips",
    canvas.width - MARGIN - 12,
    MARGIN + 10,
  );
  context.textAlign = "left";

  clips.forEach((clip, index) => {
    const x = MARGIN + (index % columns) * (FRAME_WIDTH + GAP);
    const y = GRID_TOP + Math.floor(index / columns) * (FRAME_HEIGHT + GAP);
    drawClip(context, images[index], clip, index + 1, x, y);
  });

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  applyOneBit(pixels.data);
  context.putImageData(pixels, 0, 0);

  const blob = await encodePng(canvas);
  const link = document.createElement("a");
  link.download = "scrapbook-contact-sheet.png";
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }
}
