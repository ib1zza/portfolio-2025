import { beforeEach, describe, expect, it, vi } from "vitest";

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  configurable: true,
});

vi.mock("../../utils/storage", async () => {
  const actual = await vi.importActual<typeof import("../../utils/storage")>(
    "../../utils/storage",
  );
  return actual;
});

import { MAX_SCRAPBOOK_CLIPS } from "./scrapbookImage";
import { useScrapbook } from "./useScrapbook";

describe("useScrapbook", () => {
  beforeEach(() => {
    localStorageMock.clear();
    useScrapbook.setState({ clips: [], index: 0 });
  });

  it("appends clips and keeps the newest page selected", () => {
    useScrapbook.getState().addClip({
      name: "one.png",
      dataUrl: "data:image/png;base64,a",
    });
    useScrapbook.getState().addClip({
      name: "two.png",
      dataUrl: "data:image/png;base64,b",
    });

    const state = useScrapbook.getState();
    expect(state.clips.map((clip) => clip.name)).toEqual(["one.png", "two.png"]);
    expect(state.index).toBe(1);
  });

  it("evicts the oldest clip after the page cap", () => {
    for (let page = 0; page < MAX_SCRAPBOOK_CLIPS + 2; page += 1) {
      useScrapbook.getState().addClip({
        name: `clip-${page}.png`,
        dataUrl: `data:image/png;base64,${page}`,
      });
    }

    const state = useScrapbook.getState();
    expect(state.clips).toHaveLength(MAX_SCRAPBOOK_CLIPS);
    expect(state.clips[0].name).toBe("clip-2.png");
    expect(state.clips.at(-1)?.name).toBe(
      `clip-${MAX_SCRAPBOOK_CLIPS + 1}.png`,
    );
  });

  it("cuts the current page and selects a neighbor", () => {
    useScrapbook.getState().addClip({
      name: "keep.png",
      dataUrl: "data:image/png;base64,a",
    });
    useScrapbook.getState().addClip({
      name: "cut.png",
      dataUrl: "data:image/png;base64,b",
    });

    const removed = useScrapbook.getState().removeCurrent();
    expect(removed?.name).toBe("cut.png");
    expect(useScrapbook.getState().clips).toHaveLength(1);
    expect(useScrapbook.getState().index).toBe(0);
  });
});
