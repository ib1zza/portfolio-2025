import {
  getAboutMacWindowSize,
  getAppWindowSize,
  getDocumentNoteWindowSize,
  getProjectModelWindowSize,
  getWelcomeWindowSize,
  type WindowAppId,
} from "../../constants/windowLayout";
import type { FileSystemItem } from "./types";

export const resolveFileSystemItem = (
  items: Record<string, FileSystemItem>,
  item: FileSystemItem,
): FileSystemItem => {
  if (item.type !== "alias") return item;

  const target = items[item.targetId];
  return target ?? item;
};

export const getResolvedOpenId = (
  items: Record<string, FileSystemItem>,
  item: FileSystemItem,
) => resolveFileSystemItem(items, item).id;

type WindowOpenOptions = {
  resizable?: boolean;
  windowVariant?: "default" | "hypercard" | "note" | "plain";
};

const DESK_ACCESSORY_APPS = new Set<WindowAppId>([
  "chooser",
  "puzzle",
  "scrapbook",
  "sound",
]);

export const getItemWindowOpenConfig = (item: FileSystemItem) => {
  const hasProjectModel =
    item.type === "file" &&
    Array.isArray(item.content) &&
    item.content.some((block) => block.type === "projectModel");
  const isCenteredNote =
    item.type === "file" && item.documentStyle === "centered-note";
  const isEggLog =
    item.type === "file" && item.documentStyle === "easter-eggs-log";
  const isAboutMac =
    item.type === "file" && item.documentStyle === "about-macintosh";
  const isWelcome =
    item.type === "file" && item.documentStyle === "welcome";
  const isDeskAccessory =
    item.type === "app" && DESK_ACCESSORY_APPS.has(item.app);

  const preferredSize =
    item.type === "app"
      ? getAppWindowSize(item.app as WindowAppId)
      : isAboutMac
        ? getAboutMacWindowSize()
        : isWelcome
          ? getWelcomeWindowSize()
          : isCenteredNote || isEggLog
            ? getDocumentNoteWindowSize()
            : hasProjectModel
              ? getProjectModelWindowSize()
              : undefined;

  const windowOptions: WindowOpenOptions | undefined = isAboutMac || isWelcome
    ? { resizable: false, windowVariant: "default" }
    : isCenteredNote
      ? { resizable: false, windowVariant: "note" }
      : isEggLog
        ? { resizable: true, windowVariant: "note" }
        : item.type === "app" && item.app === "scrapbook"
          ? { resizable: false, windowVariant: "plain" }
          : isDeskAccessory
            ? { resizable: false }
            : undefined;

  return { preferredSize, windowOptions };
};
