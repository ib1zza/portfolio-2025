// src/store/useWindowManager.ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createThrottledLocalStorage } from "../utils/storage";
import {
  fitWindowToViewport,
  getCascadedWindowPosition,
  getDefaultWindowSize,
} from "../constants/windowLayout";
import type { Position } from "./useFileSystem";
import { soundManager } from "../utils/soundManager";

export interface WindowInstance {
  id: string;
  title: string;
  parentId?: string | null;
  openerWindowId?: string;
  fileId?: string;
  resizable?: boolean;
  windowVariant?: "default" | "hypercard" | "note" | "plain";
  position: Position;
  size: { width: number; height: number };
  zIndex: number;
}

interface WindowManagerStore {
  windows: Record<string, WindowInstance>;
  windowIds: string[];
  openFileIds: Record<string, true>;
  windowHistory: Record<
    string,
    Partial<Pick<WindowInstance, "position" | "size">>
  >;
  focusedWindowId?: string;
  openWindow: (
    id: string,
    title: string,
    parentId?: string | null,
    position?: Position,
    preferredSize?: WindowInstance["size"],
    openerWindowId?: string,
    windowOptions?: Pick<WindowInstance, "resizable" | "windowVariant">,
  ) => void;
  focusWindow: (id: string, openerWindowId?: string) => void;
  moveWindow: (id: string, position: Position) => void;
  updateWindowBounds: (
    id: string,
    bounds: Partial<Pick<WindowInstance, "position" | "size">>,
  ) => void;
  closeWindow: (id: string) => void;
  closeFocusedWindow: () => void;
  closeAllWindows: () => void;
  resetWindows: () => void;
  unfocusAll: (id?: string) => void;
  clampWindowsToViewport: () => void;
}

const arePositionsEqual = (a: Position, b: Position) =>
  a.x === b.x && a.y === b.y;

const areSizesEqual = (a: WindowInstance["size"], b: WindowInstance["size"]) =>
  a.width === b.width && a.height === b.height;

export const useWindowManager = create<WindowManagerStore>()(
  persist(
    (set, get) => ({
      windows: {},
      windowIds: [],
      openFileIds: {},
      windowHistory: {},
      openWindow: (
        id,
        title,
        parentId = null,
        position,
        preferredSize,
        openerWindowId,
        windowOptions,
      ) => {
        const state = get();
        const existingWindow = state.windows[id];
        const zIndex = state.windowIds.length + 1;
        const savedBounds = state.windowHistory[id];
        const lastOpenId = state.windowIds[state.windowIds.length - 1];
        const requestedPosition =
          existingWindow?.position ??
          savedBounds?.position ??
          position ??
          getCascadedWindowPosition(
            lastOpenId ? state.windows[lastOpenId]?.position : undefined,
          );
        const requestedSize =
          existingWindow?.size ??
          (windowOptions?.resizable === false && preferredSize
            ? preferredSize
            : savedBounds?.size) ??
          preferredSize ??
          getDefaultWindowSize();
        const fittedBounds = fitWindowToViewport(
          requestedPosition,
          requestedSize,
        );

        // Play open sound if the window was not already open
        const wasOpen = state.windowIds.includes(id);
        if (!wasOpen) {
          soundManager.playOpenSound();
        }
        set((current) => ({
          windows: {
            ...current.windows,
            [id]: {
              id,
              title,
              parentId,
              openerWindowId,
              fileId: id,
              resizable: windowOptions?.resizable ?? existingWindow?.resizable ?? true,
              windowVariant:
                windowOptions?.windowVariant ??
                existingWindow?.windowVariant ??
                "default",
              position: { x: fittedBounds.x, y: fittedBounds.y },
              size: {
                width: fittedBounds.width,
                height: fittedBounds.height,
              },
              zIndex,
            },
          },
          windowIds: current.windowIds.includes(id)
            ? current.windowIds
            : [...current.windowIds, id],
          openFileIds: {
            ...current.openFileIds,
            [id]: true,
          },
          focusedWindowId: id,
        }));
      },
      focusWindow: (id, openerWindowId) =>
        set((state) => {
          const target = state.windows[id];
          if (target && openerWindowId && target.openerWindowId !== openerWindowId) {
            return {
              focusedWindowId: id,
              windows: { ...state.windows, [id]: { ...target, openerWindowId } },
            };
          }
          return state.focusedWindowId === id ? state : { focusedWindowId: id };
        }),
      moveWindow: (id, position) =>
        set((state) => {
          const currentWindow = state.windows[id];

          if (
            !currentWindow ||
            arePositionsEqual(currentWindow.position, position)
          ) {
            return state;
          }

          return {
            windows: {
              ...state.windows,
              [id]: { ...currentWindow, position },
            },
            windowHistory: {
              ...state.windowHistory,
              [id]: {
                position,
                size: currentWindow.size,
              },
            },
          };
        }),
      updateWindowBounds: (id, bounds) =>
        set((state) => {
          const currentWindow = state.windows[id];
          if (!currentWindow) return state;

          const nextPosition = bounds.position ?? currentWindow.position;
          const nextSize = bounds.size ?? currentWindow.size;
          const hasSamePosition = arePositionsEqual(
            currentWindow.position,
            nextPosition,
          );
          const hasSameSize = areSizesEqual(currentWindow.size, nextSize);

          if (hasSamePosition && hasSameSize) return state;

          const nextWindow = { ...currentWindow, ...bounds };

          return {
            windows: {
              ...state.windows,
              [id]: nextWindow,
            },
            windowHistory: {
              ...state.windowHistory,
              [id]: {
                position: state.windowHistory[id]?.position,
                size: nextWindow.size,
              },
            },
          };
        }),
      closeWindow: (id) =>
        set((state) => {
          const closingWindow = state.windows[id];
          if (!closingWindow) return state;

          soundManager.playCloseSound();
          const newWindows = { ...state.windows };
          const newOpenFileIds = { ...state.openFileIds };
          delete newWindows[id];
          if (closingWindow.fileId) delete newOpenFileIds[closingWindow.fileId];
          const openerWindowId =
            closingWindow.openerWindowId &&
            newWindows[closingWindow.openerWindowId]
              ? closingWindow.openerWindowId
              : undefined;

          return {
            windows: newWindows,
            windowIds: state.windowIds.filter((windowId) => windowId !== id),
            openFileIds: newOpenFileIds,
            focusedWindowId:
              state.focusedWindowId === id
                ? openerWindowId
                : state.focusedWindowId,
          };
        }),
      closeFocusedWindow: () =>
        set((state) => {
          if (!state.focusedWindowId) return state;

          const closingWindow = state.windows[state.focusedWindowId];
          if (closingWindow) {
            soundManager.playCloseSound();
          }
          const newWindows = { ...state.windows };
          const newOpenFileIds = { ...state.openFileIds };
          delete newWindows[state.focusedWindowId];
          if (closingWindow?.fileId)
            delete newOpenFileIds[closingWindow.fileId];
          const openerWindowId =
            closingWindow?.openerWindowId &&
            newWindows[closingWindow.openerWindowId]
              ? closingWindow.openerWindowId
              : undefined;

          return {
            windows: newWindows,
            windowIds: state.windowIds.filter(
              (windowId) => windowId !== state.focusedWindowId,
            ),
            openFileIds: newOpenFileIds,
            focusedWindowId: openerWindowId,
          };
        }),
      closeAllWindows: () =>
        set((state) => {
          if (state.windowIds.length || state.focusedWindowId) {
            soundManager.playCloseSound();
            return {
              windows: {},
              windowIds: [],
              openFileIds: {},
              focusedWindowId: undefined,
            };
          }
          return state;
        }),
      resetWindows: () =>
        set(() => ({
          windows: {},
          windowIds: [],
          openFileIds: {},
          windowHistory: {},
          focusedWindowId: undefined,
        })),
      unfocusAll: (triggerId?: string) =>
        set((state) => {
          if (!triggerId) {
            return state.focusedWindowId
              ? { focusedWindowId: undefined }
              : state;
          }
          const focusedWindow = state.windows[state.focusedWindowId || ""];
          if (!focusedWindow) {
            return state.focusedWindowId
              ? { focusedWindowId: undefined }
              : state;
          }
          if (focusedWindow.parentId === triggerId) return state;

          return { focusedWindowId: undefined };
        }),
      clampWindowsToViewport: () =>
        set((state) => {
          let hasChanges = false;
          const nextWindows = { ...state.windows };

          for (const [id, win] of Object.entries(state.windows)) {
            const fitted = fitWindowToViewport(win.position, win.size);
            if (
              fitted.x !== win.position.x ||
              fitted.y !== win.position.y ||
              fitted.width !== win.size.width ||
              fitted.height !== win.size.height
            ) {
              hasChanges = true;
              nextWindows[id] = {
                ...win,
                position: { x: fitted.x, y: fitted.y },
                size: { width: fitted.width, height: fitted.height },
              };
            }
          }

          return hasChanges ? { windows: nextWindows } : state;
        }),
    }),
    {
      name: "portfolio-2025-window-manager",
      version: 3,
      storage: createJSONStorage(() => createThrottledLocalStorage()),
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<WindowManagerStore> | undefined;

        if (version < 2) {
          return { windowHistory: {} } as Partial<WindowManagerStore>;
        }

        const history = state?.windowHistory ?? {};
        if (version < 3) {
          return {
            windowHistory: Object.fromEntries(
              Object.entries(history).map(([id, bounds]) => [
                id,
                bounds?.size ? { size: bounds.size } : {},
              ]),
            ),
          } as Partial<WindowManagerStore>;
        }

        return {
          windowHistory: history,
        } as Partial<WindowManagerStore>;
      },
      partialize: (state) => ({ windowHistory: state.windowHistory }),
    },
  ),
);
