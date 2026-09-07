import { create } from "zustand";

import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../utils/storage";

const STORAGE_KEY = "portfolio-2025-fullscreen";
const STORAGE_VERSION = 1;

export const isFullscreenActive = (): boolean => {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.fullscreenElement ||
      // @ts-expect-error WebKit prefix fallback for Safari/older browsers
      document.webkitFullscreenElement,
  );
};

export const requestFullscreenMode = async (): Promise<boolean> => {
  if (typeof document === "undefined") return false;
  const elem = document.documentElement;
  try {
    if (typeof elem.requestFullscreen === "function") {
      await elem.requestFullscreen();
      return true;
    }
    // @ts-expect-error WebKit prefix fallback
    if (typeof elem.webkitRequestFullscreen === "function") {
      // @ts-expect-error WebKit prefix fallback
      await elem.webkitRequestFullscreen();
      return true;
    }
  } catch (err) {
    console.warn("Unable to enter fullscreen mode:", err);
  }
  return false;
};

export const exitFullscreenMode = async (): Promise<boolean> => {
  if (typeof document === "undefined") return false;
  try {
    if (typeof document.exitFullscreen === "function") {
      await document.exitFullscreen();
      return true;
    }
    // @ts-expect-error WebKit prefix fallback
    if (typeof document.webkitExitFullscreen === "function") {
      // @ts-expect-error WebKit prefix fallback
      await document.webkitExitFullscreen();
      return true;
    }
  } catch (err) {
    console.warn("Unable to exit fullscreen mode:", err);
  }
  return false;
};

const readPreferred = () =>
  readVersionedStorage(
    STORAGE_KEY,
    STORAGE_VERSION,
    false,
    (stored) => (typeof stored === "boolean" ? stored : false),
  );

export interface FullscreenStore {
  isFullscreen: boolean;
  preferredFullscreen: boolean;
  setIsFullscreen: (isFullscreen: boolean) => void;
  setPreferredFullscreen: (preferred: boolean) => void;
  enterFullscreen: () => Promise<boolean>;
  exitFullscreen: () => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
}

export const useFullscreen = create<FullscreenStore>((set, get) => {
  if (typeof document !== "undefined") {
    const handleFullscreenChange = () => {
      const active = isFullscreenActive();
      set({ isFullscreen: active });
      if (!active) {
        writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, false);
        set({ preferredFullscreen: false });
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);
  }

  return {
    isFullscreen: isFullscreenActive(),
    preferredFullscreen: readPreferred(),
    setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
    setPreferredFullscreen: (preferredFullscreen) => {
      writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, preferredFullscreen);
      set({ preferredFullscreen });
    },
    enterFullscreen: async () => {
      const success = await requestFullscreenMode();
      const active = isFullscreenActive();
      if (success || active) {
        get().setPreferredFullscreen(true);
        set({ isFullscreen: true });
        return true;
      }
      get().setPreferredFullscreen(false);
      set({ isFullscreen: false });
      return false;
    },
    exitFullscreen: async () => {
      const success = await exitFullscreenMode();
      get().setPreferredFullscreen(false);
      set({ isFullscreen: false });
      return success;
    },
    toggleFullscreen: async () => {
      if (isFullscreenActive()) {
        return get().exitFullscreen();
      }
      return get().enterFullscreen();
    },
  };
});
