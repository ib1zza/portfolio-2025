import { describe, expect, it } from "vitest";

import type { FileSystemItem } from "../store/useFileSystem";
import {
  getItemWindowOpenConfig,
  resolveFileSystemItem,
} from "./resolveItem";

const items: Record<string, FileSystemItem> = {
  ditherStudio: {
    id: "ditherStudio",
    name: "Dither Studio",
    type: "app",
    parentId: "applications",
    app: "dither-studio",
  },
  alias: {
    id: "alias-ditherStudio",
    name: "Dither Studio",
    type: "alias",
    parentId: "root",
    targetId: "ditherStudio",
  },
};

describe("resolveFileSystemItem", () => {
  it("returns the alias target", () => {
    expect(resolveFileSystemItem(items, items.alias).id).toBe("ditherStudio");
  });

  it("returns the item when it is not an alias", () => {
    expect(resolveFileSystemItem(items, items.ditherStudio).id).toBe(
      "ditherStudio",
    );
  });

  it("returns the alias when the target is missing", () => {
    const dangling: FileSystemItem = {
      id: "alias-missing",
      name: "Missing",
      type: "alias",
      parentId: "root",
      targetId: "nope",
    };

    expect(resolveFileSystemItem(items, dangling)).toBe(dangling);
  });
});

describe("getItemWindowOpenConfig", () => {
  it("returns an app window size for dither studio", () => {
    const config = getItemWindowOpenConfig(items.ditherStudio);
    expect(config.preferredSize).toEqual(
      expect.objectContaining({ width: expect.any(Number) }),
    );
  });

  it("makes Puzzle a non-resizable desk accessory", () => {
    const puzzle: FileSystemItem = {
      id: "puzzle",
      name: "Puzzle",
      type: "app",
      parentId: "applications",
      app: "puzzle",
    };

    expect(getItemWindowOpenConfig(puzzle).windowOptions).toEqual({
      resizable: false,
    });
  });

  it("makes Scrapbook a non-resizable desk accessory", () => {
    const scrapbook: FileSystemItem = {
      id: "scrapbook",
      name: "Scrapbook",
      type: "app",
      parentId: "applications",
      app: "scrapbook",
    };

    expect(getItemWindowOpenConfig(scrapbook).windowOptions).toEqual({
      resizable: false,
      windowVariant: "plain",
    });
  });

  it("makes About This Macintosh a non-resizable plain window", () => {
    const aboutMac: FileSystemItem = {
      id: "aboutThisMacintosh",
      name: "About This Macintosh",
      type: "file",
      parentId: "systemFolder",
      documentStyle: "about-macintosh",
    };

    expect(getItemWindowOpenConfig(aboutMac).windowOptions).toEqual({
      resizable: false,
      windowVariant: "plain",
    });
  });
});
