import { useMemo, useSyncExternalStore } from "react";

import type { ScrapbookClip } from "./useScrapbook";

export const STORAGE = "portfolio-2025-scrapbook-tray-v1";
let sessionOrder: string | null | undefined;

export function selectTray(
  clips: readonly ScrapbookClip[],
  order: readonly string[] | null,
): ScrapbookClip[] {
  const pictures = clips.filter((clip) => clip.id !== "clip-scsi-memo-1988");
  if (order === null) return pictures;

  const byId = new Map(pictures.map((clip) => [clip.id, clip]));
  const selected: ScrapbookClip[] = [];
  for (const id of new Set(order)) {
    const clip = byId.get(id);
    if (clip) selected.push(clip);
  }
  return selected;
}

function snapshot() {
  if (sessionOrder !== undefined) return sessionOrder;
  try {
    return localStorage.getItem(STORAGE);
  } catch {
    return null;
  }
}

function parseOrder(value: string | null): string[] | null {
  if (value === null) return null;
  try {
    const saved: unknown = JSON.parse(value);
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : null;
  } catch {
    return null;
  }
}

export function saveTray(order: string[] | null) {
  const value = order === null ? null : JSON.stringify(order);
  try {
    if (value === null) localStorage.removeItem(STORAGE);
    else localStorage.setItem(STORAGE, value);
    sessionOrder = undefined;
  } catch {
    sessionOrder = value;
  }
  window.dispatchEvent(new Event(STORAGE));
  return sessionOrder === undefined;
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE || event.key === null) notify();
  };
  window.addEventListener(STORAGE, notify);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", notify);
  return () => {
    window.removeEventListener(STORAGE, notify);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", notify);
  };
}

export function useTraySelection(clips: readonly ScrapbookClip[]) {
  const value = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => selectTray(clips, parseOrder(value)), [clips, value]);
}
