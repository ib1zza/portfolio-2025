import { animationGif, compressGifFrame } from "../../../features/scrapbook/gif";
import type { StereoPrint } from "./useStereoShot";

export const sequence = [2, 3, 4, 3, 2, 1, 0, 1];
export const stepTime = 160;

export function loop({ views }: StereoPrint) {
  const frames = views.map(view => compressGifFrame(view.data));
  return animationGif(sequence.map(i => frames[i]), stepTime / 1000);
}

export function drawCard(canvas: HTMLCanvasElement, { views, caption }: StereoPrint) {
  canvas.width = 1184;
  canvas.height = 744;
  const pen = canvas.getContext("2d", { alpha: false });
  if (!pen) throw new Error("Cannot draw the stereo pair");
  pen.fillStyle = "white";
  pen.fillRect(0, 0, 1184, 744);
  pen.fillStyle = "black";
  pen.fillRect(18, 18, 1148, 708);
  pen.fillStyle = "white";
  pen.fillRect(21, 21, 1142, 702);
  pen.fillStyle = "black";
  pen.font = "bold 30px monospace";
  pen.fillText("FINDER HEIGHTS", 54, 72);
  pen.font = "22px monospace";
  pen.textAlign = "right";
  pen.fillText("STEREO  /  L + R", 1130, 70);
  for (const [j, index] of [0, 4].entries()) {
    const x = 56 + j * 560;
    pen.fillRect(x - 4, 104, 520, 520);
    pen.putImageData(views[index], x, 108);
    pen.beginPath();
    pen.arc(x + 256, 89, 6, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillRect(55, 650, 1074, 2);
  pen.fillText("1-BIT / No. 09", 1129, 697);
  pen.font = "bold 32px monospace";
  pen.textAlign = "left";
  pen.fillText(caption, 55, 699, 800);
}

export async function cardPNG(shot: StereoPrint) {
  const canvas = document.createElement("canvas");
  drawCard(canvas, shot);
  try {
    const file = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
    if (!file) throw new Error("Cannot save the stereo pair");
    return file;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
