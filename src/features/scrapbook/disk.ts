import { crc32 } from "../../utils/storedZip";
import { DiskError } from "./diskError";
import { MAX_CLIP_EDGE, MAX_SCRAPBOOK_CLIPS } from "./scrapbookImage";
import { selectTray } from "./selection";
import type { ScrapbookClip } from "./useScrapbook";

export type DiskPicture = Pick<ScrapbookClip, "name" | "dataUrl">;

const FORMAT = "macdisk";
const VERSION = 1;
export const MAX_DISK_BYTES = 6 * 1024 * 1024;
const PNG = "data:image/png;base64,";
const MAX_PNG_BYTES = 1280 * 1024;

export { DiskError };

function checkSize(bytes: number) {
  if (bytes > MAX_DISK_BYTES) {
    throw new DiskError("A disk holds up to 6 MB. Try a smaller tray.");
  }
}

function checkCount(pictures: unknown): asserts pictures is unknown[] {
  if (!Array.isArray(pictures) || !pictures.length || pictures.length > MAX_SCRAPBOOK_CLIPS) {
    throw new DiskError("A disk needs 1 to " + MAX_SCRAPBOOK_CLIPS + " pictures.");
  }
}

function portableName(name: string) {
  return (
    name
      .replace(/[<>\\/:*?"|\p{Cc}\p{Cf}]/gu, "_")
      .slice(0, 120)
      .trim() || "Picture.png"
  );
}

function checkPng(dataUrl: string) {
  const invalid = new DiskError("This disk contains an invalid PNG.");
  if (!dataUrl.startsWith(PNG)) throw invalid;
  const encoded = dataUrl.slice(PNG.length);
  if (encoded.length > Math.ceil(MAX_PNG_BYTES / 3) * 4) throw invalid;
  let bytes: string;
  try {
    bytes = atob(encoded);
  } catch {
    throw invalid;
  }
  if (bytes.length > MAX_PNG_BYTES || btoa(bytes) !== encoded) throw invalid;

  const raw = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) raw[i] = bytes.charCodeAt(i);
  const { width, height } = inspectPng(raw);
  if (Math.max(width, height) > MAX_CLIP_EDGE) {
    throw new DiskError("Pictures must be at most " + MAX_CLIP_EDGE + " pixels on each side.");
  }
  return { width, height };
}

export function inspectPng(raw: Uint8Array) {
  const invalid = new DiskError("This disk contains an invalid PNG.");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (
    raw.length < 45 ||
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452
  )
    throw invalid;
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (!width || !height) throw invalid;
  // Some browser decoders resolve even if a damaged IDAT produces a blank image.
  let offset = 8;
  let hasPixels = false;
  while (offset + 12 <= raw.length) {
    const checksum = offset + 8 + view.getUint32(offset);
    if (
      checksum + 4 > raw.length ||
      crc32(raw.subarray(offset + 4, checksum)) !== view.getUint32(checksum)
    ) {
      throw invalid;
    }
    const type = String.fromCharCode(...raw.subarray(offset + 4, offset + 8));
    if (type === "IEND") {
      if (!hasPixels || checksum !== offset + 8 || checksum + 4 !== raw.length) throw invalid;
      return { width, height };
    }
    if ((type === "IHDR" && offset !== 8) || ["acTL", "fcTL", "fdAT"].includes(type))
      throw invalid;
    if (type === "IDAT") hasPixels = true;
    offset = checksum + 4;
  }
  throw invalid;
}

export function createDisk(clips: readonly ScrapbookClip[]) {
  return encodePictures(selectTray(clips, null));
}

function encodePictures(selected: readonly DiskPicture[]) {
  checkCount(selected);
  const pictures = selected.map(({ name, dataUrl }) => {
    checkPng(dataUrl);
    return { name: portableName(name), dataUrl };
  });
  const file = new Blob([JSON.stringify({ format: FORMAT, version: VERSION, pictures })], {
    type: "application/octet-stream",
  });
  checkSize(file.size);
  return file;
}

export async function readDisk(file: File, signal?: AbortSignal): Promise<DiskPicture[]> {
  signal?.throwIfAborted();
  checkSize(file.size);
  const text = await file.text();
  signal?.throwIfAborted();
  const content = JSON.parse(text);
  if (
    content?.format !== FORMAT ||
    content.version !== VERSION ||
    Object.keys(content).length !== 3
  ) {
    throw new DiskError("Choose a .macdisk file saved by Light Table.");
  }
  checkCount(content.pictures);
  const pictures: DiskPicture[] = [];
  for (const picture of content.pictures) {
    if (
      typeof picture?.name !== "string" ||
      picture.name !== portableName(picture.name) ||
      typeof picture.dataUrl !== "string" ||
      Object.keys(picture).length !== 2
    )
      throw new DiskError("This disk has a damaged picture. Try another disk.");
    const { name, dataUrl } = picture;
    const { width, height } = checkPng(dataUrl);
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    signal?.throwIfAborted();
    if (image.naturalWidth !== width || image.naturalHeight !== height) {
      throw new DiskError("The picture size does not match the disk.");
    }
    pictures.push({ name, dataUrl });
  }
  return pictures;
}

export function downloadDisk(clips: readonly ScrapbookClip[]) {
  downloadPictures(selectTray(clips, null), "Light Table.macdisk");
}

export function downloadPictures(
  pictures: readonly DiskPicture[],
  name = "Picture Disk.macdisk",
) {
  const url = URL.createObjectURL(encodePictures(pictures));
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
