import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createThrottledLocalStorage } from "../../utils/storage";
import {
  deleteSavedIcon,
  type SavedDesktopIcon,
} from "../../components/IconPainter/iconPainterDesktop";
import type { FileSystemItem, Position } from "./types";
import { getChildItems } from "./types";
import {
  isAutoLayoutRootItemId,
  getCleanPosition,
  recalculateRootPositions,
  ROOT_ALIAS_ITEM_IDS,
  ROOT_LAYOUT_ITEM_IDS,
} from "./layout";
import {
  isGeneratedFileItemId,
  getRootChildren,
  getExtraRootItemIds,
  createInitialItems,
  savedIconItemId,
} from "./initialItems";
import {
  deleteGeneratedFileRecord,
  isGeneratedMediaItemId,
  setGeneratedFileParentId,
  upsertGeneratedFileRecord,
  type GeneratedFileRecord,
} from "./generatedFiles";
import {
  addDeletedDefaultAlias,
  clearDeletedDefaultAliases,
  deleteCustomAlias,
  removeDeletedDefaultAlias,
  upsertCustomAlias,
} from "./customAliases";
import { canTrashItem } from "./trash";
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  sanitizeStoredPositions,
  sanitizeStoredTrashedItemIds,
  readStoredPositions,
  readStoredTrashedItemIds,
} from "./storage";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FileSystemStore {
  items: Record<string, FileSystemItem>;
  itemPositions: Record<string, Position>;
  trashedItemIds: string[];
  activeItemId: string | null;
  getChildren: (parentId: string | null) => FileSystemItem[];
  getItemById: (id: string) => FileSystemItem | undefined;
  setActive: (id: string) => void;
  removeActive: () => void;
  moveItem: (id: string, position: Position) => void;
  createApplicationAlias: (appId: string) => void;
  upsertSavedIconItem: (icon: SavedDesktopIcon) => void;
  deleteSavedIconItem: (id: string) => void;
  moveToTrash: (id: string) => void;
  restoreFromTrash: (id: string, position: Position) => void;
  emptyTrash: () => void;
  addExtraRootItem: (itemId: string) => void;
  addGeneratedFile: (record: GeneratedFileRecord) => void;
  deleteGeneratedFile: (id: string) => void;
  cleanUpChildren: (parentId: string | null) => void;
  resetLayout: () => void;
  syncStagePositions: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const shouldPersistItemPosition = (item: FileSystemItem) =>
  item.parentId !== "root" || !isAutoLayoutRootItemId(item.id);

/**
 * Shared helper: rebuild root.children and recalculate all root positions.
 */
const collectRootLists = (rootChildren: string[]) => ({
  generatedFileIds: rootChildren.filter(isGeneratedFileItemId),
  generatedMediaIds: rootChildren.filter(isGeneratedMediaItemId),
  extraItemIds: getExtraRootItemIds(rootChildren),
});

const applyRootUpdate = (
  items: Record<string, FileSystemItem>,
  itemPositions: Record<string, Position>,
  generatedFileIds: string[],
  extraItemIds: string[],
  generatedMediaIds: string[] = [],
): Record<string, FileSystemItem> => {
  const root = items.root;
  if (root?.type !== "folder") return items;

  const rawChildren = getRootChildren(
    generatedFileIds,
    extraItemIds,
    generatedMediaIds,
  );
  const children = rawChildren.filter(
    (childId) => items[childId] && items[childId].parentId === "root",
  );

  const baseItems = {
    ...items,
    root: {
      ...root,
      children,
    },
  };

  return recalculateRootPositions(baseItems, itemPositions);
};

const detachFromParent = (
  items: Record<string, FileSystemItem>,
  itemId: string,
  parentId?: string | null,
) => {
  const parent = parentId ? items[parentId] : undefined;
  if (parent?.type !== "folder" && parent?.type !== "system") return items;

  return {
    ...items,
    [parent.id]: {
      ...parent,
      children: parent.children.filter((childId) => childId !== itemId),
    },
  };
};

const addToFolderChildren = (
  items: Record<string, FileSystemItem>,
  folderId: string,
  itemId: string,
) => {
  const folder = items[folderId];
  if (folder?.type !== "folder" && folder?.type !== "system") return items;
  if (folder.children.includes(itemId)) return items;

  return {
    ...items,
    [folderId]: {
      ...folder,
      children: [...folder.children, itemId],
    },
  };
};

const syncGeneratedParent = (item: FileSystemItem, parentId: string) => {
  if (isGeneratedMediaItemId(item.id)) {
    setGeneratedFileParentId(item.id, parentId);
  }
};

// ─── Store ────────────────────────────────────────────────────────────────────

const storedPositions = readStoredPositions();
const storedTrashedItemIds = readStoredTrashedItemIds();

export const useFileSystem = create<FileSystemStore>()(
  persist(
    (set, get) => ({
      items: createInitialItems(storedPositions, storedTrashedItemIds),
      itemPositions: storedPositions,
      trashedItemIds: storedTrashedItemIds,
      activeItemId: null,

      getChildren: (parentId) => getChildItems(get().items, parentId),
      getItemById: (id) => get().items[id],

      setActive: (id) => {
        set((state) =>
          state.activeItemId === id ? state : { activeItemId: id },
        );
      },

      removeActive: () => {
        set((state) =>
          state.activeItemId === null ? state : { activeItemId: null },
        );
      },

      moveItem: (id, position) => {
        set((state) => {
          const item = state.items[id];
          if (!item) return state;
          if (
            item.position?.x === position.x &&
            item.position?.y === position.y
          ) {
            return state;
          }

          const shouldPersist = shouldPersistItemPosition(item);

          return {
            items: { ...state.items, [id]: { ...item, position } },
            itemPositions: shouldPersist
              ? { ...state.itemPositions, [id]: position }
              : (() => {
                  const next = { ...state.itemPositions };
                  delete next[id];
                  return next;
                })(),
          };
        });
      },

      createApplicationAlias: (appId) => {
        set((state) => {
          const target = state.items[appId];
          const root = state.items.root;
          if (!target || target.type !== "app" || root?.type !== "folder") {
            return state;
          }

          // Check if an alias for this target already exists on desktop
          const hasDesktopAlias = Object.values(state.items).some(
            (item) =>
              item.type === "alias" &&
              item.targetId === appId &&
              item.parentId === "root",
          );
          if (hasDesktopAlias) return state;

          const aliasId =
            appId === "portfolioAssistant"
              ? "alias-assistant"
              : appId === "ditherStudio"
                ? "alias-ditherStudio"
                : appId === "mikhailCv"
                  ? "alias-cv"
                  : `alias-${appId}`;

          let currentItems = state.items;
          const isTrashed =
            currentItems[aliasId]?.parentId === "trash" ||
            state.trashedItemIds.includes(aliasId);

          if (isTrashed) {
            currentItems = detachFromParent(currentItems, aliasId, "trash");
          }

          if (ROOT_ALIAS_ITEM_IDS.includes(aliasId)) {
            removeDeletedDefaultAlias(aliasId);
          } else {
            upsertCustomAlias({
              id: aliasId,
              name: target.name,
              targetId: target.id,
              createdAt: Date.now(),
            });
          }

          const aliasItem: FileSystemItem = {
            id: aliasId,
            name: target.name,
            type: "alias",
            parentId: "root",
            position: { x: 0, y: 0 },
            targetId: target.id,
          };

          const lists = collectRootLists(root.children);
          const extraItemIds =
            !ROOT_LAYOUT_ITEM_IDS.has(aliasId) &&
            !lists.extraItemIds.includes(aliasId)
              ? [...lists.extraItemIds, aliasId]
              : lists.extraItemIds;

          const baseItems: Record<string, FileSystemItem> = {
            ...currentItems,
            [aliasId]: aliasItem,
          };

          return {
            items: applyRootUpdate(
              baseItems,
              state.itemPositions,
              lists.generatedFileIds,
              extraItemIds,
              lists.generatedMediaIds,
            ),
            trashedItemIds: state.trashedItemIds.filter((id) => id !== aliasId),
            activeItemId: aliasId,
          };
        });
      },

      upsertSavedIconItem: (icon) => {
        set((state) => {
          const root = state.items.root;
          if (root?.type !== "folder") return state;

          const lists = collectRootLists(root.children);
          const itemId = savedIconItemId(icon.id);
          const generatedFileIds = lists.generatedFileIds.includes(itemId)
            ? lists.generatedFileIds
            : [...lists.generatedFileIds, itemId];
          const detached = detachFromParent(
            state.items,
            itemId,
            state.items[itemId]?.parentId,
          );

          const baseItems: Record<string, FileSystemItem> = {
            ...detached,
            [itemId]: {
              id: itemId,
              name: icon.name,
              type: "app",
              parentId: "root",
              position: { x: 0, y: 0 },
              app: "icon-painter",
              savedIconId: icon.id,
            },
          };

          return {
            items: applyRootUpdate(
              baseItems,
              state.itemPositions,
              generatedFileIds,
              lists.extraItemIds,
              lists.generatedMediaIds,
            ),
            trashedItemIds: state.trashedItemIds.filter(
              (trashedId) => trashedId !== itemId,
            ),
          };
        });
      },

      deleteSavedIconItem: (id) => {
        set((state) => {
          const item = state.items[id];
          const root = state.items.root;

          if (item?.type !== "app" || !item.savedIconId || root?.type !== "folder") {
            return state;
          }

          deleteSavedIcon(item.savedIconId);

          const nextItems = { ...state.items };
          const nextPositions = { ...state.itemPositions };
          delete nextItems[id];
          delete nextPositions[id];

          const lists = collectRootLists(root.children);
          const generatedFileIds = lists.generatedFileIds.filter(
            (childId) => childId !== id,
          );
          const afterDetach = detachFromParent(
            nextItems,
            id,
            item.parentId,
          );

          return {
            items: applyRootUpdate(
              afterDetach,
              nextPositions,
              generatedFileIds,
              lists.extraItemIds,
              lists.generatedMediaIds,
            ),
            itemPositions: nextPositions,
            trashedItemIds: state.trashedItemIds.filter(
              (trashedId) => trashedId !== id,
            ),
            activeItemId: state.activeItemId === id ? null : state.activeItemId,
          };
        });
      },

      moveToTrash: (id) => {
        set((state) => {
          const item = state.items[id];
          const trash = state.items.trash;
          if (
            !canTrashItem(item) ||
            !item ||
            item.parentId === "trash" ||
            trash?.type !== "folder"
          ) {
            return state;
          }

          syncGeneratedParent(item, "trash");

          let nextItems = detachFromParent(state.items, id, item.parentId);
          const itemWithoutPos = { ...item, parentId: "trash" as const };
          delete (itemWithoutPos as { position?: unknown }).position;
          nextItems = {
            ...nextItems,
            [id]: itemWithoutPos,
          };
          nextItems = addToFolderChildren(nextItems, "trash", id);

          const nextPositions = { ...state.itemPositions };
          delete nextPositions[id];

          const root = nextItems.root;
          if (root?.type !== "folder") {
            return {
              items: nextItems,
              itemPositions: nextPositions,
              trashedItemIds: state.trashedItemIds.includes(id)
                ? state.trashedItemIds
                : [...state.trashedItemIds, id],
            };
          }

          const lists = collectRootLists(root.children);

          return {
            items: applyRootUpdate(
              nextItems,
              nextPositions,
              lists.generatedFileIds.filter((childId) => childId !== id),
              lists.extraItemIds.filter((childId) => childId !== id),
              lists.generatedMediaIds.filter((childId) => childId !== id),
            ),
            itemPositions: nextPositions,
            trashedItemIds: state.trashedItemIds.includes(id)
              ? state.trashedItemIds
              : [...state.trashedItemIds, id],
            activeItemId: state.activeItemId === id ? null : state.activeItemId,
          };
        });
      },

      restoreFromTrash: (id, position) => {
        set((state) => {
          const item = state.items[id];
          const trash = state.items.trash;
          const root = state.items.root;
          if (
            !item ||
            item.parentId !== "trash" ||
            trash?.type !== "folder" ||
            root?.type !== "folder"
          ) {
            return state;
          }

          syncGeneratedParent(item, "root");

          let nextItems = detachFromParent(state.items, id, "trash");
          nextItems = {
            ...nextItems,
            [id]: { ...item, parentId: "root", position },
          };

          const lists = collectRootLists(root.children);
          const generatedFileIds = isGeneratedFileItemId(id)
            ? lists.generatedFileIds.includes(id)
              ? lists.generatedFileIds
              : [...lists.generatedFileIds, id]
            : lists.generatedFileIds;
          const generatedMediaIds = isGeneratedMediaItemId(id)
            ? lists.generatedMediaIds.includes(id)
              ? lists.generatedMediaIds
              : [...lists.generatedMediaIds, id]
            : lists.generatedMediaIds;
          const extraItemIds =
            !isGeneratedFileItemId(id) && !isGeneratedMediaItemId(id)
              ? lists.extraItemIds.includes(id)
                ? lists.extraItemIds
                : [...lists.extraItemIds, id]
              : lists.extraItemIds;

          const nextPositions = {
            ...state.itemPositions,
            [id]: position,
          };

          return {
            items: applyRootUpdate(
              nextItems,
              nextPositions,
              generatedFileIds,
              extraItemIds,
              generatedMediaIds,
            ),
            itemPositions: shouldPersistItemPosition({
              ...item,
              parentId: "root",
            })
              ? nextPositions
              : state.itemPositions,
            trashedItemIds: state.trashedItemIds.filter(
              (trashedId) => trashedId !== id,
            ),
          };
        });
      },

      emptyTrash: () => {
        set((state) => {
          const trash = state.items.trash;
          if (trash?.type !== "folder" || trash.children.length === 0) {
            return state;
          }

          const nextItems = { ...state.items };
          const nextPositions = { ...state.itemPositions };
          let activeItemId = state.activeItemId;

          for (const childId of trash.children) {
            const child = nextItems[childId];
            if (child?.type === "app" && child.savedIconId) {
              deleteSavedIcon(child.savedIconId);
            }
            if (isGeneratedMediaItemId(childId)) {
              deleteGeneratedFileRecord(childId);
            }
            if (child?.type === "alias") {
              deleteCustomAlias(childId);
              if (ROOT_ALIAS_ITEM_IDS.includes(childId)) {
                addDeletedDefaultAlias(childId);
              }
            }

            delete nextItems[childId];
            delete nextPositions[childId];
            if (activeItemId === childId) activeItemId = null;
          }

          nextItems.trash = { ...trash, children: [] };

          const root = nextItems.root;
          if (root?.type !== "folder") {
            return {
              items: nextItems,
              itemPositions: nextPositions,
              trashedItemIds: [],
              activeItemId,
            };
          }

          const lists = collectRootLists(root.children);

          return {
            items: applyRootUpdate(
              nextItems,
              nextPositions,
              lists.generatedFileIds,
              lists.extraItemIds,
              lists.generatedMediaIds,
            ),
            itemPositions: nextPositions,
            trashedItemIds: [],
            activeItemId,
          };
        });
      },

      addExtraRootItem: (itemId) => {
        set((state) => {
          const root = state.items.root;
          if (root?.type !== "folder" || root.children.includes(itemId)) {
            return state;
          }

          const existingItem = state.items[itemId];
          const baseItems: Record<string, FileSystemItem> = {
            ...state.items,
            ...(existingItem
              ? { [itemId]: { ...existingItem, position: { x: 0, y: 0 } } }
              : {}),
          };

          const lists = collectRootLists(root.children);
          const extraItemIds = [...lists.extraItemIds, itemId];

          return {
            items: applyRootUpdate(
              baseItems,
              state.itemPositions,
              lists.generatedFileIds,
              extraItemIds,
              lists.generatedMediaIds,
            ),
          };
        });
      },

      addGeneratedFile: (record) => {
        set((state) => {
          upsertGeneratedFileRecord(record);

          const parent = state.items[record.parentId];
          const nextItems: Record<string, FileSystemItem> = {
            ...state.items,
            [record.id]: {
              id: record.id,
              name: record.name,
              type: "file",
              parentId: record.parentId,
              content: "",
              fileUrl: record.fileUrl,
              openWithApp: record.openWithApp,
            },
          };

          if (parent?.type === "folder" || parent?.type === "system") {
            if (!parent.children.includes(record.id)) {
              nextItems[parent.id] = {
                ...parent,
                children: [...parent.children, record.id],
              };
            }
          }

          const root = nextItems.root;
          if (root?.type !== "folder") return { items: nextItems };

          const lists = collectRootLists(root.children);
          const generatedMediaIds =
            record.parentId === "root" &&
            !lists.generatedMediaIds.includes(record.id)
              ? [...lists.generatedMediaIds, record.id]
              : lists.generatedMediaIds;

          return {
            items: applyRootUpdate(
              nextItems,
              state.itemPositions,
              lists.generatedFileIds,
              lists.extraItemIds,
              generatedMediaIds,
            ),
          };
        });
      },

      deleteGeneratedFile: (id) => {
        set((state) => {
          const item = state.items[id];
          if (!item || !isGeneratedMediaItemId(id)) return state;

          deleteGeneratedFileRecord(id);

          const nextItems = { ...state.items };
          const nextPositions = { ...state.itemPositions };
          delete nextItems[id];
          delete nextPositions[id];

          const parent = item.parentId ? nextItems[item.parentId] : undefined;
          if (parent?.type === "folder" || parent?.type === "system") {
            nextItems[parent.id] = {
              ...parent,
              children: parent.children.filter((childId) => childId !== id),
            };
          }

          const root = nextItems.root;
          if (root?.type !== "folder") {
            return {
              items: nextItems,
              itemPositions: nextPositions,
              activeItemId:
                state.activeItemId === id ? null : state.activeItemId,
            };
          }

          const lists = collectRootLists(root.children);

          return {
            items: applyRootUpdate(
              nextItems,
              nextPositions,
              lists.generatedFileIds,
              lists.extraItemIds,
              lists.generatedMediaIds.filter((childId) => childId !== id),
            ),
            itemPositions: nextPositions,
            trashedItemIds: state.trashedItemIds.filter(
              (trashedId) => trashedId !== id,
            ),
            activeItemId: state.activeItemId === id ? null : state.activeItemId,
          };
        });
      },

      cleanUpChildren: (parentId) => {
        set((state) => {
          const children = getChildItems(state.items, parentId);
          let nextItems = state.items;
          let nextPositions = state.itemPositions;
          let hasChanges = false;

          children.forEach((item, index) => {
            const position = getCleanPosition(parentId, item, index, children);

            if (
              item.position?.x === position.x &&
              item.position?.y === position.y
            ) {
              return;
            }

            if (!hasChanges) {
              nextItems = { ...state.items };
              nextPositions = { ...state.itemPositions };
              hasChanges = true;
            }

            nextItems[item.id] = { ...item, position };

            if (shouldPersistItemPosition(item)) {
              nextPositions[item.id] = position;
            } else {
              delete nextPositions[item.id];
            }
          });

          return hasChanges
            ? { items: nextItems, itemPositions: nextPositions }
            : state;
        });
      },

      resetLayout: () => {
        clearDeletedDefaultAliases();
        set((state) => {
          const currentRoot = state.items.root;
          const extraRootItems =
            currentRoot?.type === "folder"
              ? getExtraRootItemIds(currentRoot.children)
              : [];

          let initialItems = createInitialItems({}, state.trashedItemIds);

          if (extraRootItems.length > 0) {
            const newRoot = initialItems.root;
            if (newRoot?.type === "folder") {
              const existingChildSet = new Set(newRoot.children);
              const lists = collectRootLists(newRoot.children);
              const missingExtras = extraRootItems.filter(
                (id) => !existingChildSet.has(id),
              );

              for (const id of missingExtras) {
                if (state.items[id]) {
                  initialItems[id] = {
                    ...state.items[id],
                    position: { x: 0, y: 0 },
                  };
                }
              }

              const extraItemIds = [...lists.extraItemIds, ...missingExtras];
              initialItems = applyRootUpdate(
                initialItems,
                {},
                lists.generatedFileIds,
                extraItemIds,
                lists.generatedMediaIds,
              );
            }
          }

          return {
            items: initialItems,
            itemPositions: {},
            trashedItemIds: state.trashedItemIds,
            activeItemId: null,
          };
        });
      },

      syncStagePositions: () => {
        set((state) => {
          const root = state.items.root;
          if (root?.type !== "folder") return state;

          const nextItems = recalculateRootPositions(
            state.items,
            state.itemPositions,
          );
          let hasChanges = false;
          for (const id of root.children) {
            const prev = state.items[id]?.position;
            const next = nextItems[id]?.position;
            if (!prev || !next || prev.x !== next.x || prev.y !== next.y) {
              hasChanges = true;
              break;
            }
          }

          return hasChanges ? { items: nextItems } : state;
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => createThrottledLocalStorage()),
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<FileSystemStore> | undefined;
        const itemPositions = version < 2 ? {} : (state?.itemPositions ?? {});

        return {
          itemPositions: sanitizeStoredPositions(itemPositions, version),
          trashedItemIds: sanitizeStoredTrashedItemIds(
            state?.trashedItemIds,
            version,
          ),
        } as Partial<FileSystemStore>;
      },
      partialize: (state) => ({
        itemPositions: state.itemPositions,
        trashedItemIds: state.trashedItemIds,
      }),
    },
  ),
);
