import type { WindowAppId } from "../../constants/windowLayout";
import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";

const STORAGE_KEY = "portfolio-2025-generated-files";
const STORAGE_VERSION = 1;
export const GENERATED_MEDIA_ID_PREFIX = "generated-file-";
export const MAX_GENERATED_FILES = 12;

export interface GeneratedFileRecord {
  id: string;
  name: string;
  parentId: string;
  fileUrl: string;
  openWithApp?: WindowAppId;
  createdAt: number;
}

export const isGeneratedMediaItemId = (id: string) =>
  id.startsWith(GENERATED_MEDIA_ID_PREFIX);

const normalizeRecord = (value: unknown): GeneratedFileRecord | null => {
  if (!value || typeof value !== "object") return null;

  const record = value as Partial<GeneratedFileRecord>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.parentId !== "string" ||
    typeof record.fileUrl !== "string"
  ) {
    return null;
  }

  return {
    id: record.id.startsWith(GENERATED_MEDIA_ID_PREFIX)
      ? record.id
      : `${GENERATED_MEDIA_ID_PREFIX}${record.id}`,
    name: record.name,
    parentId: record.parentId,
    fileUrl: record.fileUrl,
    openWithApp: record.openWithApp,
    createdAt: Number(record.createdAt ?? Date.now()),
  };
};

export const readGeneratedFiles = (): GeneratedFileRecord[] =>
  readVersionedStorage<GeneratedFileRecord[]>(
    STORAGE_KEY,
    STORAGE_VERSION,
    [],
    (stored) => {
      if (!Array.isArray(stored)) return [];
      return stored
        .map(normalizeRecord)
        .filter((record): record is GeneratedFileRecord => Boolean(record));
    },
  );

export const writeGeneratedFiles = (files: GeneratedFileRecord[]) => {
  writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, files);
};

export const upsertGeneratedFileRecord = (record: GeneratedFileRecord) => {
  const next = [
    record,
    ...readGeneratedFiles().filter((item) => item.id !== record.id),
  ]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_GENERATED_FILES);

  writeGeneratedFiles(next);
  return next;
};

export const deleteGeneratedFileRecord = (id: string) => {
  const next = readGeneratedFiles().filter((item) => item.id !== id);
  writeGeneratedFiles(next);
  return next;
};

export const setGeneratedFileParentId = (id: string, parentId: string) => {
  const existing = readGeneratedFiles().find((item) => item.id === id);
  if (!existing || existing.parentId === parentId) return existing ?? null;

  return upsertGeneratedFileRecord({ ...existing, parentId });
};

export const createGeneratedFileId = () =>
  `${GENERATED_MEDIA_ID_PREFIX}${crypto.randomUUID()}`;
