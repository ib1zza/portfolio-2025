import {
  DEFAULT_PHOTO_DITHER_SETTINGS,
  type DitherMode,
  type OutputSize,
  type PhotoDitherSettings,
} from "../../components/DitherStudio/ditherTypes";
import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";

const STORAGE_KEY = "portfolio-2025-photo-dither-settings";
const STORAGE_VERSION = 1;

const DITHER_MODES: readonly DitherMode[] = [
  "threshold",
  "bayer",
  "floyd",
  "atkinson",
];
const OUTPUT_SIZES: readonly OutputSize[] = ["32", "128", "256", "512"];

export const PHOTO_DITHER_CATALOG: Record<string, PhotoDitherSettings> = {
  "media/photo/8.png": {
    mode: "bayer",
    threshold: 124,
    contrast: 1,
    invert: false,
    outputSize: "256",
  },
  "media/photo/paul.jpg": {
    mode: "bayer",
    threshold: 140,
    contrast: 19,
    invert: false,
    outputSize: "256",
  },
  "media/photo/torretto.jpg": {
    mode: "atkinson",
    threshold: 101,
    contrast: 3,
    invert: false,
    outputSize: "512",
  },
};

type Listener = () => void;

let overrides = readOverrides();
const listeners = new Set<Listener>();

const notify = () => {
  listeners.forEach((listener) => listener());
};

export const isPhotoDitherSettings = (
  value: unknown,
): value is PhotoDitherSettings => {
  if (!value || typeof value !== "object") return false;

  const settings = value as Partial<PhotoDitherSettings>;
  return (
    DITHER_MODES.includes(settings.mode as DitherMode) &&
    typeof settings.threshold === "number" &&
    Number.isFinite(settings.threshold) &&
    typeof settings.contrast === "number" &&
    Number.isFinite(settings.contrast) &&
    typeof settings.invert === "boolean" &&
    OUTPUT_SIZES.includes(settings.outputSize as OutputSize)
  );
};

function readOverrides(): Record<string, PhotoDitherSettings> {
  return readVersionedStorage<Record<string, PhotoDitherSettings>>(
    STORAGE_KEY,
    STORAGE_VERSION,
    {},
    (stored) => {
      if (!stored || typeof stored !== "object") return {};
      return Object.fromEntries(
        Object.entries(stored as Record<string, unknown>).filter(([, value]) =>
          isPhotoDitherSettings(value),
        ),
      ) as Record<string, PhotoDitherSettings>;
    },
  );
}

export const getPhotoDitherOverrides = () => overrides;

export const subscribePhotoDitherOverrides = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const photoDitherKeys = (...candidates: Array<string | undefined>) =>
  candidates.filter((key): key is string => Boolean(key && key.trim()));

export const resolvePhotoDitherSettings = (
  keys: readonly string[],
): PhotoDitherSettings => {
  for (const key of keys) {
    const saved = overrides[key];
    if (saved) return saved;
  }

  for (const key of keys) {
    const catalog = PHOTO_DITHER_CATALOG[key];
    if (catalog) return catalog;
  }

  return DEFAULT_PHOTO_DITHER_SETTINGS;
};

export const savePhotoDitherOverride = (
  key: string,
  settings: PhotoDitherSettings,
) => {
  if (!key) return;

  overrides = { ...overrides, [key]: settings };
  writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, overrides, 0);
  notify();
};

export const clearPhotoDitherOverride = (key: string) => {
  if (!key || !(key in overrides)) return;

  const { [key]: _removed, ...rest } = overrides;
  overrides = rest;
  writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, overrides, 0);
  notify();
};

export const formatPhotoDitherSummary = (settings: PhotoDitherSettings) => {
  const parts = [
    settings.mode,
    `threshold ${settings.threshold}`,
    `contrast ${settings.contrast}`,
    `${settings.outputSize} px`,
  ];

  if (settings.invert) parts.push("invert");
  return parts.join(" · ");
};

export const formatPhotoDitherCatalogSnippet = (
  key: string,
  settings: PhotoDitherSettings,
) =>
  `  "${key}": {
    mode: "${settings.mode}",
    threshold: ${settings.threshold},
    contrast: ${settings.contrast},
    invert: ${settings.invert},
    outputSize: "${settings.outputSize}",
  },`;

export const resetPhotoDitherOverridesForTests = () => {
  overrides = {};
  writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, overrides, 0);
};
