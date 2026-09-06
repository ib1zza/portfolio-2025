import { describe, expect, it } from "vitest";

import type { FileSystemItem } from "../store/useFileSystem";
import { getMediaDropKindForItem, getWindowDropAccept, findDropTargetWindowId } from "./finderDrop";

describe("getMediaDropKindForItem", () => {
  it("detects images from fileUrl", () => {
    const item: FileSystemItem = {
      id: "photo",
      name: "8.png",
      type: "file",
      parentId: "mediaPhoto",
      content: "",
      fileUrl: "media/photo/8.png",
    };

    expect(getMediaDropKindForItem(item)).toBe("image");
  });

  it("detects audio from fileUrl", () => {
    const item: FileSystemItem = {
      id: "song",
      name: "hellrunner.mp3",
      type: "file",
      parentId: "mediaMusic",
      content: "",
      fileUrl: "media/music/hellrunner.mp3",
    };

    expect(getMediaDropKindForItem(item)).toBe("audio");
  });

  it("detects video from fileUrl", () => {
    const item: FileSystemItem = {
      id: "clip",
      name: "cliff.mp4",
      type: "file",
      parentId: "mediaVideo",
      content: "",
      fileUrl: "media/video/cliff.mp4",
    };

    expect(getMediaDropKindForItem(item)).toBe("video");
  });

  it("returns null for readme files", () => {
    const item: FileSystemItem = {
      id: "readme",
      name: "Readme",
      type: "file",
      parentId: "about",
      content: "hello",
    };

    expect(getMediaDropKindForItem(item)).toBeNull();
  });
});

describe("getWindowDropAccept", () => {
  it("accepts images in Dither Studio", () => {
    const item: FileSystemItem = {
      id: "ditherStudio",
      name: "Dither Studio",
      type: "app",
      parentId: "applications",
      app: "dither-studio",
    };

    expect(getWindowDropAccept(item)).toBe("image");
  });

  it("accepts audio in Audio Player", () => {
    const item: FileSystemItem = {
      id: "audioPlayer",
      name: "Audio Player",
      type: "app",
      parentId: "applications",
      app: "audio-player",
    };

    expect(getWindowDropAccept(item)).toBe("audio");
  });

  it("accepts images in Scrapbook", () => {
    const item: FileSystemItem = {
      id: "scrapbook",
      name: "Scrapbook",
      type: "app",
      parentId: "applications",
      app: "scrapbook",
    };

    expect(getWindowDropAccept(item)).toBe("image");
  });
});

describe("findDropTargetWindowId", () => {
  it("skips the dragged finder icon and returns the accepting window", () => {
    const finder = document.createElement("div");
    finder.dataset.finderItemId = "mediaPhoto8";

    const windowEl = document.createElement("div");
    windowEl.dataset.windowId = "ditherStudio";
    windowEl.dataset.dropAccept = "image";

    const previous = document.elementsFromPoint;
    document.elementsFromPoint = () => [finder, windowEl];

    try {
      expect(findDropTargetWindowId(24, 48, "image", "mediaPhoto8")).toBe(
        "ditherStudio",
      );
    } finally {
      document.elementsFromPoint = previous;
    }
  });
});

