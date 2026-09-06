import type { FileSystemItem } from "../../store/useFileSystem";
import { resolveFileSystemItem } from "../../store/fileSystem/resolveItem";
import type { FinderIconType } from "./FinderIcon";

export const getFinderIconType = (
  item: FileSystemItem,
  items: Record<string, FileSystemItem> = {},
): FinderIconType => {
  const resolved =
    item.type === "alias" ? resolveFileSystemItem(items, item) : item;

  if (resolved.type === "app") {
    return resolved.savedIconId
      ? "saved-icon"
      : (`app-${resolved.id}` as FinderIconType);
  }

  if (resolved.type === "file") {
    const haystack = `${resolved.fileUrl ?? ""} ${resolved.name}`;
    if (haystack.match(/\.(mp3|ogg|wav|m4a)$/i)) return "file-audio";
    if (haystack.match(/\.(mp4|webm|mov)$/i)) return "file-video";
    if (haystack.match(/\.(png|jpe?g|gif|webp|bmp)$/i)) return "file-image";
    return "file";
  }

  if (resolved.type === "link") return resolved.icon;
  if (resolved.id === "timeMachineHd") return "disk-time-machine";
  if (resolved.type === "system") return "disk";
  if (resolved.id === "trash") {
    const trash = items.trash;
    const count =
      trash?.type === "folder" ? trash.children.length : 0;
    return count > 0 ? "trash" : "trash-empty";
  }
  return "folder";
};
