import { describe, expect, it } from "vitest";

import { canTrashItem, formatFinderItemCount } from "./trash";
import type { FileSystemItem } from "./types";

describe("canTrashItem", () => {
  it("allows saved Icon Painter icons", () => {
    const item: FileSystemItem = {
      id: "saved-icon-1",
      name: "Icon",
      type: "app",
      parentId: "root",
      app: "icon-painter",
      savedIconId: "1",
    };

    expect(canTrashItem(item)).toBe(true);
  });

  it("allows aliases", () => {
    const item: FileSystemItem = {
      id: "alias-puzzle",
      name: "Puzzle",
      type: "alias",
      parentId: "root",
      targetId: "puzzle",
    };

    expect(canTrashItem(item)).toBe(true);
  });

  it("allows generated media files", () => {
    const item: FileSystemItem = {
      id: "generated-file-1",
      name: "dither.png",
      type: "file",
      parentId: "root",
      content: "",
    };

    expect(canTrashItem(item)).toBe(true);
  });

  it("rejects system folders and the trash itself", () => {
    expect(
      canTrashItem({
        id: "trash",
        name: "Trash",
        type: "folder",
        parentId: "root",
        children: [],
      }),
    ).toBe(false);
    expect(
      canTrashItem({
        id: "about",
        name: "About Me",
        type: "folder",
        parentId: "root",
        children: [],
      }),
    ).toBe(false);
  });
});

describe("formatFinderItemCount", () => {
  it("pluralizes item counts", () => {
    expect(formatFinderItemCount(0)).toBe("0 items");
    expect(formatFinderItemCount(1)).toBe("1 item");
    expect(formatFinderItemCount(2)).toBe("2 items");
  });
});
