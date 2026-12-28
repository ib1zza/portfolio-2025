import type { ReliefTools } from "../ProjectModelViewer/ReliefViewer";
import { animationGif, compressGifFrame } from "../../features/scrapbook/gif";

const count = 36;

export async function lightLoop(
  tools: ReliefTools, start: number, signal: AbortSignal, progress: (text: string) => void,
) {
  const frames: Uint8Array<ArrayBuffer>[] = [];
  for (let i = 0; i < count; i++) {
    signal.throwIfAborted();
    progress("Light GIF · " + (i + 1) + "/" + count);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    signal.throwIfAborted();
    const canvas = await tools.capture(signal, (start + i * 360 / count) % 360);
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Cannot read the model.");
      frames.push(compressGifFrame(ctx.getImageData(0, 0, canvas.width, canvas.height).data));
    } finally { canvas.width = canvas.height = 0; }
  }
  signal.throwIfAborted();
  return animationGif(frames, 0.1);
}
