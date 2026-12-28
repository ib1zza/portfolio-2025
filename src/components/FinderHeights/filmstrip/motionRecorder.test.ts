import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { createMotionRecorder, MOTION_DURATION_MS } from "./motionRecorder";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setup() {
  const source = document.createElement("canvas");
  source.width = 1000;
  source.height = 500;
  const poster = new Blob(["first"], { type: "image/png" });
  const progress = vi.fn();
  const pen = {
    drawImage: vi.fn(), fillRect: vi.fn(), fillText: vi.fn(), putImageData: vi.fn(),
    measureText: () => ({ width: 300 }),
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(512 * 512 * 4).fill(pen.drawImage.mock.calls.length === 1 ? 0 : 255),
    })),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as unknown as CanvasRenderingContext2D);
  const png = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(poster));
  const camera = createMotionRecorder(source, () => true);
  const record = (signal = new AbortController().signal) => camera.record("No. 9", signal, progress);
  return { camera, source, record, progress, pen, poster, png };
}

it("keeps the previous compressed exposure across a slow frame and refits the full view on resize", async () => {
  const { record, camera, source, pen, progress, poster, png } = setup();
  const card = record();
  camera.frame(1000);
  camera.frame(1050);
  expect(pen.drawImage).toHaveBeenCalledExactlyOnceWith(source, 12, 134, 488, 244);
  source.width = 250;
  camera.frame(1320);
  expect(pen.drawImage).toHaveBeenLastCalledWith(source, 156, 56, 200, 400);
  expect(progress).toHaveBeenLastCalledWith(4 / 36);
  for (let ms = 1400; ms < 5000; ms += 20) camera.frame(ms);
  const { gif, still } = await card;
  expect(still).toBe(poster);
  expect(png).toHaveBeenCalledOnce();
  expect(progress).toHaveBeenLastCalledWith(1);
  expect(pen.getImageData).toHaveBeenCalledTimes(34);
  const bytes = Buffer.from(await gif.arrayBuffer());
  expect(await sharp(bytes, { animated: true }).metadata()).toMatchObject({
    width: 512, pageHeight: 512, pages: 36, delay: Array(36).fill(100),
  });
  expect(MOTION_DURATION_MS).toBe(3600);
  const first = await sharp(bytes, { pages: 4 }).greyscale().raw().toBuffer();
  expect([0, 1, 2, 3].map((page) => first[page * 512 * 512])).toEqual([0, 0, 0, 255]);
});

it("drops a late poster after abort and cancels the next recording on context loss", async () => {
  const { record, camera, source, png, pen } = setup();
  let delayed!: BlobCallback;
  png.mockImplementationOnce((callback) => { delayed = callback; });
  const controller = new AbortController();
  const result = record(controller.signal);
  camera.frame(0);
  controller.abort();
  await expect(result).rejects.toMatchObject({ name: "AbortError" });
  const next = record();
  delayed(null);
  camera.frame(10);
  source.dispatchEvent(new Event("contextlost"));
  await expect(next).rejects.toMatchObject({ name: "AbortError" });
  camera.frame(300);
  expect(pen.drawImage).toHaveBeenCalledTimes(2);
});

it("rejects a stalled source and frees it for a retry", async () => {
  vi.useFakeTimers();
  const { record, camera } = setup();
  const result = record();
  camera.frame(0);
  vi.advanceTimersByTime(3100);
  await expect(result).rejects.toMatchObject({ name: "TimeoutError" });
  const next = record();
  camera.cancel();
  await expect(next).rejects.toMatchObject({ name: "AbortError" });
  expect(vi.getTimerCount()).toBe(0);
});
