import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type MouseEvent, type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import { copyToScrapbook } from "../../features/scrapbook/useScrapbook";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useWindowManager } from "../../store/useWindowManager";
import { portfolio } from "../../data/portfolio";
import { exhibits, lineNine } from "./exhibits";
import { places } from "./island";
import { loadView, postcard, savePostcard, routeQuery, start, type Ride, type View } from "./camera";
import WorldCanvas, { type WorldHandle } from "./WorldCanvas";
import { MacButton } from "../UIKit/MacButton";
import s from "./FinderHeights.module.scss";

const routes = ["Map", "Walk", "Tram", "Ferry", "Cinema"] as const;
const films = portfolio.projects;
const paths = {
  Map: "M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22",
  Walk: "M13 2H16V5H13ZM4 13L7 9L12 7L16 12H21M12 7L10 13L15 16L18 22M10 13L8 18L3 21",
  Tram: "M3 5H21V18H3ZM7 5L12 1L17 5M3 13H21M9 5V13M15 5V13M6 22L9 18M18 22L15 18",
  Ferry: "M2 13H22L18 19H6ZM6 13V8H18V13M10 8V3H14V8M1 22H23",
  Cinema: "M2 4H22V20H2ZM6 4V20M18 4V20M2 9H6M2 15H6M18 9H22M18 15H22M10 9L14 12L10 15Z",
  Night: "M11 3A9 9 0 1 0 21 13A9 9 0 0 1 11 3Z",
  Day: "M7 12A5 5 0 1 1 17 12A5 5 0 1 1 7 12M12 1V5M12 19V23M1 12H5M19 12H23M4 4L7 7M17 17L20 20M4 20L7 17M17 7L20 4",
  Play: "M6 3L20 12L6 21Z",
  Pause: "M6 4H9V20H6ZM15 4H18V20H15Z",
  "Copy postcard to Scrapbook": "M7 3H21V17H7ZM3 7V21H17M10 10H18M14 6V14",
  "Save postcard": "M2 5H22V19H2ZM13 7V17M16 8H19V11H16ZM5 11H10M5 14H10",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" width={22} height={22} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

type Props = {
  windowId: string;
  active: boolean;
  onClose: () => void;
  onOpen: (slug: string) => void;
  onRouteChange: (query: string) => void;
};

function wrap(index: number) {
  return ((index % places.length) + places.length) % places.length;
}

function point(e: MouseEvent<HTMLCanvasElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  return {
    x: (e.clientX - box.left) * e.currentTarget.clientWidth / box.width,
    y: (e.clientY - box.top) * e.currentTarget.clientHeight / box.height,
  };
}

export default function FinderHeights({
  windowId, active, onOpen, onClose, onRouteChange,
}: Props) {
  const [view, set] = useState(loadView);
  const app = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<ReturnType<typeof start> | null>(null);
  const world = useRef<WorldHandle>(null);
  const tramTime = useRef(view.ride === "Map" || view.ride === "Ferry" ? 0 : -1);
  const [ready, setReady] = useState<boolean>();
  const loading = ready === undefined;
  const ref = useRef<View>(view);
  const wasActive = useRef(active);
  const drag = useRef<{ id: number; x: number; from: number; moved: boolean } | null>(null);
  const selected = places[view.stop];
  const filmIndex = films.findIndex((film) => film.id === view.show);
  const film = films[filmIndex];
  const exhibit = view.gallery && view.ride === "Tram" ? exhibits[view.stop] : undefined;
  const street = view.ride === "Walk";
  const firstPerson = ready && (street || view.ride === "Tram");
  const focused = view.ride === "Stop" || street || firstPerson || !!exhibit;
  const query = routeQuery(view);
  const patch = useCallback((change: Partial<View>) => {
    set((old) => ({ ...old, ...change }));
  }, []);
  const onStop = useCallback((stop: number) => {
    set((old) => old.stop === stop ? old : { ...old, stop });
  }, []);
  const onRide = useCallback((ride: "Walk" | "Tram", stop: number) => {
    patch({ ride, stop, gallery: undefined });
  }, [patch]);
  const screen = useCallback((index: number) => {
    const next = films[(index + films.length) % films.length];
    patch({ ride: "Stop", stop: 1, gallery: undefined, show: next.id, night: film ? view.night : true });
  }, [film, patch, view.night]);
  const visit = useCallback((stop: number) => {
    if (exhibit) tramTime.current = -1;
    patch({ ride: firstPerson || street || exhibit ? view.ride : "Stop", stop: wrap(stop) });
  }, [patch, street, firstPerson, view.ride, exhibit]);
  const step = useCallback((direction: number) => {
    if (film) screen(filmIndex + direction);
    else if (exhibit) visit(lineNine[wrap(lineNine.indexOf(exhibit) + direction)].id);
    else visit(view.stop + direction);
  }, [film, filmIndex, screen, exhibit, visit, view.stop]);
  const tour = useCallback(() => {
    if (view.ride === "Tram") {
      const stop = world.current?.tramStop ?? camera.current?.tramStop ?? view.stop;
      patch({ gallery: !exhibit, stop });
      return;
    }
    tramTime.current = -1;
    patch({ ride: "Tram", stop: lineNine[0].id, show: undefined, gallery: true });
  }, [view.ride, view.stop, patch, exhibit]);
  const ride = useCallback((next: Ride | "Cinema", board = false) => {
    if (next === "Cinema") {
      if (!film) screen(0);
      return;
    }
    if (!film && next === view.ride) {
      if (next === "Map") world.current?.resetMap();
      return;
    }
    if (next === "Tram" && (view.ride === "Map" || board)) {
      const stop = world.current?.tramStop ?? camera.current?.tramStop ?? view.stop;
      patch({ ride: next, stop });
      return;
    }
    if (next === "Tram" || (next === "Walk" && view.ride === "Stop")) {
      tramTime.current = -1;
    }
    patch({ ride: next, show: undefined, gallery: undefined });
  }, [view.ride, view.stop, patch, screen, film]);
  const open = useCallback((stop: number) => {
    if (street) world.current?.remember();
    if (exhibit && stop === 1) screen(0);
    else if (exhibit) onOpen(exhibits[stop].target);
    else onOpen(film ? "project-" + film.id : places[stop].url);
  }, [street, onOpen, film, exhibit, screen]);
  const select = useCallback((which: number) => {
    if (which === -2) ride("Tram", true);
    else if (which === -3) ride("Ferry");
    else if (which === -1) {
      if (view.ride !== "Map") ride("Map");
    } else if (focused && which === view.stop) open(which);
    else visit(which);
  }, [focused, view.stop, view.ride, ride, open, visit]);
  const focusScene = useCallback(() => {
    if (ready) world.current?.focus();
    else canvas.current?.focus({ preventScroll: true });
  }, [ready]);

  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState("");
  const caption = film?.title ?? exhibit?.title ?? (view.ride === "Tram" ? "Tram" : focused ? selected.name : view.ride);
  const capture = useCallback(() => {
    const frame = ready ? world.current?.postcard() : camera.current?.postcard();
    return frame && postcard(frame, caption);
  }, [ready, caption]);
  const save = useCallback(() => {
    const card = capture();
    if (card) savePostcard(card);
  }, [capture]);
  const copy = useCallback(async () => {
    if (copying) return;
    const card = capture();
    if (!card) return;
    setCopying(true);
    setCopyError("");
    try {
      await copyToScrapbook(card, "Finder Heights - " + caption + ".png", { requireSave: true });
      if (useWindowManager.getState().focusedWindowId === windowId) onOpen("scrapbook");
    } catch (error) {
      setCopyError(error instanceof Error && error.message === "Scrapbook is full"
        ? "Scrapbook is full. Remove a clip or save a postcard."
        : "Cannot copy to Scrapbook. Try Save postcard.");
    } finally {
      setCopying(false);
    }
  }, [capture, caption, copying, onOpen, windowId]);
  const fileMenu = useMemo(() => [
    { title: "Save postcard", action: save, disabled: loading },
    { title: "Copy postcard to Scrapbook", action: copy, disabled: loading || copying },
  ], [save, copy, loading, copying]);
  useFocusedAppMenu(windowId, [], fileMenu);

  useLayoutEffect(() => {
    if (ready !== false) return;
    const city = start(canvas.current!, () => ref.current, tramTime, onStop);
    camera.current = city;
    return () => {
      city.dispose();
      camera.current = null;
    };
  }, [ready, onStop]);
  useLayoutEffect(() => {
    if (active && !loading && (document.activeElement === document.body || app.current?.contains(document.activeElement)) &&
        !document.querySelector('button[aria-expanded="true"], [aria-modal="true"]')) {
      focusScene();
    }
  }, [active, focusScene, view.ride, loading]);
  useEffect(() => {
    function restore() {
      if (location.pathname !== "/finder-heights") return;
      const restored = loadView();
      const stop = world.current?.tramStop ?? camera.current?.tramStop;
      if (restored.ride === "Tram" && restored.stop !== stop) tramTime.current = -1;
      // Desktop restores focus in the same popstate event and then syncs the URL.
      flushSync(() => set((current) => ({ ...restored, paused: current.paused })));
    }
    window.addEventListener("popstate", restore, true);
    return () => window.removeEventListener("popstate", restore, true);
  }, []);
  useLayoutEffect(() => {
    if ((!active || !street) && drag.current) {
      drag.current = null;
      camera.current?.release();
    }
    ref.current = active ? view : { ...view, paused: true };
    camera.current?.refresh();
  }, [view, active, street]);
  useEffect(() => {
    const refocused = active && !wasActive.current;
    wasActive.current = active;
    if (!active) return;
    if (!refocused) {
      onRouteChange(query);
      return;
    }
    // Let popstate restore the destination before writing the last visible stop.
    const timer = window.setTimeout(() => onRouteChange(query), 0);
    return () => window.clearTimeout(timer);
  }, [active, query, onRouteChange]);

  useEffect(() => {
    if (!active) return;
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.target instanceof Element && e.target !== document.body && !app.current?.contains(e.target)) return;
      if (e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (firstPerson && (k.startsWith("arrow") || k === "w" || k === "enter")) return;
      if (k === "escape") {
        if (e.repeat) return;
        if (street || film) ride("Stop");
        else if (view.ride !== "Map") ride("Map");
        else onClose();
      } else if (k === " " && !(e.target instanceof HTMLButtonElement)) {
        if (!e.repeat) patch({ paused: !view.paused });
      } else if (k === "arrowleft" || (street && k === "arrowdown")) {
        step(-1);
      } else if (k === "arrowright" || (street && k === "arrowup")) {
        step(1);
      } else if (k === "n" && !e.repeat) patch({ night: !view.night });
      else if (k === "w") ride("Walk");
      else if (k === "t") ride("Tram");
      else if (k === "f") ride("Ferry");
      else if (k === "c") ride("Cinema");
      else if (k === "9" && !e.repeat) tour();
      else if (k === "m") ride("Map");
      else if (k === "enter" && !(e.target instanceof HTMLButtonElement)) {
        if (!e.repeat) {
          if (focused) open(view.stop);
          else ride("Walk");
        }
      } else return;
      e.stopPropagation();
      e.preventDefault();
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [active, view, focused, street, firstPerson, ride, step, open, onClose, patch, film, tour, ready]);

  function click(e: MouseEvent<HTMLCanvasElement>) {
    if (street) return;
    if (film || exhibit) open(view.stop);
    else select(camera.current?.pick(point(e)) ?? -1);
  }

  function begin(e: PointerEvent<HTMLCanvasElement>) {
    if (!street || !e.isPrimary || e.button !== 0 || !camera.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, from: camera.current.position, moved: false };
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary) return;
    const start = drag.current;
    if (start?.id === e.pointerId) {
      const dx = start.x - e.clientX;
      if (Math.abs(dx) > 5) start.moved = true;
      if (start.moved) camera.current?.walk(start.from + dx / (e.currentTarget.clientWidth * 0.6));
    }
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (start?.id !== e.pointerId || !camera.current) return;
    drag.current = null;
    if (start.moved) {
      const dx = start.x - e.clientX;
      const offset = camera.current.position - start.from;
      const step = Math.abs(dx) > 24 && Math.abs(offset) < 0.5 ? Math.sign(dx) : Math.round(offset);
      if (e.type === "pointerup") visit(Math.round(start.from) + step);
      camera.current.release();
    } else if (e.type === "pointerup") {
      const stop = camera.current.pick(point(e));
      if (stop >= 0) {
        visit(stop);
        open(stop);
      }
    }
  }

  const light = view.night ? "Day" : "Night";
  const playback = view.paused ? "Play" : "Pause";
  const hints = {
    Walk: ready ? "WASD to walk. Drag to look. E to enter." : "Drag to walk. Tap a door to enter.",
    Tram: !ready ? "Choose Map to see the whole island."
      : view.paused ? "Play to reach the next stop." : "Drag to look. E to get off.",
    Stop: "Walk here or open the building.",
    Map: ready ? "Pick a building. Drag to pan. Scroll to zoom." : "Pick a building or take a walk.",
    Ferry: "Choose Map to see the whole island.",
  };
  const touchHint = !film && !exhibit && ready && (view.ride === "Map" ? "Tap a building. Drag to pan. Pinch to zoom."
    : street ? "Stick to walk. Drag to look."
    : view.ride === "Tram" && !view.paused ? "Drag to look around." : null);

  return (
    <div className={s.window} ref={app}>
      <section className={s.page} aria-label="Finder Heights" inert={!active} aria-busy={loading}
        onKeyDown={(e) => e.stopPropagation()}>
        <nav aria-label="Explore Finder Heights" onClick={(e) => {
          if (e.detail && (e.target as Element).closest("button")) focusScene();
        }}>
          <div className={s.rides}>
            {routes.map((r) => (
              <button key={r} aria-pressed={(film ? "Cinema" : view.ride) === r}
                aria-keyshortcuts={firstPerson && r === "Walk" ? undefined : r[0]} onClick={() => ride(r)}>
                <Icon name={r} />{r}
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <MacButton onClick={() => patch({ night: !view.night })} aria-keyshortcuts="N" title={light} aria-label={light}>
              <Icon name={light} /><span className={s.actionName}>{light}</span>
            </MacButton>
            <MacButton onClick={() => patch({ paused: !view.paused })} title={playback} aria-label={playback}>
              <Icon name={playback} /><span className={s.actionName}>{playback}</span>
            </MacButton>
            <MacButton className={s.copyCard} onClick={copy} disabled={loading} aria-disabled={copying || undefined}
              title="Copy postcard to Scrapbook" aria-label="Copy postcard to Scrapbook">
              <Icon name="Copy postcard to Scrapbook" />
            </MacButton>
            <MacButton title="Save postcard" aria-label="Save postcard" onClick={save} disabled={loading}>
              <Icon name="Save postcard" /><span className={s.actionName}>Save postcard</span>
            </MacButton>
          </div>
        </nav>
        <div className={s.map}>
          {copyError && (
            <div className={s.copyError} role="alert">
              {copyError}
              <MacButton onClick={() => { setCopyError(""); focusScene(); }}>OK</MacButton>
            </div>
          )}
          {loading && <span className={s.loading} role="status">Loading Finder Heights…</span>}
          {ready === false ? (
            <canvas ref={canvas} data-scene="map" width="900" height="550" tabIndex={0} role="img"
              aria-label={film ? "Project Cinema · " + film.title : street ? "Drag to walk, use arrows to move and Enter to open a building" : "Select a building or use the arrow keys to visit a stop"}
              className={street ? s.street : undefined}
              onClick={click} onPointerDown={begin} onPointerMove={move}
              onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
            />
          ) : (
            <WorldCanvas ref={world} active={active} mode={view.ride} show={view.show} gallery={view.gallery}
              stop={view.stop} paused={view.paused} night={view.night} tramTime={tramTime}
              onStop={onStop} onRide={onRide} onOpen={open} onReady={setReady} onSelect={select}
            />
          )}
        </div>
        <div className={s.dock}>
          <div className={s.guidance}>
            {(film || view.ride === "Tram") && (
              <MacButton className={s.route} title="No. 9 Projects" aria-keyshortcuts="9" aria-pressed={!!exhibit}
                onClick={() => { tour(); focusScene(); }}>
                <span className={s.routeName}><Icon name="Tram" />No. 9 Projects</span>
              </MacButton>
            )}
            <p aria-live="polite">
              <span className={touchHint ? s.keys : undefined}>
                {film ? "Film " + (filmIndex + 1) + " of " + films.length
                  : exhibit ? selected.name : hints[view.ride]}
              </span>
              {touchHint && <span className={s.touch}>{touchHint}</span>}
            </p>
          </div>
          <div className={s.destination}>
            <div className={s.stops}>
              <button onClick={() => { step(-1); focusScene(); }} aria-label={film ? "Previous film" : "Previous stop"}>←</button>
              {film ? (
                <select aria-label="Choose a film" value={filmIndex}
                  onChange={(e) => { screen(+e.target.value); focusScene(); }}>
                  {films.map((project, i) => <option key={project.id} value={i}>{project.title}</option>)}
                </select>
              ) : (
                <select aria-label={exhibit ? "Choose an exhibit" : "Choose a stop"} value={focused ? view.stop : ""}
                  onChange={(e) => { visit(+e.target.value); focusScene(); }}>
                  <option disabled value="">Nine stops</option>
                  {exhibit ? lineNine.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)
                    : places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              )}
              <button onClick={() => { step(1); focusScene(); }} aria-label={film ? "Next film" : "Next stop"}>→</button>
            </div>
            <MacButton className={s.visit} aria-label={film ? "Open project " + film.title : exhibit ? "Open " + exhibit.title : undefined} onClick={() => focused ? open(view.stop) : visit(view.stop)}>
              {focused ? "Open" : "Visit"}
            </MacButton>
          </div>
        </div>
      </section>
    </div>
  );
}
