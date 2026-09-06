import type { WindowAppId } from "../constants/windowLayout";
import type { FileSystemItem } from "../store/useFileSystem";
import type { MediaDropKind } from "../store/useDesktopDrop";

const IMAGE_PATTERN = /\.(png|jpe?g|gif|webp|bmp|svg)$/i;
const AUDIO_PATTERN = /\.(mp3|ogg|wav|m4a)$/i;
const VIDEO_PATTERN = /\.(mp4|webm|mov)$/i;

const APP_DROP_ACCEPT: Partial<Record<WindowAppId, MediaDropKind>> = {
  "dither-studio": "image",
  "image-viewer": "image",
  scrapbook: "image",
  "audio-player": "audio",
  "video-player": "video",
  "video-viewer": "video",
};

export const getMediaDropKindForItem = (
  item: FileSystemItem,
): MediaDropKind | null => {
  if (item.type !== "file") return null;

  const haystack = `${item.fileUrl ?? ""} ${item.name}`;
  if (IMAGE_PATTERN.test(haystack)) return "image";
  if (AUDIO_PATTERN.test(haystack)) return "audio";
  if (VIDEO_PATTERN.test(haystack)) return "video";
  return null;
};

export const getWindowDropAccept = (
  item: FileSystemItem,
): MediaDropKind | null => {
  if (item.type === "app") {
    return APP_DROP_ACCEPT[item.app] ?? null;
  }

  if (item.type === "file" && item.openWithApp) {
    return APP_DROP_ACCEPT[item.openWithApp] ?? null;
  }

  return null;
};

export const findDropTargetWindowId = (
  clientX: number,
  clientY: number,
  kind: MediaDropKind,
  excludeFinderItemId: string,
) => {
  if (typeof document === "undefined") return null;

  const elements = document.elementsFromPoint(clientX, clientY);

  for (const element of elements) {
    if (!(element instanceof Element)) continue;

    const finderItem = element.closest("[data-finder-item-id]");
    if (
      finderItem instanceof HTMLElement &&
      finderItem.dataset.finderItemId === excludeFinderItemId
    ) {
      continue;
    }

    const dropTarget = element.closest("[data-drop-accept]");
    if (!(dropTarget instanceof HTMLElement)) continue;

    const accepted = dropTarget.dataset.dropAccept;
    const windowId = dropTarget.dataset.windowId;
    if (accepted === kind && windowId) return windowId;
  }

  return null;
};
