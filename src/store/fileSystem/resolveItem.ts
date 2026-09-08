import {
  getAboutMacWindowSize,
  getAppWindowSize,
  getDocumentNoteWindowSize,
  getProjectModelWindowSize,
  getWelcomeWindowSize,
  type WindowAppId,
} from "../../constants/windowLayout";
import type { FileItem, FileSystemItem } from "./types";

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

export interface WindowOpenOptions {
  resizable?: boolean;
  windowVariant?: "default" | "hypercard" | "note" | "plain";
}

export interface WindowOpenConfig {
  preferredSize?: { width: number; height: number };
  windowOptions?: WindowOpenOptions;
}

const DESK_ACCESSORY_APPS = new Set<WindowAppId>([
  "chooser",
  "puzzle",
  "scrapbook",
  "sound",
]);

const hasProjectModelBlock = (content: unknown): boolean =>
  Array.isArray(content) &&
  content.some(
    (block) =>
      Boolean(block) &&
      typeof block === "object" &&
      "type" in block &&
      block.type === "projectModel",
  );

const getAppWindowConfig = (app: WindowAppId): WindowOpenConfig => {
  const preferredSize = getAppWindowSize(app);

  if (app === "scrapbook") {
    return {
      preferredSize,
      windowOptions: { resizable: false, windowVariant: "plain" },
    };
  }

  if (DESK_ACCESSORY_APPS.has(app)) {
    return {
      preferredSize,
      windowOptions: { resizable: false },
    };
  }

  return { preferredSize };
};

const getFileWindowConfig = (file: FileItem): WindowOpenConfig => {
  switch (file.documentStyle) {
    case "about-macintosh":
      return {
        preferredSize: getAboutMacWindowSize(),
        windowOptions: { resizable: false, windowVariant: "plain" },
      };

    case "welcome":
      return {
        preferredSize: getWelcomeWindowSize(),
        windowOptions: { resizable: false, windowVariant: "plain" },
      };

    case "centered-note":
      return {
        preferredSize: getDocumentNoteWindowSize(),
        windowOptions: { resizable: false, windowVariant: "note" },
      };

    case "easter-eggs-log":
      return {
        preferredSize: getDocumentNoteWindowSize(),
        windowOptions: { resizable: true, windowVariant: "note" },
      };

    default:
      break;
  }

  if (hasProjectModelBlock(file.content)) {
    return {
      preferredSize: getProjectModelWindowSize(),
    };
  }

  return {};
};

export const getItemWindowOpenConfig = (
  item: FileSystemItem,
): WindowOpenConfig => {
  if (item.type === "app") {
    return getAppWindowConfig(item.app as WindowAppId);
  }

  if (item.type === "file") {
    return getFileWindowConfig(item);
  }

  return {};
};
