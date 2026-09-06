import { create } from "zustand";

import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";
import { getAssetPath } from "../../utils/assets";
import {
  MAX_SCRAPBOOK_CLIPS,
  rasterizeToClip,
} from "./scrapbookImage";

const STORAGE_KEY = "portfolio-2025-scrapbook";
const STORAGE_VERSION = 1;

export interface ScrapbookClip {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

interface ScrapbookStore {
  clips: ScrapbookClip[];
  index: number;
  addClip: (clip: Pick<ScrapbookClip, "name" | "dataUrl">) => ScrapbookClip;
  addFromSource: (
    source: HTMLCanvasElement | string,
    name: string,
  ) => Promise<ScrapbookClip>;
  removeCurrent: () => ScrapbookClip | null;
  clearCurrent: () => void;
  prev: () => void;
  next: () => void;
}

const normalizeClip = (value: unknown): ScrapbookClip | null => {
  if (!value || typeof value !== "object") return null;

  const clip = value as Partial<ScrapbookClip>;
  if (
    typeof clip.id !== "string" ||
    typeof clip.name !== "string" ||
    typeof clip.dataUrl !== "string"
  ) {
    return null;
  }

  return {
    id: clip.id,
    name: clip.name,
    dataUrl: clip.dataUrl,
    createdAt: Number(clip.createdAt ?? Date.now()),
  };
};

const readClips = (): ScrapbookClip[] =>
  readVersionedStorage<ScrapbookClip[]>(
    STORAGE_KEY,
    STORAGE_VERSION,
    [],
    (stored) => {
      if (!Array.isArray(stored)) return [];
      return stored
        .map(normalizeClip)
        .filter((clip): clip is ScrapbookClip => Boolean(clip))
        .slice(-MAX_SCRAPBOOK_CLIPS);
    },
  );

const persist = (clips: ScrapbookClip[]) => {
  writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, clips);
};

const createClipId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `clip-${crypto.randomUUID()}`
    : `clip-${Date.now()}`;

export const useScrapbook = create<ScrapbookStore>((set, get) => ({
  clips: readClips(),
  index: Math.max(0, readClips().length - 1),

  addClip: (clip) => {
    const nextClip: ScrapbookClip = {
      id: createClipId(),
      name: clip.name,
      dataUrl: clip.dataUrl,
      createdAt: Date.now(),
    };

    set((state) => {
      const clips = [...state.clips, nextClip].slice(-MAX_SCRAPBOOK_CLIPS);
      persist(clips);
      return { clips, index: clips.length - 1 };
    });

    return nextClip;
  },

  addFromSource: async (source, name) => {
    const resolved =
      typeof source === "string" && !source.startsWith("data:")
        ? getAssetPath(source)
        : source;
    const dataUrl = await rasterizeToClip(resolved);
    return get().addClip({ name, dataUrl });
  },

  removeCurrent: () => {
    const { clips, index } = get();
    const current = clips[index];
    if (!current) return null;

    const nextClips = clips.filter((clip) => clip.id !== current.id);
    persist(nextClips);
    set({
      clips: nextClips,
      index: Math.max(0, Math.min(index, nextClips.length - 1)),
    });
    return current;
  },

  clearCurrent: () => {
    get().removeCurrent();
  },

  prev: () =>
    set((state) => ({
      index: state.clips.length === 0 ? 0 : Math.max(0, state.index - 1),
    })),

  next: () =>
    set((state) => ({
      index:
        state.clips.length === 0
          ? 0
          : Math.min(state.clips.length - 1, state.index + 1),
    })),
}));

export const copyToScrapbook = (
  source: HTMLCanvasElement | string,
  name: string,
) => useScrapbook.getState().addFromSource(source, name);
