import type { Position } from "./types";
import { isAutoLayoutRootItemId } from "./layout";

export const STORAGE_KEY = "portfolio-2025-file-system";
export const STORAGE_VERSION = 5;

export const sanitizeStoredPositions = (
  itemPositions: Record<string, Position> = {},
  version = STORAGE_VERSION,
): Record<string, Position> => {
  if (version < 2) return {};

  return Object.fromEntries(
    Object.entries(itemPositions).filter(([id]) => !isAutoLayoutRootItemId(id)),
  );
};

export const sanitizeStoredTrashedItemIds = (
  trashedItemIds: unknown,
  version = STORAGE_VERSION,
): string[] => {
  if (version < 5 || !Array.isArray(trashedItemIds)) return [];

  return trashedItemIds.filter((id): id is string => typeof id === "string");
};

const readPersistedFileSystemState = () => {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const parsed = JSON.parse(stored);
    const version = typeof parsed.version === "number" ? parsed.version : 0;

    return { parsed, version };
  } catch {
    return null;
  }
};

export const readStoredPositions = (): Record<string, Position> => {
  const persisted = readPersistedFileSystemState();
  if (!persisted) return {};

  return sanitizeStoredPositions(
    persisted.parsed.state?.itemPositions ?? {},
    persisted.version,
  );
};

export const readStoredTrashedItemIds = (): string[] => {
  const persisted = readPersistedFileSystemState();
  if (!persisted) return [];

  return sanitizeStoredTrashedItemIds(
    persisted.parsed.state?.trashedItemIds,
    persisted.version,
  );
};
