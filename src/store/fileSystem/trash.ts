import { isGeneratedFileItemId } from "./initialItems";
import { isGeneratedMediaItemId } from "./generatedFiles";
import type { FileSystemItem } from "./types";

export const canTrashItem = (item: FileSystemItem | undefined): boolean => {
  if (!item || item.id === "trash") return false;

  if (item.type === "alias") return true;
  if (item.type === "app" && item.savedIconId) return true;
  if (isGeneratedFileItemId(item.id) || isGeneratedMediaItemId(item.id)) {
    return true;
  }

  return false;
};

export const formatFinderItemCount = (count: number) =>
  `${count} item${count === 1 ? "" : "s"}`;
