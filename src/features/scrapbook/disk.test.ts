import { afterEach, describe, expect, it, vi } from "vitest";

import { createDisk, readDisk } from "./disk";
import { selectTray } from "./selection";
import { DEFAULT_SCRAPBOOK_CLIPS } from "./useScrapbook";

const dataUrl =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4//8/AAX+Av5Y8msOAAAAAElFTkSuQmCC";
const clips = ["fern", "sky"].map((id) => ({
  id,
  name: id + ".png",
  dataUrl,
  createdAt: 123,
}));
const picture = { name: "fern.png", dataUrl };
const disk = (pictures: unknown, version = 1) =>
  new File([JSON.stringify({ format: "macdisk", version, pictures })], "album.macdisk");

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("picture disks", () => {
  it("keeps the tray order without exporting internal IDs, dates or the system memo", async () => {
    const all = [...DEFAULT_SCRAPBOOK_CLIPS, ...clips];
    expect(selectTray(all, null)).toEqual(clips);
    expect(selectTray(all, [])).toEqual([]);
    expect(() => createDisk(DEFAULT_SCRAPBOOK_CLIPS)).toThrow("1 to 12");
    const selected = selectTray(all, ["sky", "clip-scsi-memo-1988", "missing", "fern", "sky"]);
    const blob = createDisk(selected);
    const expected = [{ name: "sky.png", dataUrl }, picture];
    expect(JSON.parse(await blob.text())).toEqual({
      format: "macdisk",
      version: 1,
      pictures: expected,
    });
    vi.stubGlobal(
      "Image",
      class {
        naturalWidth = 1;
        naturalHeight = 1;
        decode = async () => {};
      },
    );
    await expect(readDisk(new File([blob], "album.macdisk"))).resolves.toEqual(expected);
  });

  it("refuses oversized files before reading, unknown versions and invalid counts", async () => {
    const file = new File([new Uint8Array(6 * 1024 * 1024 + 1)], "huge.macdisk");
    const read = vi.spyOn(file, "text");
    await expect(readDisk(file)).rejects.toThrow("6 MB");
    expect(read).not.toHaveBeenCalled();
    await expect(readDisk(disk([picture], 2))).rejects.toThrow(".macdisk");
    await expect(readDisk(disk([]))).rejects.toThrow("1 to 12");
    await expect(readDisk(disk(Array(13).fill(picture)))).rejects.toThrow("1 to 12");
    expect(() => createDisk(Array(13).fill(clips[0]))).toThrow("1 to 12");
  });

  it("rejects links, markup and oversized image headers before decoding", async () => {
    const decoder = vi.fn();
    vi.stubGlobal("Image", decoder);
    const binary = atob(dataUrl.split(",")[1]);
    const tooWide = binary.slice(0, 16) + "\x00\x00\x02\x01" + binary.slice(20);
    const animated = binary.slice(0, 33) + "\x00\x00\x00\x00acTLfake" + binary.slice(33);
    for (const bad of [
      { ...picture, name: "<img src=x>.png" },
      { ...picture, dataUrl: "https://example.com/image.png" },
      { ...picture, dataUrl: "data:image/svg+xml,<svg/>" },
      { ...picture, dataUrl: "data:image/png;base64," + btoa("<html>") },
      { ...picture, dataUrl: "data:image/png;base64," + btoa(tooWide) },
      { ...picture, dataUrl: "data:image/png;base64," + btoa(animated) },
      { ...picture, url: "https://example.com/image.png" },
    ])
      await expect(readDisk(disk([bad]))).rejects.toThrow();
    expect(decoder).not.toHaveBeenCalled();
  });

  it("rejects the entire disk when a later picture cannot be decoded", async () => {
    const decode = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Damaged PNG"));
    vi.stubGlobal(
      "Image",
      class {
        naturalWidth = 1;
        naturalHeight = 1;
        decode = decode;
      },
    );
    await expect(readDisk(disk([picture, picture]))).rejects.toThrow("Damaged PNG");
  });

  it.each(["IHDR", "pHYs", "IDAT"])(
    "rejects a flipped bit in the second PNG's %s before decoding it",
    async (chunk) => {
      const decode = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal(
        "Image",
        class {
          naturalWidth = 1;
          naturalHeight = 1;
          decode = decode;
        },
      );
      const binary = atob(dataUrl.split(",")[1]);
      const index = binary.indexOf(chunk) + 4 + (chunk === "IHDR" ? 9 : 0);
      const corrupted =
        binary.slice(0, index) +
        String.fromCharCode(binary.charCodeAt(index) ^ 1) +
        binary.slice(index + 1);
      const damaged = { ...picture, dataUrl: "data:image/png;base64," + btoa(corrupted) };
      await expect(readDisk(disk([picture, damaged]))).rejects.toThrow("invalid PNG");
      expect(decode).toHaveBeenCalledOnce();
      expect(() => createDisk([{ ...clips[1], ...damaged }])).toThrow("invalid PNG");
    },
  );
});
