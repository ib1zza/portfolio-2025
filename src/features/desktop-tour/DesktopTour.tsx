import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";

import { stops } from "./stops";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemPathFromId } from "../../utils/routing";
import { appPath } from "../../utils/appPath";
import { useWindowManager } from "../../store/useWindowManager";
import TourOverlay from "./TourOverlay";
import { tourRequest } from "./start";

interface Props {
  desktop: RefObject<HTMLDivElement | null>;
}

interface Visit {
  id: string;
  opened: boolean;
  previous?: { container: HTMLElement; top: number; left: number };
}

function restorePosition(visit: Visit | null) {
  const saved = visit?.previous;
  if (saved) saved.container.scrollTo(saved.left, saved.top);
}

function measure(desktop: HTMLDivElement) {
  const { top, left, width, height } = desktop.getBoundingClientRect();
  return { top, left, width, height };
}

function Tour({ desktop, end, launcher }: Props & { end: () => void; launcher: HTMLButtonElement }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [target, setTarget] = useState<{ x: number; y: number } | null>(null);
  const [bounds, setBounds] = useState(() => measure(desktop.current!));
  const [opener] = useState(() => useWindowManager.getState().focusedWindowId);
  const visit = useRef<Visit | null>(null);
  const stop = stops[index];
  const explore = useCallback(() => {
    const file = visit.current?.id;
    end();
    if (!file || useWindowManager.getState().focusedWindowId !== file) return;
    const content = desktop.current?.querySelector<HTMLElement>(
      '[data-window-id="' + file + '"] [data-window-scroll]',
    );
    if (!content) return;
    content.tabIndex = -1;
    content.focus({ preventScroll: true });
  }, [desktop, end]);

  useLayoutEffect(() => {
    const stage = desktop.current!;
    const windows = useWindowManager.getState();
    const file = useFileSystem.getState().items[stop.windowId];
    if (!file) return end();
    const previous = visit.current;
    if (previous?.id !== file.id) {
      const existing = windows.windows[file.id];
      if (previous) history.replaceState(null, "", appPath(getItemPathFromId(file.id)));
      visit.current = { id: file.id, opened: !existing };
      if (existing) windows.focusWindow(file.id);
      else {
        const { preferredSize, windowOptions } = getItemWindowOpenConfig(file);
        windows.openWindow(file.id, stop.title + " · Readme", file.id, undefined, preferredSize, opener, windowOptions);
      }
      if (previous?.opened) windows.closeWindow(previous.id);
      else restorePosition(previous);
    }

    let frame = 0;
    let disposed = false;
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);

    function locate() {
      frame = 0;
      const panel = stage.querySelector<HTMLElement>('[data-window-id="' + stop.windowId + '"]');
      const container = panel?.querySelector<HTMLElement>("[data-window-scroll]");
      const image = container?.querySelector<HTMLImageElement>('figure img[src$="/' + stop.image + '"]');
      if (!container || !image) return;
      mounting.disconnect();
      const session = visit.current!;
      if (!session.opened && !session.previous) {
        session.previous = { container, top: container.scrollTop, left: container.scrollLeft };
      }
      observer.observe(container);
      observer.observe(image);
      const article = image.closest("article");
      if (article) observer.observe(article);
      if (!image.complete) return;
      if (!image.naturalWidth) return end();
      const area = measure(stage);
      const viewport = container.getBoundingClientRect();
      const box = image.getBoundingClientRect();
      const bottom = Math.min(viewport.bottom, area.top + area.height - (area.height < 440 ? 125 : 180));
      const center = (viewport.top + bottom) / 2;
      const aim = Math.max(viewport.top + 32, Math.min(bottom - 37, center + box.height * (stop.y - .5)));
      const x = box.left + box.width * stop.x;
      const y = box.top + box.height * stop.y;
      container.scrollBy({
        left: x < viewport.left + 32 || x > viewport.right - 72 ? x - viewport.left - viewport.width * .42 : 0,
        top: y - aim,
        behavior: "instant",
      });
      const placed = image.getBoundingClientRect();
      setBounds(area);
      setTarget({ x: placed.left + placed.width * stop.x, y: placed.top + placed.height * stop.y });
    }

    function schedule() {
      if (!disposed && !frame) frame = requestAnimationFrame(locate);
    }
    const mounting = new MutationObserver(schedule);
    mounting.observe(stage, { childList: true, subtree: true });
    stage.addEventListener("load", schedule, true);
    stage.addEventListener("error", schedule, true);
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      stage.removeEventListener("load", schedule, true);
      stage.removeEventListener("error", schedule, true);
      observer.disconnect();
      mounting.disconnect();
    };
  }, [stop, desktop, opener, end]);

  const advance = useCallback((move: number) => {
    const next = index + move;
    if (next < 0 || next >= stops.length) return;
    setTarget(null);
    setIndex(next);
  }, [index]);

  useEffect(() => {
    if (paused || !target) return;
    const timer = window.setTimeout(() => {
      if (index === stops.length - 1) explore();
      else advance(1);
    }, 8500);
    return () => window.clearTimeout(timer);
  }, [advance, explore, index, paused, target]);

  useEffect(() => {
    const panel = document.querySelector<HTMLElement>("[data-tour-controls]");
    if (!panel?.contains(document.activeElement)) {
      panel?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
    }
    const outside = (e: Event) => !panel?.contains(e.target as Node);
    const takeOver = (e: Event) => { if (outside(e)) end(); };
    const pauseOnHide = () => { if (document.hidden) setPaused(true); };
    const keys = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return;
      if (outside(e)) {
        end();
        return;
      }
      if (e.key === "Escape") explore();
      else if (e.key === "ArrowRight") advance(1);
      else if (e.key === "ArrowLeft") advance(-1);
      else return;
      e.stopPropagation();
      e.preventDefault();
    };
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    window.addEventListener("pointerdown", takeOver, options);
    window.addEventListener("focusin", takeOver, options);
    window.addEventListener("wheel", takeOver, options);
    window.addEventListener("keydown", keys, options);
    window.addEventListener("popstate", () => {
      const windows = useWindowManager.getState();
      if (opener && windows.windows[opener] && location.pathname === appPath(getItemPathFromId(opener))) {
        restorePosition(visit.current);
        if (visit.current?.opened) windows.closeWindow(visit.current.id);
        windows.focusWindow(opener);
        requestAnimationFrame(() => {
          if (launcher.isConnected && useWindowManager.getState().focusedWindowId === opener &&
            document.activeElement === document.body) launcher.focus({ preventScroll: true });
        });
      }
      end();
    }, options);
    document.addEventListener("visibilitychange", pauseOnHide, options);
    return () => controller.abort();
  }, [advance, end, explore, launcher, opener]);

  return createPortal(
    <TourOverlay index={index} title={stop.title} caption={stop.caption} target={target}
      bounds={bounds} paused={paused} onPrevious={() => advance(-1)} onNext={() => advance(1)}
      onPause={() => setPaused((old) => !old)} onExplore={explore} />,
    document.body,
  );
}

export function DesktopTour({ desktop }: Props) {
  const [launcher, setLauncher] = useState<HTMLButtonElement | null>(null);
  const end = useCallback(() => setLauncher(null), []);
  useEffect(() => {
    const start = ({ target }: Event) => {
      if (!(target instanceof HTMLButtonElement)) return;
      const source = target.closest<HTMLElement>("[data-window-id]")?.dataset.windowId;
      const manager = useWindowManager.getState();
      if (source && manager.windows[source] && source !== manager.focusedWindowId) {
        // Keyboard activation can originate behind the front document.
        flushSync(() => manager.focusWindow(source));
      }
      setLauncher(target);
    };
    window.addEventListener(tourRequest, start);
    return () => window.removeEventListener(tourRequest, start);
  }, []);
  return launcher ? <Tour desktop={desktop} end={end} launcher={launcher} /> : null;
}
