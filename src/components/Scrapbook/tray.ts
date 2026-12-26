import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";

export const STORAGE = "portfolio-2025-scrapbook-tray-v1";

export function readTray(clips: ScrapbookClip[]) {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? "null");
    if (Array.isArray(saved)) {
      return Array.from(
        new Set<string>(
          saved.filter(
            (id) => typeof id === "string" && clips.some((c) => c.id === id),
          ),
        ),
      );
    }
  } catch {
    // When storage is unavailable, the current session still has a usable tray.
  }
  return clips.map((clip) => clip.id);
}
