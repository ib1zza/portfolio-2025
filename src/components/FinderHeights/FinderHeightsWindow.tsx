import { useCallback } from "react";
import { useFileSystem } from "../../store/useFileSystem";
import { useWindowManager } from "../../store/useWindowManager";
import { getItemWindowOpenConfig, resolveFileSystemItem } from "../../store/fileSystem/resolveItem";
import { openFinderLink } from "../../store/fileSystem/studioApps";
import { getFileSystemItemIdFromPath } from "../../utils/routing";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import FinderHeights from "./FinderHeights";

interface WindowProps {
  windowId: string;
  isActive: boolean;
}

export default function FinderHeightsWindow({ windowId, isActive }: WindowProps) {
  const { openWindowAnimated, closeWindowAnimated } = useWindowOpenAnimation();
  const close = useCallback(() => closeWindowAnimated(windowId), [closeWindowAnimated, windowId]);

  const open = useCallback((slug: string) => {
    const id = getFileSystemItemIdFromPath(slug);
    const { items, setActive } = useFileSystem.getState();
    if (!id || !items[id]) return;

    const target = resolveFileSystemItem(items, items[id]);
    if (target.type === "link") {
      openFinderLink(target);
      return;
    }
    const manager = useWindowManager.getState();
    if (manager.windows[target.id]) {
      manager.focusWindow(target.id, windowId);
    } else {
      openWindowAnimated({
        id: target.id,
        title: target.name,
        parentId: target.id,
        openerWindowId: windowId,
        ...getItemWindowOpenConfig(target),
      });
    }
    setActive(target.id);
  }, [openWindowAnimated, windowId]);

  const syncRoute = useCallback((query: string) => {
    // Desktop sets the focused window's path in the same commit.
    queueMicrotask(() => {
      if (useWindowManager.getState().focusedWindowId !== windowId) return;
      if (location.pathname !== "/finder-heights" || location.search === query) return;
      history.replaceState(history.state, "", location.pathname + query + location.hash);
    });
  }, [windowId]);

  return (
    <FinderHeights windowId={windowId} active={isActive} onOpen={open} onClose={close} onRouteChange={syncRoute} />
  );
}
