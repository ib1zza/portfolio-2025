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

  it("keeps a second tab's additions when saving and cutting", () => {
    const key = "portfolio-2025-scrapbook";
    const first = useScrapbook.getState().addClip({ name: "one", dataUrl: "data:a" });
    const remote = { ...first, id: "remote", name: "two" };
    localStorageMock.setItem(key, JSON.stringify({ version: 2, data: [first, remote] }));

    const third = useScrapbook.getState().addClip({ name: "three", dataUrl: "data:c" });
    expect(useScrapbook.getState().clips).toEqual([first, remote, third]);
    localStorageMock.setItem(key, JSON.stringify({ version: 2, data: [remote, third] }));
    useScrapbook.getState().removeCurrent();
    expect(useScrapbook.getState().clips).toEqual([remote]);
    expect(JSON.parse(localStorageMock.getItem(key)!).data).toEqual([remote]);
  });

  it("checks a disk duplicate against fresh storage without deduplicating other sources", () => {
    const key = "portfolio-2025-scrapbook";
    const picture = { name: "fern.png", dataUrl: "data:image/png;base64,abc" };
    const otherTab = { ...picture, id: "other-tab", createdAt: 123 };
    localStorageMock.setItem(key, JSON.stringify({ version: 2, data: [otherTab] }));
    const { addClip } = useScrapbook.getState();
    expect(addClip(picture, { requireSave: true, skipDuplicate: true })).toEqual(otherTab);
    expect(useScrapbook.getState().clips).toEqual([otherTab]);
    expect(JSON.parse(localStorageMock.getItem(key)!).data).toEqual([otherTab]);
    addClip(picture, { requireSave: true });
    expect(useScrapbook.getState().clips).toHaveLength(2);
  });

  it("refreshes the selected clip by id across tabs and after history restoration", () => {
    const key = "portfolio-2025-scrapbook";
    const selected = useScrapbook.getState().addClip({ name: "one", dataUrl: "data:a" });
    const remote = { ...selected, id: "remote", name: "two" };
    localStorageMock.setItem(key, JSON.stringify({ version: 2, data: [remote, selected] }));
    window.dispatchEvent(new StorageEvent("storage", { key }));
    expect(useScrapbook.getState().index).toBe(1);

    localStorageMock.setItem(key, JSON.stringify({ version: 2, data: [remote] }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(useScrapbook.getState().index).toBe(0);
    expect(useScrapbook.getState().clips).toEqual([remote]);
  });

  it("leaves space for a retry when a required save fails", () => {
    const clip = { name: "retry.png", dataUrl: "data:image/png;base64,test" };
    localStorageMock.setItem.mockImplementationOnce(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const save = () => useScrapbook.getState().addClip(clip, { requireSave: true });
    expect(save).toThrow("Full");
    expect(useScrapbook.getState().clips).toEqual([]);
    const saved = save();
    expect(useScrapbook.getState().clips).toEqual([saved]);
  });

  it("keeps a temporary clip when storage recovers and another app saves", () => {
    const add = (name: string) => useScrapbook.getState().addClip({ name, dataUrl: "data:a" });
    const first = add("first");
    localStorageMock.setItem.mockImplementationOnce(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const temporary = add("temporary");
    const last = add("last");
    expect(useScrapbook.getState().clips).toEqual([first, temporary, last]);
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
