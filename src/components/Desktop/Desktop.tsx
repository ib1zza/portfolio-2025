import s from "./Desktop.module.scss";
import { Topbar } from "../Topbar";
import { useDiskDrive } from "./useDiskDrive";
import { useStudioInvite } from "./useStudioInvite";
import { MacAlertDialog } from "../UIKit/MacAlertDialog";
import { getChildItems, useFileSystem } from "../../store/useFileSystem";
import { openFinderLink, studioApps } from "../../store/fileSystem/studioApps";
import {
  getItemWindowOpenConfig,
  resolveFileSystemItem,
} from "../../store/fileSystem/resolveItem";
import { getFinderIconType } from "../Folder/getFinderIconType";
import { useWindowManager } from "../../store/useWindowManager";
import Folder from "../Folder";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, type MouseEventHandler } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  WindowOpenAnimationProvider,
  useWindowOpenAnimation,
} from "../WindowOpenAnimation";
import { EasterEggProvider } from "../../features/easter-eggs/EasterEggProvider";
import { useEasterEggs } from "../../features/easter-eggs/EasterEggContext";
import { isTourReadme } from "../../features/desktop-tour/stops";
import { DesktopTour } from "../../features/desktop-tour/DesktopTour";
import { BalloonHelp } from "../../features/balloon-help/BalloonHelp";
import { useOnboarding } from "../../features/onboarding/useOnboarding";
import { SystemDialogHost } from "../SystemDialogs/SystemDialogHost";
import { lazyWithPreload } from "../../utils/lazyWithPreload";
import { appPath } from "../../utils/appPath";
import { OpenedPattern } from "../Folder/FinderIcons/OpenedPattern";
import {
  getFileSystemItemIdFromPath,
  getItemPathFromId,
  isExitSceneTestPath,
} from "../../utils/routing";

// eslint-disable-next-line react-refresh/only-export-components
export const preloadedWindowContainer = lazyWithPreload(() =>
  import("../Window").then((m) => ({ default: m.WindowContainer })),
);


const waitForBootLoaderGone = (onReady: () => void) => {
  if (!document.querySelector("[data-boot-loader]")) {
    onReady();
    return () => {};
  }

  const observer = new MutationObserver(() => {
    if (!document.querySelector("[data-boot-loader]")) {
      observer.disconnect();
      onReady();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
};

const ownsWindowKeys = (id?: string | null) =>
  id === "finderHeights" || id === "badgeShare" || id === "hapticsTester" ||
  studioApps.some((app) => app.id === id);

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;

  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
};

type NavigationDirection = "left" | "right" | "up" | "down";
interface SpatialItem {
  id: string;
  rect: DOMRect;
  centerX: number;
  centerY: number;
}

const getSpatialItems = (items: Array<{ id: string }>) => {
  const elements = document.querySelectorAll<HTMLElement>(
    "[data-finder-item-id]",
  );
  const elementsMap = new Map<string, HTMLElement>();
  for (const el of elements) {
    const id = el.getAttribute("data-finder-item-id");
    if (id) {
      elementsMap.set(id, el);
    }
  }

  return items
    .map((item) => {
      const element = elementsMap.get(item.id);
      const rect = element?.getBoundingClientRect();

      if (!rect) return null;

      return {
        id: item.id,
        rect,
        centerX: rect.left + rect.width / 2,
        centerY: rect.top + rect.height / 2,
      };
    })
    .filter((item): item is SpatialItem => item !== null);
};

const getFirstSpatialItem = (items: SpatialItem[]) => {
  if (!items.length) return undefined;
  return items.reduce((first, current) => {
    const dTop = current.rect.top - first.rect.top;
    if (dTop < 0 || (dTop === 0 && current.rect.left < first.rect.left)) {
      return current;
    }
    return first;
  });
};

const getSpatialScore = (
  current: SpatialItem,
  candidate: SpatialItem,
  direction: NavigationDirection,
) => {
  const currentRect = current.rect;
  const candidateRect = candidate.rect;

  const dx = candidate.centerX - current.centerX;
  const dy = candidate.centerY - current.centerY;

  if (direction === "left" && dx >= 0) return Infinity;
  if (direction === "right" && dx <= 0) return Infinity;
  if (direction === "up" && dy >= 0) return Infinity;
  if (direction === "down" && dy <= 0) return Infinity;

  const primaryDistance =
    direction === "left" || direction === "right" ? Math.abs(dx) : Math.abs(dy);

  let orthogonalDistance = 0;
  if (direction === "left" || direction === "right") {
    // Orthogonal axis is Y. Check for vertical overlap.
    const overlap = Math.max(
      0,
      Math.min(currentRect.bottom, candidateRect.bottom) -
        Math.max(currentRect.top, candidateRect.top),
    );
    if (overlap === 0) {
      orthogonalDistance =
        candidateRect.bottom < currentRect.top
          ? currentRect.top - candidateRect.bottom
          : candidateRect.top - currentRect.bottom;
    }
  } else {
    // Orthogonal axis is X. Check for horizontal overlap.
    const overlap = Math.max(
      0,
      Math.min(currentRect.right, candidateRect.right) -
        Math.max(currentRect.left, candidateRect.left),
    );
    if (overlap === 0) {
      orthogonalDistance =
        candidateRect.right < currentRect.left
          ? currentRect.left - candidateRect.right
          : candidateRect.left - currentRect.right;
    }
  }

  // Multiply orthogonal distance by a heavy penalty factor (e.g. 20)
  // to prioritize staying in the same row/column.
  return primaryDistance + orthogonalDistance * 20;
};

const getNextSpatialItem = (
  items: SpatialItem[],
  activeItemId: string | null,
  direction: NavigationDirection,
) => {
  if (!items.length) return undefined;

  const current = activeItemId
    ? items.find((item) => item.id === activeItemId)
    : undefined;

  if (!current) return getFirstSpatialItem(items);

  const nextItemInfo = items.reduce<{
    item: SpatialItem | undefined;
    score: number;
  }>(
    (best, item) => {
      if (item.id === current.id) return best;

      const score = getSpatialScore(current, item, direction);
      if (!Number.isFinite(score)) return best;

      if (!best.item) return { item, score };

      const scoreDiff = score - best.score;
      if (scoreDiff < 0) return { item, score };
      if (scoreDiff === 0) {
        const topDiff = item.rect.top - best.item.rect.top;
        if (
          topDiff < 0 ||
          (topDiff === 0 && item.rect.left < best.item.rect.left)
        ) {
          return { item, score };
        }
      }

      return best;
    },
    { item: undefined, score: Infinity },
  );

  return nextItemInfo.item ?? current;
};

function DesktopContent() {
  const diskDrive = useDiskDrive();
  const { invited, failed, dismiss } = useStudioInvite();
  const removeActive = useFileSystem((state) => state.removeActive);
  const setActive = useFileSystem((state) => state.setActive);
  const activeItemId = useFileSystem((state) => state.activeItemId);
  const desktopItems = useFileSystem(
    useShallow((state) => getChildItems(state.items, "root")),
  );
  const itemsMap = useFileSystem((state) => state.items);
  const windowIds = useWindowManager((state) => state.windowIds);
  const focusedWindowId = useWindowManager((state) => state.focusedWindowId);
  const focusedWindowFileId = useWindowManager((state) =>
    state.focusedWindowId
      ? state.windows[state.focusedWindowId]?.fileId
      : undefined,
  );
  const isFolderWindowFocused = Boolean(
    focusedWindowFileId && itemsMap[focusedWindowFileId]?.type === "folder",
  );
  const keyboardItems = useFileSystem(
    useShallow((state) => {
      const focusedItem = focusedWindowFileId
        ? state.items[focusedWindowFileId]
        : undefined;
      const parentId = focusedItem?.type === "folder" ? focusedItem.id : "root";

      return getChildItems(state.items, parentId).filter(
        (item) =>
          item.type === "folder" ||
          item.type === "system" ||
          item.type === "file" ||
          item.type === "link" ||
          item.type === "app" ||
          item.type === "alias",
      );
    }),
  );
  const focusWindow = useWindowManager((state) => state.focusWindow);
  const unfocusAll = useWindowManager((state) => state.unfocusAll);
  const { openWindowAnimated } = useWindowOpenAnimation();
  const { recordDesktopBackgroundClick, recordItemOpenRequest } =
    useEasterEggs();
  const desktopRef = useRef<HTMLDivElement | null>(null);
  const initialPathRef = useRef(window.location.pathname);
  const hasRoutedRef = useRef(false);

  // SPA URL Deep-Linking & History Sync
  // Note: When adding new routes, remember to configure their metadata and sitemap path
  // inside `ROUTE_METADATA` in `vite.config.mjs`, and map their IDs in `src/utils/routing.ts`.

  // 1. URL to Window (On Mount)
  useEffect(() => {
    const path = initialPathRef.current;
    if (isExitSceneTestPath(path)) {
      hasRoutedRef.current = true;
      return;
    }

    const itemId = getFileSystemItemIdFromPath(path);
    if (!itemId) {
      hasRoutedRef.current = true;
      return;
    }

    const items = useFileSystem.getState().items;
    const item = items[itemId];
    if (!item) {
      hasRoutedRef.current = true;
      return;
    }

    const resolved = resolveFileSystemItem(items, item);
    const { preferredSize, windowOptions } = getItemWindowOpenConfig(resolved);

    const timer = setTimeout(() => {
      if (location.pathname !== path) {
        hasRoutedRef.current = true;
        return;
      }
      openWindowAnimated({
        id: resolved.id,
        title: resolved.name,
        parentId: resolved.id,
        sourceRect: undefined,
        preferredSize,
        openerWindowId: undefined,
        windowOptions,
      });
      setActive(resolved.id);
      hasRoutedRef.current = true;
    }, 200);

    return () => clearTimeout(timer);
  }, [openWindowAnimated, setActive]);

  useEffect(() => {
    const path = initialPathRef.current;
    if (isExitSceneTestPath(path)) return;
    if (getFileSystemItemIdFromPath(path)) return;
    if (invited || useOnboarding.getState().seen) return;

    return waitForBootLoaderGone(() => {
      if (useOnboarding.getState().seen) return;
      const target = itemsMap.welcome;
      if (target) {
        const { preferredSize, windowOptions } = getItemWindowOpenConfig(target);
        openWindowAnimated({
          id: target.id,
          title: target.name,
          parentId: target.id,
          sourceRect: undefined,
          preferredSize,
          openerWindowId: undefined,
          windowOptions,
        });
        setActive(target.id);
      }
    });
  }, [invited, itemsMap, openWindowAnimated, setActive]);

  // 2. Window to URL (On Change)
  useLayoutEffect(() => {
    if (!hasRoutedRef.current) return;

    const currentPath = window.location.pathname;
    if (isExitSceneTestPath(currentPath)) return;

    if (focusedWindowId) {
      const targetPath = appPath(getItemPathFromId(focusedWindowId));
      if (currentPath !== targetPath) {
        if (getFileSystemItemIdFromPath(currentPath) === focusedWindowId) {
          window.history.replaceState(window.history.state, "", targetPath + window.location.search + window.location.hash);
        } else {
          window.history.pushState(null, "", targetPath);
        }
      }
    } else {
      if (currentPath !== appPath()) {
        window.history.pushState({ unfocused: true }, "", appPath());
      }
    }
  }, [focusedWindowId]);

  useEffect(() => {
    const isImageWorkspace = (id?: string | null) =>
      id === "scrapbook" || id === "ditherStudio" || id === "modelViewer";
    const isRoutedWindow = (id?: string | null) =>
      ownsWindowKeys(id) || isTourReadme(id) || isImageWorkspace(id);
    const restoreWindow = (event: PopStateEvent) => {
      const manager = useWindowManager.getState();
      const id = getFileSystemItemIdFromPath(location.pathname);
      const current = manager.focusedWindowId;
      if (!isRoutedWindow(id) && !isRoutedWindow(current)) return;
      if (!id) {
        if (current && !event.state?.unfocused && !isImageWorkspace(current)) {
          manager.closeWindow(current);
        }
        manager.unfocusAll();
        removeActive();
        return;
      }
      const item = useFileSystem.getState().items[id];
      if (!item || item.type === "link") return;
      if (manager.windows[id]) {
        manager.focusWindow(id, event.state?.fromFinder && current && current !== id ? current : undefined);
      } else {
        const { preferredSize, windowOptions } = getItemWindowOpenConfig(item);
        manager.openWindow(id, item.name, id, undefined, preferredSize, manager.focusedWindowId, windowOptions);
      }
      setActive(id);
    };
    window.addEventListener("popstate", restoreWindow);
    return () => window.removeEventListener("popstate", restoreWindow);
  }, [removeActive, setActive]);

  // 3. Keep desktop icons and open windows strictly within screen bounds on resize & fullscreen
  useEffect(() => {
    const handleResize = () => {
      useFileSystem.getState().syncStagePositions();
      useWindowManager.getState().clampWindowsToViewport();
    };

    // Keep icons and windows strictly clamped on initial mount
    handleResize();

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    screen.orientation?.addEventListener("change", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);
    document.addEventListener("fullscreenchange", handleResize);
    document.addEventListener("webkitfullscreenchange", handleResize);

    const desktopEl = desktopRef.current;
    let observer: ResizeObserver | null = null;
    if (desktopEl && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        handleResize();
      });
      observer.observe(desktopEl);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      screen.orientation?.removeEventListener("change", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
      document.removeEventListener("fullscreenchange", handleResize);
      document.removeEventListener("webkitfullscreenchange", handleResize);
      observer?.disconnect();
    };
  }, []);

  const handleBgClick: MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.target === desktopRef.current) {
      recordDesktopBackgroundClick(e);
      removeActive();
      unfocusAll();
    }
  };

  const navigateActiveItem = useCallback(
    (direction: NavigationDirection) => {
      if (!keyboardItems.length) return;

      const nextItem = getNextSpatialItem(
        getSpatialItems(keyboardItems),
        activeItemId,
        direction,
      );

      if (!nextItem) return;

      setActive(nextItem.id);
      if (focusedWindowId) {
        focusWindow(focusedWindowId);
      } else {
        unfocusAll();
      }
    },
    [
      activeItemId,
      focusWindow,
      focusedWindowId,
      keyboardItems,
      setActive,
      unfocusAll,
    ],
  );

  const openActiveItem = useCallback(() => {
    if (!activeItemId) return;

    const items = useFileSystem.getState().items;
    const item = items[activeItemId];
    if (
      !item ||
      (item.type !== "folder" &&
        item.type !== "system" &&
        item.type !== "file" &&
        item.type !== "link" &&
        item.type !== "app" &&
        item.type !== "alias")
    ) {
      return;
    }

    const resolved = resolveFileSystemItem(items, item);
    if (resolved.type === "link") {
      openFinderLink(resolved);
      setActive(item.id);
      return;
    }

    const { preferredSize, windowOptions } = getItemWindowOpenConfig(resolved);

    const sourceElement = document.querySelector<HTMLElement>(
      `[data-finder-item-id="${CSS.escape(item.id)}"]`,
    );

    recordItemOpenRequest(item.id);
    openWindowAnimated({
      id: resolved.id,
      title: resolved.name,
      parentId: resolved.id,
      sourceRect: sourceElement?.getBoundingClientRect(),
      preferredSize,
      openerWindowId: focusedWindowId,
      windowOptions,
    });
    setActive(item.id);
  }, [
    activeItemId,
    focusedWindowId,
    openWindowAnimated,
    recordItemOpenRequest,
    setActive,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isEditableTarget(event.target) || ownsWindowKeys(focusedWindowId)) return;
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return;
      if (event.target instanceof Element && event.target.closest("button, a[href], [role=menuitem]")) return;

      if (event.key === "Escape") {
        removeActive();
        unfocusAll();
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        openActiveItem();
        return;
      }

      if (focusedWindowId && !isFolderWindowFocused) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        navigateActiveItem("right");
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        navigateActiveItem("down");
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigateActiveItem("left");
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        navigateActiveItem("up");
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    navigateActiveItem,
    openActiveItem,
    removeActive,
    unfocusAll,
    focusedWindowId,
    isFolderWindowFocused,
  ]);

  return (
    <div
      className={s.desktop}
      ref={desktopRef}
      data-desktop=""
      onClick={handleBgClick}
      onDragOver={diskDrive.onDragOver}
      onDrop={diskDrive.onDrop}
    >
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
        <OpenedPattern id="opened-pattern" />
      </svg>
      <Topbar onInsertDisk={diskDrive.pickDisk} />
      {diskDrive.controls}
      {failed && (
        <MacAlertDialog title="Picture Disk" hideCancel onCancel={dismiss} onConfirm={dismiss}>
          Could not open this exhibition. Try the link again or choose File → Insert Disk… to open a .macdisk file.
        </MacAlertDialog>
      )}

      {/* Папки на рабочем столе */}
      {desktopItems.map((item) =>
        item.type === "folder" ||
        item.type === "system" ||
        item.type === "app" ||
        item.type === "file" ||
        item.type === "alias" ? (
          <Folder
            key={item.id}
            id={item.id}
            name={item.name}
            position={item.position ?? { x: 0, y: 0 }}
            constraintRef={desktopRef}
            icon={getFinderIconType(item, itemsMap)}
            savedIconId={item.type === "app" ? item.savedIconId : undefined}
            isAlias={item.type === "alias"}
          />
        ) : null,
      )}

      {/* Окна */}
      {windowIds.map((windowId) => {
        const WindowContainer =
          preloadedWindowContainer.getLoaded() ||
          preloadedWindowContainer.Component;
        return (
          <Suspense fallback={null} key={windowId}>
            <WindowContainer id={windowId} />
          </Suspense>
        );
      })}
      <DesktopTour desktop={desktopRef} />
      <BalloonHelp />
      <SystemDialogHost />
    </div>
  );
}

export function Desktop() {
  return (
    <WindowOpenAnimationProvider>
      <EasterEggProvider>
        <DesktopContent />
      </EasterEggProvider>
    </WindowOpenAnimationProvider>
  );
}
