import { useEffect, useLayoutEffect, useRef } from "react";
import { useWindowManager } from "../store/useWindowManager";
import { appPath } from "../utils/appPath";

export interface StudioWindowProps {
  windowId?: string;
  isActive?: boolean;
  initialSearch?: string;
  onClose?: () => void;
}

export function useStudioWindow(
  path: string, windowId: string | undefined, active: boolean, query: string,
  restore: (search: string) => void, key: (event: KeyboardEvent) => void,
) {
  const latest = useRef({ restore, key, query });
  useLayoutEffect(() => {
    latest.current = { restore, key, query };
  }, [restore, key, query]);

  useEffect(() => {
    function restoreRoute(event: PopStateEvent) {
      if (location.pathname !== appPath(path)) return;
      if (event.state?.fromFinder && !location.search && (path === "/print-lab" || path === "/clockwork")) {
        history.replaceState(history.state, "", location.pathname + latest.current.query + location.hash);
        return;
      }
      latest.current.restore(location.search);
    }
    window.addEventListener("popstate", restoreRoute, true);
    return () => window.removeEventListener("popstate", restoreRoute, true);
  }, [path]);

  useEffect(() => {
    if (!active || location.pathname !== appPath(path)) return;
    if (location.search !== query) history.replaceState(history.state, "", location.pathname + query + location.hash);
  }, [path, query, active]);

  useEffect(() => {
    if (!active) return;
    function handle(e: KeyboardEvent) {
      if (windowId && useWindowManager.getState().focusedWindowId !== windowId) return;
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('button[aria-expanded="true"], [aria-modal="true"], dialog[open]')) return;
      if (e.target instanceof Element && e.target.closest("header, [role=menubar]")) return;
      latest.current.key(e);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [active, windowId]);
}
