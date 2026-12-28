import { animationGif, compressGifFrame } from "../../../features/scrapbook/gif";
import { applyOneBit, SCRAPBOOK_IMAGE_SIZE as edge } from "../../../features/scrapbook/scrapbookImage";

const frameCount = 36;
const frameMs = 100;
export const MOTION_DURATION_MS = frameCount * frameMs;
export type MotionCard = { gif: Blob; still: Blob };
export type RecordMotion = (
  caption: string, signal: AbortSignal, progress: (fraction: number) => void,
) => Promise<MotionCard>;

function paper(pen: CanvasRenderingContext2D, source: HTMLCanvasElement, caption: string) {
  const scale = Math.min(488 / source.width, 400 / source.height);
  const width = Math.max(1, Math.round(scale * source.width));
  const height = Math.max(1, Math.round(scale * source.height));
  const x = Math.floor((edge - width) / 2), y = Math.floor((edge - height) / 2);
  pen.fillStyle = "black";
  pen.fillRect(0, 0, edge, edge);
  pen.fillStyle = "white";
  pen.fillRect(3, 18, edge - 6, edge - 36);
  for (let i = 10; i < edge - 10; i += 20) {
    pen.fillRect(i, 5, 12, 8);
    pen.fillRect(i, edge - 13, 12, 8);
  }
  pen.fillStyle = "black";
  pen.fillRect(x - 2, y - 2, width + 4, height + 4);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const center = edge / 2;
  const titleY = Math.round((18 + y) / 2);
  const size = Math.min(56, Math.round((y - 18) * .8));
  pen.font = size + "px ChiKareGo2, monospace";
  const title = "Finder Heights";
  const wing = Math.max(0, Math.floor(center - pen.measureText(title).width / 2) - 30);
  for (let row = -2; row <= 2; row++) {
    pen.fillRect(14, titleY + row * 4 - 1, wing, 2);
    pen.fillRect(edge - 14 - wing, titleY + row * 4 - 1, wing, 2);
  }
  pen.fillText(title, center, titleY, 460);
  pen.font = "bold " + Math.min(32, Math.round(size * .75)) + "px monospace";
  pen.fillText(caption.toUpperCase(), center, edge - titleY, 460);
  return { x, y, width, height };
}

// Downsampling the original ink screen with nearest-neighbour can erase every other dot.
const thresholds = [32, 160, 224, 96];
function screen(pixels: Uint8ClampedArray, box: ReturnType<typeof paper>) {
  for (let row = box.y; row < box.y + box.height; row++) {
    let i = (row * edge + box.x) * 4;
    for (let col = box.x; col < box.x + box.width; col++, i += 4) {
      const tone = pixels[i] >= thresholds[(row & 1) * 2 + (col & 1)] ? 255 : 0;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = tone;
    }
  }
}

export function createMotionRecorder(source: HTMLCanvasElement, running: () => boolean) {
  let session: { frame(now: number): void; cancel(): void } | undefined;

  const record: RecordMotion = (caption, signal, progress) => new Promise((resolve, reject) => {
    if (signal.aborted || document.hidden || !running()) throw new DOMException("Camera stopped", "AbortError");
    if (session) throw new Error("Already recording");
    const card = document.createElement("canvas");
    card.width = card.height = edge;
    const pen = card.getContext("2d", { willReadFrequently: true, alpha: false });
    if (!pen) throw new Error("Cannot create postcard");
    pen.imageSmoothingQuality = "medium";
    const frames: Uint8Array<ArrayBuffer>[] = [];
    let still: Blob | undefined;
    let start: number | undefined;
    let width = 0, height = 0;
    let box: ReturnType<typeof paper>;
    const listeners = new AbortController();
    const cancel = () => fail(new DOMException("Camera stopped", "AbortError"));
    const stalled = () => fail(new DOMException("Camera stalled", "TimeoutError"));
    let watchdog = window.setTimeout(stalled, 3000);

    function clear() {
      session = undefined;
      listeners.abort();
      window.clearTimeout(watchdog);
    }
    function fail(error: unknown) {
      clear();
      reject(error);
    }
    function finish() {
      if (frames.length === frameCount && still) {
        const gif = animationGif(frames, frameMs / 1000);
        clear();
        resolve({ gif, still });
      }
    }
    const frame = (now: number) => {
      if (!source.width || !source.height) return;
      start ??= now;
      const index = Math.min(frameCount - 1, Math.floor((now - start + .5) / frameMs));
      if (index < frames.length) return;
      try {
        window.clearTimeout(watchdog);
        watchdog = window.setTimeout(stalled, 3000);
        if (width !== source.width || height !== source.height) {
          width = source.width;
          height = source.height;
          box = paper(pen, source, caption);
        }
        pen.drawImage(source, box.x, box.y, box.width, box.height);
        const image = pen.getImageData(0, 0, edge, edge);
        screen(image.data, box);
        if (!frames.length) {
          applyOneBit(image.data);
          pen.putImageData(image, 0, 0);
          card.toBlob((blob) => {
            if (listeners.signal.aborted) return;
            if (!blob) return fail(new Error("Cannot save postcard preview"));
            still = blob;
            finish();
          }, "image/png");
        }
        // Fill missed exposures with the last image on screen, without another GPU readback.
        while (frames.length < index) frames.push(frames[frames.length - 1]);
        frames.push(compressGifFrame(image.data));
        progress(frames.length / frameCount);
        if (!listeners.signal.aborted) finish();
      } catch (error) {
        fail(error);
      }
    };
    const options = { signal: listeners.signal };
    session = { frame, cancel };
    signal.addEventListener("abort", cancel, options);
    source.addEventListener("contextlost", cancel, options);
    card.addEventListener("contextlost", cancel, options);
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, options);
  });

  return {
    record,
    frame(now: number) { session?.frame(now); },
    cancel() { session?.cancel(); },
  };
}
