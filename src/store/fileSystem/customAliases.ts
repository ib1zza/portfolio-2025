import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";

const CUSTOM_ALIASES_STORAGE_KEY = "portfolio-2025-custom-aliases";
const CUSTOM_ALIASES_STORAGE_VERSION = 1;

const DELETED_DEFAULT_ALIASES_STORAGE_KEY = "portfolio-2025-deleted-default-aliases";
const DELETED_DEFAULT_ALIASES_STORAGE_VERSION = 1;

export interface CustomAliasRecord {
  id: string;
  name: string;
  targetId: string;
  createdAt: number;
}

const normalizeCustomAliasRecord = (value: unknown): CustomAliasRecord | null => {
  if (!value || typeof value !== "object") return null;

  const record = value as Partial<CustomAliasRecord>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.targetId !== "string"
  ) {
    return null;
  }

  return {
    id: record.id,
    name: record.name,
    targetId: record.targetId,
    createdAt: Number(record.createdAt ?? Date.now()),
  };
};

export const readCustomAliases = (): CustomAliasRecord[] =>
  readVersionedStorage<CustomAliasRecord[]>(
    CUSTOM_ALIASES_STORAGE_KEY,
    CUSTOM_ALIASES_STORAGE_VERSION,
    [],
    (stored) => {
      if (!Array.isArray(stored)) return [];
      return stored
        .map(normalizeCustomAliasRecord)
        .filter((record): record is CustomAliasRecord => Boolean(record));
    },
  );

export const writeCustomAliases = (aliases: CustomAliasRecord[]) => {
  writeVersionedStorage(
    CUSTOM_ALIASES_STORAGE_KEY,
    CUSTOM_ALIASES_STORAGE_VERSION,
    aliases,
  );
};

export const upsertCustomAlias = (record: CustomAliasRecord) => {
  const next = [
    ...readCustomAliases().filter((item) => item.id !== record.id),
    record,
  ];
  writeCustomAliases(next);
  return next;
};

export const deleteCustomAlias = (id: string) => {
  const next = readCustomAliases().filter((item) => item.id !== id);
  writeCustomAliases(next);
  return next;
};

// ─── Deleted default aliases ──────────────────────────────────────────────────

export const readDeletedDefaultAliases = (): string[] =>
  readVersionedStorage<string[]>(
    DELETED_DEFAULT_ALIASES_STORAGE_KEY,
    DELETED_DEFAULT_ALIASES_STORAGE_VERSION,
    [],
    (stored) => {
      if (!Array.isArray(stored)) return [];
      return stored.filter((item): item is string => typeof item === "string");
    },
  );

export const writeDeletedDefaultAliases = (ids: string[]) => {
  writeVersionedStorage(
    DELETED_DEFAULT_ALIASES_STORAGE_KEY,
    DELETED_DEFAULT_ALIASES_STORAGE_VERSION,
    ids,
  );
};

export const addDeletedDefaultAlias = (id: string) => {
  const current = readDeletedDefaultAliases();
  if (current.includes(id)) return current;
  const next = [...current, id];
  writeDeletedDefaultAliases(next);
  return next;
};

export const removeDeletedDefaultAlias = (id: string) => {
  const current = readDeletedDefaultAliases();
  const next = current.filter((item) => item !== id);
  writeDeletedDefaultAliases(next);
  return next;
};

export const clearDeletedDefaultAliases = () => {
  writeDeletedDefaultAliases([]);
};
