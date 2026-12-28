import { create } from "zustand";

import { readVersionedStorage } from "../../utils/storage";
import { getAssetPath } from "../../utils/assets";
import {
  MAX_SCRAPBOOK_CLIPS,
  rasterizeToClip,
} from "./scrapbookImage";
import { DESKTOP_FONTS_EMBED_CSS } from "../easter-eggs/exit-scene/fontEmbedCss";

const STORAGE_KEY = "portfolio-2025-scrapbook";
const STORAGE_VERSION = 2;

export interface ScrapbookClip {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

interface ClipOptions {
  requireSave?: boolean;
  skipDuplicate?: boolean;
}

interface ScrapbookStore {
  clips: ScrapbookClip[];
  index: number;
  addClip: (
    clip: Pick<ScrapbookClip, "name" | "dataUrl">,
    options?: ClipOptions,
  ) => ScrapbookClip;
  addFromSource: (
    source: HTMLCanvasElement | string,
    name: string,
    options?: ClipOptions,
  ) => Promise<ScrapbookClip>;
  removeCurrent: () => ScrapbookClip | null;
  clearCurrent: () => void;
  prev: () => void;
  next: () => void;
  setIndex: (index: number) => void;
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

const DEFAULT_MEMO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <style>
      ${DESKTOP_FONTS_EMBED_CSS}
      text {
        -webkit-font-smoothing: none;
        -moz-osx-font-smoothing: none;
        text-rendering: geometricPrecision;
      }
    </style>
  </defs>
  <rect width="512" height="512" fill="#ffffff" />
  <g transform="translate(0, 94.316) scale(1.34736842)">
    <rect width="380" height="240" fill="#ffffff" />
    <rect x="3" y="3" width="374" height="234" fill="#ffffff" stroke="#000000" stroke-width="2" />
    <rect x="7" y="7" width="366" height="226" fill="none" stroke="#000000" stroke-width="1" />
    <rect x="11" y="11" width="358" height="26" fill="#000000" />
    <text x="190" y="28" fill="#ffffff" font-family="'ChiKareGo2', Arial, sans-serif" font-size="13" text-anchor="middle" letter-spacing="1">SCSI SERVICE MEMO #1988</text>
    <g transform="translate(20, 44) scale(1.25)">
      <path d="M1 1H28V2H29V3H30V4H31V5V31H1V1Z" fill="white" />
      <path fill-rule="evenodd" clip-rule="evenodd" d="M5 14H27V15H5V14ZM27 15V31H28V15H27Z" fill="black" />
      <path d="M5 15V31H4V15H5Z" fill="black" />
      <path d="M28 0H1V1H0V31H1V32H31V31H32V4H31V31H1V1H28V0Z" fill="black" />
      <path d="M29 1H28V2H29V3H30V4H31V3H30V2H29V1Z" fill="black" />
      <path d="M7 1H6V11H7V12H23V11H24V1H23V11H7V1Z" fill="black" />
      <path d="M17 2H20V3H17V2Z" fill="#3F3F3F" />
      <path d="M17 9H16V3H17V9Z" fill="#3F3F3F" />
      <path d="M20 9V10H17V9H20Z" fill="#3F3F3F" />
      <path d="M20 9H21V3H20V9Z" fill="#3F3F3F" />
    </g>
    <text x="70" y="58" fill="#000000" font-family="'ChiKareGo2', Arial, sans-serif" font-size="12">SUBJECT: Offline Archive Volumes</text>
    <text x="70" y="74" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="12">Target: Time Machine HD (SCSI ID 3)</text>
    <line x1="16" y1="92" x2="364" y2="92" stroke="#000000" stroke-dasharray="3,3" stroke-width="1" />
    <text x="22" y="114" fill="#000000" font-family="'ChiKareGo2', Arial, sans-serif" font-size="12">If archive volume fails to mount on startup:</text>
    <text x="22" y="134" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="12">1. Click empty Desktop background (no windows).</text>
    <text x="22" y="153" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="12">2. Hold [ Option / Alt ] key down.</text>
    <text x="22" y="172" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="12">3. Tap backdrop 5 times rapidly within 4 seconds.</text>
    <text x="22" y="193" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="12">Result: Bus will re-poll and mount Time Machine HD.</text>
    <line x1="16" y1="206" x2="364" y2="206" stroke="#000000" stroke-width="1" />
    <text x="190" y="223" fill="#000000" font-family="'FindersKeepers', Arial, sans-serif" font-size="11" text-anchor="middle">Apple Service Diagnostics • Confidential 1988</text>
  </g>
</svg>`;

export const DEFAULT_SCRAPBOOK_CLIPS: ScrapbookClip[] = [
  {
    id: "clip-scsi-memo-1988",
    name: "SCSI_Memo_1988.png",
    dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(DEFAULT_MEMO_SVG)}`,
    createdAt: 567993600000,
  },
];

// Older tools also support session-only clippings when storage is unavailable.
const sessionChanges = new Map<string, ScrapbookClip | null>();

const readClips = (fallback = DEFAULT_SCRAPBOOK_CLIPS): ScrapbookClip[] => {
  const saved = readVersionedStorage<unknown>(
    STORAGE_KEY,
    STORAGE_VERSION,
    fallback,
    (stored) => Array.isArray(stored) ? [DEFAULT_SCRAPBOOK_CLIPS[0], ...stored] : fallback,
  );
  if (!Array.isArray(saved)) return fallback;

  const clips = new Map<string, ScrapbookClip>();
  for (const value of saved) {
    const clip = normalizeClip(value);
    if (clip) clips.set(clip.id, clip);
  }
  for (const [id, clip] of sessionChanges) {
    if (clip) clips.set(id, clip);
    else clips.delete(id);
  }
  return [...clips.values()].slice(-MAX_SCRAPBOOK_CLIPS);
};

const persist = (clips: ScrapbookClip[], changed: ScrapbookClip, requireSave = false) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, data: clips }));
    sessionChanges.clear();
  } catch (error) {
    if (requireSave) throw error;
    sessionChanges.set(changed.id, clips.includes(changed) ? changed : null);
    for (const [id, clip] of sessionChanges) {
      if (clip && !clips.some((item) => item.id === id)) sessionChanges.delete(id);
    }
  }
};

const createClipId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `clip-${crypto.randomUUID()}`
    : `clip-${Date.now()}`;

const initialClips = readClips();
const printId = typeof window === "undefined"
  ? null
  : new URLSearchParams(window.location.search).get("print");

export const useScrapbook = create<ScrapbookStore>((set, get) => ({
  clips: initialClips,
  index: Math.max(0, initialClips.findIndex((clip) => clip.id === printId)),

  addClip: (clip, options) => {
    const latest = readClips(get().clips);
    if (options?.skipDuplicate) {
      const index = latest.findIndex(
        (item) => item.name === clip.name && item.dataUrl === clip.dataUrl,
      );
      if (index >= 0) {
        set({ clips: latest, index });
        return latest[index];
      }
    }
    if (options?.requireSave && latest.length >= MAX_SCRAPBOOK_CLIPS) {
      throw new Error("Scrapbook is full");
    }
    const nextClip: ScrapbookClip = {
      id: createClipId(),
      name: clip.name,
      dataUrl: clip.dataUrl,
      createdAt: Date.now(),
    };

    const clips = [...latest, nextClip].slice(-MAX_SCRAPBOOK_CLIPS);
    persist(clips, nextClip, options?.requireSave);
    set({ clips, index: clips.length - 1 });

    return nextClip;
  },

  addFromSource: async (source, name, options) => {
    const resolved =
      typeof source === "string" && !source.startsWith("data:")
        ? getAssetPath(source)
        : source;
    const dataUrl = await rasterizeToClip(resolved);
    const append = () => get().addClip({ name, dataUrl }, options);
    return navigator.locks
      ? navigator.locks.request(STORAGE_KEY, append)
      : append();
  },

  removeCurrent: () => {
    const { clips, index } = get();
    const current = clips[index];
    if (!current) return null;

    const nextClips = readClips(clips).filter((clip) => clip.id !== current.id);
    persist(nextClips, current);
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

  setIndex: (nextIndex: number) =>
    set((state) => ({
      index:
        state.clips.length === 0
          ? 0
          : Math.max(0, Math.min(state.clips.length - 1, Math.round(nextIndex))),
    })),
}));

const refreshClips = () => {
  const { clips, index } = useScrapbook.getState();
  const latest = readClips();
  const selected = latest.findIndex((clip) => clip.id === clips[index]?.id);
  useScrapbook.setState({
    clips: latest,
    index: selected >= 0 ? selected : Math.max(0, Math.min(index, latest.length - 1)),
  });
};

if (typeof window !== "undefined") {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) refreshClips();
  };
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) refreshClips();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
  import.meta.hot?.dispose(() => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  });
}

export const copyToScrapbook = (
  source: HTMLCanvasElement | string,
  name: string,
  options?: ClipOptions,
) => useScrapbook.getState().addFromSource(source, name, options);
