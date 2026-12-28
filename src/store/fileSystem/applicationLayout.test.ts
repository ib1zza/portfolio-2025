import { afterEach, expect, it, vi } from "vitest";
import { getCleanWindowPosition } from "./layout";
import { STORAGE_KEY, STORAGE_VERSION } from "./storage";
import type { Position } from "./types";

const firstApps = ["finderHeights", "iconPainter", "printLab", "clockwork", "ditherStudio"];

async function openProfile(itemPositions?: Record<string, Position>) {
  vi.resetModules();
  if (itemPositions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      state: { itemPositions, trashedItemIds: [] },
    }));
  }
  const { useFileSystem } = await import("./useFileSystem");
  return useFileSystem;
}

afterEach(async () => {
  const { clearPendingStorageWrites } = await import("../../utils/storage");
  clearPendingStorageWrites();
  localStorage.clear();
});

it("opens a fresh Applications folder in the featured order", async () => {
  const store = await openProfile();
  const apps = store.getState().getChildren("applications");
  expect(apps.slice(0, 5).map((app) => app.id)).toEqual(firstApps);
  expect(new Set(apps.map((app) => app.id)).size).toBe(apps.length);
});

it("restores manual positions and returns to the featured order on Clean Up", async () => {
  const firstSlot = getCleanWindowPosition(0);
  const manual = { x: 41, y: 205 };
  const savedPainter = { x: firstSlot.x + 1, y: firstSlot.y };
  const store = await openProfile({ iconPainter: savedPainter, ditherStudio: manual });
  expect(store.getState().items.iconPainter.position).toEqual(savedPainter);
  expect(store.getState().items.ditherStudio.position).toEqual(manual);
  expect(store.getState().items.finderHeights.position).toEqual(getCleanWindowPosition(1));

  store.getState().cleanUpChildren("applications");
  firstApps.forEach((id, index) => {
    expect(store.getState().items[id].position).toEqual(getCleanWindowPosition(index));
  });
});
