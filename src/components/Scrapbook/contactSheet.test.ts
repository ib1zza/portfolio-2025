import { afterEach, describe, expect, it, vi } from "vitest";

import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { downloadContactSheet } from "./contactSheet";

const clip: ScrapbookClip = {
  id: "first",
  name: "First clip.png",
  dataUrl: "data:image/png;base64,first",
  createdAt: 0,
};

function setupCanvas(blob: Blob | null = new Blob([], { type: "image/png" })) {
  const data = new Uint8ClampedArray([10, 10, 10, 255, 240, 240, 240, 255]);
  const context = {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((label: string) => ({ width: label.length * 10 })),
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data })),
    putImageData: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback) => {
      callback(blob);
    },
  );

  class ClipImage {
    naturalWidth = 512;
    naturalHeight = 256;
    onload?: () => void;
    onerror?: () => void;

    set src(value: string) {
      queueMicrotask(() => {
        if (value === "invalid") this.onerror?.();
        else this.onload?.();
      });
    }
  }

  vi.stubGlobal("Image", ClipImage);
  return { context, data };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("downloadContactSheet", () => {
  it("lays out all 12 ordered clips and downloads an opaque black and white PNG", async () => {
    const { context, data } = setupCanvas();
    const createObjectURL = vi.fn(() => "blob:contact-sheet");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("scrapbook-contact-sheet.png");
        expect(this.href).toBe("blob:contact-sheet");
        expect(this.isConnected).toBe(true);
      });
    const clips = Array.from({ length: 12 }, (_, index) => ({
      ...clip,
      id: String(index),
      name: "Clip " + (index + 1) + ".png",
    }));

    await downloadContactSheet(clips);

    expect(context.drawImage).toHaveBeenCalledTimes(12);
    expect(context.drawImage).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      38,
      173,
      312,
      156,
    );
    expect(context.drawImage).toHaveBeenNthCalledWith(
      12,
      expect.anything(),
      1088,
      949,
      312,
      156,
    );
    expect(context.strokeRect).toHaveBeenCalledTimes(24);
    expect(context.fillText).toHaveBeenCalledWith(
      "01",
      expect.any(Number),
      expect.any(Number),
    );
    expect(context.fillText).toHaveBeenCalledWith(
      "12",
      expect.any(Number),
      expect.any(Number),
    );
    expect(context.fillText).toHaveBeenCalledWith(
      "Clip 12.png",
      expect.any(Number),
      expect.any(Number),
    );
    expect([...data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(
      expect.any(Function),
      "image/png",
    );
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a[download]")).toBeNull();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:contact-sheet");
  });

  it("rejects before download when a clip cannot be decoded", async () => {
    setupCanvas();

    await expect(
      downloadContactSheet([{ ...clip, dataUrl: "invalid" }]),
    ).rejects.toThrow("Could not load a clip");
    expect(HTMLCanvasElement.prototype.toBlob).not.toHaveBeenCalled();
  });

  it("rejects when the canvas cannot encode a PNG", async () => {
    setupCanvas(null);

    await expect(downloadContactSheet([clip])).rejects.toThrow(
      "Could not encode",
    );
  });

  it("rejects empty input and input exceeding the scrapbook capacity", async () => {
    await expect(downloadContactSheet([])).rejects.toThrow("1 to 12 clips");
    await expect(downloadContactSheet(Array(13).fill(clip))).rejects.toThrow(
      "1 to 12 clips",
    );
  });
});
