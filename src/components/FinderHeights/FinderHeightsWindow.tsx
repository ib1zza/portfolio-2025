import { useCallback } from "react";
import { useFileSystem } from "../../store/useFileSystem";
import { useWindowManager } from "../../store/useWindowManager";
import { getItemWindowOpenConfig, resolveFileSystemItem } from "../../store/fileSystem/resolveItem";
import { openFinderLink } from "../../store/fileSystem/studioApps";
import { getFileSystemItemIdFromPath } from "../../utils/routing";
import { appPath } from "../../utils/appPath";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import FinderHeights from "./FinderHeights";

interface WindowProps {
  windowId: string;
  isActive: boolean;
}

const noDoor = () => null;

export default function FinderHeightsWindow({ windowId, isActive }: WindowProps) {
  const { openWindowAnimated, closeWindowAnimated } = useWindowOpenAnimation();
  const close = useCallback(() => closeWindowAnimated(windowId), [closeWindowAnimated, windowId]);

  const open = useCallback((slug: string, doorRect?: () => DOMRect | null) => {
    const id = getFileSystemItemIdFromPath(slug);
    const { items, setActive } = useFileSystem.getState();
    if (!id || !items[id]) return;

    const target = resolveFileSystemItem(items, items[id]);
    if (target.type === "link") {
      openFinderLink(target);
      return;
    }
    openWindowAnimated({
      id: target.id,
      title: target.name,
      parentId: target.id,
      openerWindowId: windowId,
      sourceRect: doorRect ?? noDoor,
      ...getItemWindowOpenConfig(target),
    });
    setActive(target.id);
  }, [openWindowAnimated, windowId]);

  const syncRoute = useCallback((query: string) => {
    // Desktop sets the focused window's path in the same commit.
    queueMicrotask(() => {
      if (useWindowManager.getState().focusedWindowId !== windowId) return;
      if (location.pathname !== appPath("finder-heights") || location.search === query) return;
      history.replaceState(history.state, "", location.pathname + query + location.hash);
    });
  }, [windowId]);

  return (
    <FinderHeights windowId={windowId} active={isActive} onOpen={open} onClose={close} onRouteChange={syncRoute} />
  );
}
