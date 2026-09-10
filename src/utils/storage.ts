import type { StateStorage } from "zustand/middleware";

interface VersionedStorage<T> {
  data: T;
  version: number;
}

const pendingWrites = new Map<
  string,
  {
    timeoutId: ReturnType<typeof setTimeout>;
    value: string;
  }
>();
let hasFlushListener = false;

const flush = (name: string) => {
  const pending = pendingWrites.get(name);
  if (!pending) return;

  const clearTimer =
    typeof window !== "undefined" && typeof window.clearTimeout === "function"
      ? window.clearTimeout.bind(window)
      : clearTimeout;
  clearTimer(pending.timeoutId);

  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(name, pending.value);
    } catch {
      // Ignore
    }
  }
  pendingWrites.delete(name);
};

export const flushPendingStorageWrites = () => {
  Array.from(pendingWrites.keys()).forEach(flush);
};

export const clearPendingStorageWrites = () => {
  const clearTimer =
    typeof window !== "undefined" && typeof window.clearTimeout === "function"
      ? window.clearTimeout.bind(window)
      : clearTimeout;

  for (const [, pending] of pendingWrites) {
    clearTimer(pending.timeoutId);
  }
  pendingWrites.clear();
};

const ensureStorageFlushListener = () => {
  if (
    hasFlushListener ||
    typeof window === "undefined" ||
    typeof window.addEventListener !== "function"
  ) {
    return;
  }

  window.addEventListener("beforeunload", () => {
    Array.from(pendingWrites.keys()).forEach(flush);
  });
  hasFlushListener = true;
};

const scheduleLocalStorageWrite = (name: string, value: string, delay: number) => {
  ensureStorageFlushListener();

  const current = pendingWrites.get(name);
  if (current) {
    current.value = value;
    return;
  }

  const setTimer =
    typeof window !== "undefined" && typeof window.setTimeout === "function"
      ? window.setTimeout.bind(window)
      : setTimeout;

  const timeoutId = setTimer(() => {
    const pending = pendingWrites.get(name);
    if (pending) {
      if (typeof window !== "undefined" && window.localStorage) {
        try {
          window.localStorage.setItem(name, pending.value);
        } catch {
          // Ignore
        }
      }
    }
    pendingWrites.delete(name);
  }, delay);

  if (typeof (timeoutId as unknown as { unref?: () => void })?.unref === "function") {
    (timeoutId as unknown as { unref: () => void }).unref();
  }

  pendingWrites.set(name, { timeoutId, value });
};

export const createThrottledLocalStorage = (delay = 250): StateStorage => {
  ensureStorageFlushListener();

  return {
    getItem: (name) => {
      flush(name);
      if (typeof window === "undefined" || !window.localStorage) return null;
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    removeItem: (name) => {
      flush(name);
      if (typeof window === "undefined" || !window.localStorage) return;
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore
      }
    },
    setItem: (name, value) => {
      scheduleLocalStorageWrite(name, value, delay);
    },
  };
};

export const readVersionedStorage = <T>(
  key: string,
  version: number,
  fallback: T,
  migrate?: (stored: unknown) => T,
) => {
  if (typeof window === "undefined") return fallback;

  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return fallback;

    const parsed = JSON.parse(stored) as VersionedStorage<T> | unknown;

    if (
      parsed &&
      typeof parsed === "object" &&
      "version" in parsed &&
      "data" in parsed &&
      (parsed as VersionedStorage<T>).version === version
    ) {
      return (parsed as VersionedStorage<T>).data;
    }

    return migrate?.(parsed) ?? fallback;
  } catch {
    return fallback;
  }
};

export const writeVersionedStorage = <T>(
  key: string,
  version: number,
  data: T,
  delay = 250,
) => {
  if (typeof window === "undefined") return;

  const value = JSON.stringify({ version, data });
  scheduleLocalStorageWrite(key, value, delay);
};
