import {
  lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type MouseEvent, type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import { copyToScrapbook, type ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { DiskIcon } from "../Scrapbook/DiskIcon";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useWindowManager } from "../../store/useWindowManager";
import { useFileSystem } from "../../store/useFileSystem";
import { portfolio } from "../../data/portfolio";
import { appPath } from "../../utils/appPath";
import { useCitySelection } from "./CitySelection";
import { Arrange } from "./Arrange";
import { usePrintArrangement } from "./usePrintArrangement";
import { useFlipbookShow, type FlipbookShow } from "./flipbookShow";
import { shopWindows } from "./shopWindows";
import { Filmstrip } from "./filmstrip/Filmstrip";
import { useFilmstrip } from "./filmstrip/useFilmstrip";
import { useStereoShot, type StereoPrint } from "./stereo/useStereoShot";
import { useMotionCard } from "./MotionCardCapture";
import { MotionCardCounter, MotionCardPreview } from "./MotionCardPreview";
import { RouteGuide } from "./RouteGuide";
import { CityIcon } from "./CityIcon";
import { freezeFrame, printStrip, saveStrip } from "./filmstrip/print";
import { exhibits, lineNine } from "./exhibits";
import { places } from "./island";
import { loadView, postcard, savePostcard, routeQuery, start, type Ride, type View } from "./camera";
import WorldCanvas, { type WorldHandle } from "./WorldCanvas";
import { MacButton } from "../UIKit/MacButton";
import { isPickerOpen, MacSelect } from "../UIKit/PopupSelect";
import s from "./FinderHeights.module.scss";

type CityPanel = "guide" | "paper" | StereoPrint | {
  street: readonly ScrapbookClip[];
  guest: readonly ScrapbookClip[] | null;
};

const Stereo = lazy(() => import("./stereo/Stereo").catch(() => ({
  default: ({ onClose }: { onClose: () => void }) => (
    <div role="alert" className={s.modelLoading}>
      Cannot open the photo. Reconnect and reload.
      <MacButton onClick={onClose}>Done</MacButton>
    </div>
  ),
})));

const NightLine = lazy(() => import("../Scrapbook/nightLine/NightLine").catch(() => ({
  default: ({ onClose }: { onClose: () => void }) => (
    <div role="alert" className={s.modelLoading}>
      Cannot open Night Line. Reconnect and reload.
      <MacButton onClick={onClose}>Back</MacButton>
    </div>
  ),
})));

const PaperModel = lazy(() => import("./paperModel/PaperModel").catch(() => ({
  default: ({ onClose }: { onClose: () => void }) => (
    <div role="alert" className={s.modelLoading}>
      Cannot open Paper Model. Reconnect and reload.
      <MacButton onClick={onClose}>Done</MacButton>
    </div>
  ),
})));

const routes = ["Map", "Walk", "Tram", "Ferry", "Cinema"] as const;
const films = portfolio.projects;
const noPrints: readonly ScrapbookClip[] = [];

type Props = {
  windowId: string;
  active: boolean;
  onClose: () => void;
  onOpen: (slug: string, doorRect?: () => DOMRect | null) => void;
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
  const source = useCitySelection();
  const exhibition = usePictureDisk((state) => state.exhibition);
  const eject = usePictureDisk((state) => state.eject);
  const [route, set] = useState(loadView);
  const pending = useFlipbookShow((state) => state.pending);
  const [premiere, setPremiere] = useState<View & { show: FlipbookShow }>();
  const clip = premiere?.show;
  const view = premiere ?? route;
  const [panel, setPanel] = useState<CityPanel>();
  const panelOpen = panel !== undefined;
  const line = typeof panel === "object" && "street" in panel ? panel : undefined;
  useLayoutEffect(() => {
    if (line?.guest && line.guest !== exhibition) setPanel(undefined);
  }, [line, exhibition]);
  const [punched, setPunched] = useState<readonly string[]>([]);
  const returnFocus = useRef<HTMLElement | null>(null);
  const app = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<ReturnType<typeof start> | null>(null);
  const world = useRef<WorldHandle>(null);
  const arrangement = usePrintArrangement(source, !!exhibition, view.night);
  const { pictures, onPrints, appliedFrom } = arrangement;
  const [arrangeOpen, setArrangeOpen] = useState<"pointer" | "keyboard" | false>(false);
  const [viewing, setViewing] = useState<{ source: readonly ScrapbookClip[]; index: number }>();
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
  const prints = ready && street ? arrangement.prints : noPrints;
  const print = viewing && (viewing.source === source || viewing.source === appliedFrom) && prints[viewing.index]
    ? viewing.index : undefined;
  const arranging = !!arrangeOpen && print !== undefined;
  const updating = print !== undefined && arrangement.busy;
  const captureBusy = loading || updating;
  const firstPerson = ready && (street || view.ride === "Tram");
  const focused = view.ride === "Stop" || street || firstPerson || !!exhibit;
  const query = routeQuery(route);
  const patch = useCallback((change: Partial<View>) => {
    if (premiere && !change.ride) {
      setPremiere({ ...premiere, ...change, show: premiere.show });
      return;
    }
    setPremiere(undefined);
    set((old) => ({ ...old, ...change }));
  }, [premiere]);
  const edit = useCallback(() => {
    if (!premiere) return;
    setPremiere(undefined);
    const { editorId } = premiere.show;
    const manager = useWindowManager.getState();
    if (!manager.windows[editorId]) return;
    manager.focusWindow(editorId);
    useFileSystem.getState().setActive(editorId);
  }, [premiere]);
  useLayoutEffect(() => {
    if (!active || !pending || useFlipbookShow.getState().pending !== pending) return;
    useFlipbookShow.setState({ pending: null });
    if (!useWindowManager.getState().windows[pending.editorId]) return;
    if (usePictureDisk.getState().visitRequested) usePictureDisk.setState({ visitRequested: false });
    returnFocus.current = null;
    setPanel(undefined);
    setPremiere({
      show: pending, ride: "Stop", stop: 1, night: true,
      paused: matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, [active, pending]);
  useEffect(() => {
    if (!premiere) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => {
      if (motion.matches) setPremiere((view) => view && { ...view, paused: true });
    };
    motion.addEventListener("change", pause);
    const unsubscribe = useWindowManager.subscribe((state) => {
      if (!state.windows[premiere.show.editorId]) setPremiere(undefined);
    });
    return () => {
      motion.removeEventListener("change", pause);
      unsubscribe();
    };
  }, [premiere]);
  const showPrint = useCallback((index: number) => {
    setViewing({ source, index });
    patch({ ride: "Walk", stop: shopWindows[index][0], show: undefined, gallery: undefined });
  }, [source, patch]);
  const exitPrint = useCallback(() => {
    setArrangeOpen(false);
    setViewing(undefined);
  }, []);
  useLayoutEffect(() => {
    if (active && exhibition && usePictureDisk.getState().visitRequested) {
      usePictureDisk.setState({ visitRequested: false });
      setPanel(undefined);
      setArrangeOpen(false);
      showPrint(0);
    } else if (viewing && viewing.source === appliedFrom) {
      setViewing({ source, index: viewing.index });
    } else if (viewing && (route.ride !== "Walk" || viewing.source !== source || route.stop !== shopWindows[viewing.index][0])) {
      exitPrint();
    }
  }, [active, exhibition, source, appliedFrom, showPrint, exitPrint, viewing, route.ride, route.stop]);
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
    if (premiere || updating) return;
    if (print !== undefined) showPrint((print + direction + prints.length) % prints.length);
    else if (film) screen(filmIndex + direction);
    else if (exhibit) visit(lineNine[wrap(lineNine.indexOf(exhibit) + direction)].id);
    else visit(view.stop + direction);
  }, [premiere, updating, print, prints.length, showPrint, film, filmIndex, screen, exhibit, visit, view.stop]);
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
      if (next === "Walk") exitPrint();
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
  }, [view.ride, view.stop, patch, screen, film, exitPrint]);
  const open = useCallback((stop: number) => {
    if (premiere) return edit();
    if (street) world.current?.remember();
    if (exhibit && stop === 1) screen(0);
    else if (exhibit) onOpen(exhibits[stop].target);
    else onOpen(film ? "project-" + film.id : places[stop].url,
      street ? () => world.current?.doorRect(stop) ?? camera.current?.doorRect(stop) ?? null : undefined);
  }, [premiere, edit, street, onOpen, film, exhibit, screen]);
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
  const showPanel = useCallback((kind: CityPanel) => {
    const target = document.activeElement;
    returnFocus.current = target instanceof HTMLElement && app.current?.contains(target) ? target : null;
    setPanel(kind);
  }, []);
  const showGuide = useCallback(() => showPanel("guide"), [showPanel]);
  const showModel = useCallback(() => showPanel("paper"), [showPanel]);
  const showLine = useCallback(() => {
    if (pictures.length) showPanel({ street: pictures, guest: exhibition });
  }, [showPanel, pictures, exhibition]);
  const closePanel = useCallback(() => setPanel(undefined), []);
  function rideHere(stop: number) {
    returnFocus.current = null;
    setPanel(undefined);
    tramTime.current = -1;
    patch({ ride: "Tram", gallery: true, stop, show: undefined });
  }
  function showCinema() {
    returnFocus.current = null;
    setPanel(undefined);
    ride("Cinema");
  }
  const punch = useCallback((film: string) => {
    setPunched((old) => old.includes(film) ? old : [...old, film]);
  }, []);

  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [filmstripOpen, setFilmstripOpen] = useState(false);
  const { frames, retake, select: setRetake, expose, edit: editStrip, previous } = useFilmstrip(!!exhibition);
  const caption = premiere ? "Flipbook" : film?.title ?? exhibit?.title ?? (view.ride === "Tram" ? "Tram" : focused ? selected.name : view.ride);
  const recordScene = useCallback<WorldHandle["record"]>((title, signal, progress) => {
    const source = ready ? world.current : camera.current;
    if (!source) return Promise.reject(new Error("Camera unavailable"));
    return source.record(title, signal, progress);
  }, [ready]);
  const canRecord = active && !panelOpen && !loading && !view.paused && print === undefined;
  const { capture: motion, start: startRecording, cancel: cancelRecording } = useMotionCard(
    canRecord, view.show ?? (view.gallery ? "No. 9" : view.ride), recordScene, setCopyError,
  );
  const preview = motion && "card" in motion ? motion : undefined;
  const recording = motion && "progress" in motion ? motion : undefined;
  const isRecording = recording !== undefined;
  const motionBusy = motion !== undefined;
  const exploring = active && !panelOpen && !preview;
  const canShoot = Boolean(exploring && street && ready && !arranging && !view.show && !motionBusy && !captureBusy);
  const { developing, snap: shoot, cancel: cancelStereo } = useStereoShot(
    world, canShoot, selected.name, showPanel, setCopyError,
  );
  const record = useCallback(() => {
    if (!canRecord || motionBusy || document.hidden) return;
    setCopyError("");
    void startRecording(exhibit ? "No. 9 / " + exhibit.title : caption);
    focusScene();
  }, [canRecord, motionBusy, startRecording, exhibit, caption, focusScene]);
  const cancelTake = useCallback(() => {
    cancelRecording();
    focusScene();
  }, [cancelRecording, focusScene]);
  const scene = useCallback(() => ready ? world.current?.postcard() : camera.current?.postcard(), [ready]);
  const capture = useCallback(() => {
    const frame = scene();
    return frame && postcard(frame, caption);
  }, [scene, caption]);
  const save = useCallback(() => {
    const card = capture();
    if (card) savePostcard(card);
  }, [capture]);
  const sendToScrapbook = useCallback(async (card: HTMLCanvasElement, kind: "postcard" | "strip") => {
    if (copying) return;
    setCopying(true);
    setCopyError("");
    const strip = kind === "strip";
    try {
      const name = strip ? "Filmstrip" : caption;
      await copyToScrapbook(card, "Finder Heights - " + name + ".png", { requireSave: true });
      if (useWindowManager.getState().focusedWindowId === windowId) onOpen("scrapbook");
    } catch (error) {
      setCopyError(error instanceof Error && error.message === "Scrapbook is full"
        ? "Scrapbook is full. Remove a clip or save " + (strip ? "the strip." : "a postcard.")
        : "Cannot copy to Scrapbook. Try " + (strip ? "Save PNG." : "Save postcard."));
    } finally {
      setCopying(false);
    }
  }, [copying, onOpen, windowId, caption]);
  const copy = useCallback(() => {
    if (copying) return;
    const card = capture();
    if (card) return sendToScrapbook(card, "postcard");
  }, [capture, copying, sendToScrapbook]);
  const snap = useCallback(() => {
    if (captureBusy || (frames.length === 3 && retake === undefined)) return;
    try {
      const source = scene();
      if (!source) throw new Error();
      const mode = view.show ? "Cinema" : exhibit ? "Line 9" : view.ride;
      const frame = freezeFrame(source, mode, caption, view.night);
      expose(frame);
      setCopyError("");
      focusScene();
    } catch {
      setCopyError("Cannot take a picture. Try again.");
    }
  }, [captureBusy, frames, retake, scene, view.show, exhibit, view.ride, view.night, caption, focusScene, expose]);
  function exportStrip(destination: "scrapbook" | "png") {
    try {
      const strip = printStrip(frames);
      if (destination === "scrapbook") void sendToScrapbook(strip, "strip");
      else saveStrip(strip);
    } catch {
      setCopyError("Cannot print the strip. Try again.");
    }
  }
  const fileMenu = useMemo(() => [
    { title: "Route Guide…", action: showGuide, disabled: panelOpen || motionBusy },
    { title: "Paper Model…", action: showModel, disabled: panelOpen || motionBusy },
    { title: "Night Line…", action: showLine, disabled: panelOpen || motionBusy || !pictures.length || arrangement.locked },
    { title: "Save postcard", action: save, disabled: captureBusy || panelOpen || !!preview },
    { title: "Record postcard…", action: record, disabled: !canRecord || motionBusy },
    { title: "Stereo photo…", action: shoot, disabled: !canShoot || developing },
    { title: "Copy postcard to Scrapbook", action: copy, disabled: captureBusy || copying || panelOpen || !!preview },
  ], [showGuide, showModel, showLine, pictures.length, arrangement.locked, shoot, canShoot, developing, panelOpen, preview, save, record, canRecord, motionBusy, copy, captureBusy, copying]);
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
    if (!exploring || loading || document.querySelector('button[aria-expanded="true"], [aria-modal="true"]')) return;
    const previous = returnFocus.current;
    returnFocus.current = null;
    if (previous?.isConnected && !previous.matches(":disabled")) {
      previous.focus({ preventScroll: true });
      return;
    }
    const target = document.activeElement;
    const onFrame = (print !== undefined || clip) && target?.getAttribute("data-window-id") === windowId &&
      target === app.current?.closest("[data-window-id]");
    if (target === document.body || onFrame || app.current?.contains(target)) focusScene();
  }, [exploring, focusScene, view.ride, loading, print, clip, windowId]);
  useEffect(() => {
    function restore() {
      setPanel(undefined);
      setPremiere(undefined);
      if (location.pathname !== appPath("finder-heights")) return;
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
    if ((!exploring || !street) && drag.current) {
      drag.current = null;
      camera.current?.release();
    }
    ref.current = exploring ? view : { ...view, paused: true };
    camera.current?.refresh();
  }, [view, exploring, street]);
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
    if (!active || preview) return;
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.target instanceof Element && e.target !== document.body && !app.current?.contains(e.target)) return;
      if (isPickerOpen(e.target)) return;
      const k = e.key.toLowerCase();
      if (developing && k === "escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelStereo();
        focusScene();
        return;
      }
      if (isRecording && k === "escape") {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) cancelTake();
        return;
      }
      if (panelOpen) {
        if (k === "escape") {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) setPanel(undefined);
        }
        return;
      }
      if (e.target instanceof HTMLSelectElement && !(print !== undefined && e.key === "Escape")) return;
      if (print !== undefined && (k === "arrowleft" || k === "arrowright" || k === "escape")) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        if (k === "escape") {
          if (arranging) setArrangeOpen(false);
          else exitPrint();
        } else step(k === "arrowleft" ? -1 : 1);
        focusScene();
        return;
      }
      if (firstPerson && (k.startsWith("arrow") || k === "w" || k === "enter")) return;
      if (k === "r" && !e.isComposing && !e.shiftKey && canRecord) {
        if (!e.repeat) record();
      } else if (k === "p" && e.shiftKey && canShoot && !e.isComposing) {
        if (!e.repeat) shoot();
      } else if (k === "p" && !e.shiftKey && filmstripOpen && !e.isComposing) {
        if (!e.repeat) snap();
      } else if (k === "escape") {
        if (e.repeat) return;
        if (premiere) setPremiere(undefined);
        else if (street || film) ride("Stop");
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
  }, [active, preview, developing, cancelStereo, canShoot, shoot, isRecording, canRecord, record, cancelTake, panelOpen, view, focused, street, firstPerson, ride, step, open, onClose, patch, film, premiere, tour, ready, filmstripOpen, snap, print, arranging, exitPrint, focusScene]);

  function click(e: MouseEvent<HTMLCanvasElement>) {
    if (street) return;
    if (view.show || exhibit) open(view.stop);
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
  const touchHint = print === undefined && !film && !exhibit && ready && (view.ride === "Map" ? "Tap a building. Drag to pan. Pinch to zoom."
    : street ? "Stick to walk. Drag to look."
    : view.ride === "Tram" && !view.paused ? "Drag to look around." : null);

  return (
    <div className={s.window} ref={app} data-panel={panelOpen || undefined} style={{ position: "relative" }}>
      <section className={s.page} aria-label="Finder Heights" inert={!exploring} aria-busy={loading}
        aria-keyshortcuts={canRecord && !motionBusy ? "R" : undefined}
        onKeyDown={(e) => e.stopPropagation()}>
        <span className={s.recordStatus} role="status">{isRecording ? "Recording postcard. Escape cancels." : ""}</span>
        <nav aria-label="Explore Finder Heights" onClick={(e) => {
          if (e.detail && (e.target as Element).closest("button")) focusScene();
        }}>
          <div className={s.rides}>
            {routes.map((r) => (
              <button type="button" key={r} aria-pressed={(view.show ? "Cinema" : view.ride) === r}
                aria-keyshortcuts={firstPerson && r === "Walk" ? undefined : r[0]} onClick={() => ride(r)}>
                <CityIcon name={r} />{r}
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <MacButton onClick={() => patch({ night: !view.night })} aria-keyshortcuts="N" title={light} aria-label={light}>
              <CityIcon name={light} /><span className={s.actionName}>{light}</span>
            </MacButton>
            <MacButton onClick={() => patch({ paused: !view.paused })} title={playback} aria-label={playback}>
              <CityIcon name={playback} /><span className={s.actionName}>{playback}</span>
            </MacButton>
            <MacButton iconOnly title="Filmstrip" aria-label="Filmstrip" aria-pressed={filmstripOpen}
              onClick={() => { setArrangeOpen(false); setFilmstripOpen(!filmstripOpen); setRetake(undefined); }}>
              <CityIcon name="Filmstrip" />
            </MacButton>
            <MacButton iconOnly onClick={copy} disabled={captureBusy} aria-disabled={copying || undefined}
              title="Copy postcard to Scrapbook" aria-label="Copy postcard to Scrapbook">
              <CityIcon name="Copy" />
            </MacButton>
            <MacButton title="Save postcard" aria-label="Save postcard" onClick={save} disabled={captureBusy}>
              <CityIcon name="Postcard" /><span className={s.actionName}>Save postcard</span>
            </MacButton>
          </div>
        </nav>
        <div>
          {filmstripOpen && <Filmstrip frames={frames} retake={retake} onSelect={setRetake} onEdit={editStrip} undo={previous?.label}
            loading={captureBusy} copying={copying} onSnap={snap} onExport={exportStrip} focusScene={focusScene} />}
          {arranging && <Arrange arrangement={arrangement} index={print} focusOnOpen={arrangeOpen === "keyboard"}
            tram={<CityIcon name="Tram" />} onNightLine={showLine} onFirst={() => showPrint(0)} />}
        </div>
        <div className={s.map}>
          {copyError && (
            <div className={s.copyError} role="alert">
              {copyError}
              <MacButton onClick={() => { setCopyError(""); focusScene(); }}>OK</MacButton>
            </div>
          )}
          {developing && <span className={s.loading} role="status">Exposing stereo photo…</span>}
          {loading && <span className={s.loading} role="status">Loading Finder Heights…</span>}
          {ready === false ? (
            <canvas ref={canvas} data-scene="map" width="900" height="550" tabIndex={0} role="img"
              aria-label={premiere ? "Flipbook Cinema" : film ? "Project Cinema · " + film.title : street ? "Drag to walk, use arrows to move and Enter to open a building" : "Select a building or use the arrow keys to visit a stop"}
              className={street ? s.street : undefined}
              onClick={click} onPointerDown={begin} onPointerMove={move}
              onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
            />
          ) : (
            <WorldCanvas ref={world} pictures={pictures} active={exploring} mode={view.ride} show={view.show} gallery={view.gallery}
              print={print} onPrints={onPrints} onExitPrint={exitPrint}
              stop={view.stop} paused={view.paused} night={view.night} tramTime={tramTime}
              onStop={onStop} onRide={onRide} onOpen={open} onReady={setReady} onSelect={select}
            />
          )}
          {canShoot && !copyError && !developing && print === undefined && (
            <button type="button" className={s.mapTool} aria-label="Stereo photo" aria-keyshortcuts="Shift+P"
              aria-haspopup="dialog" title="Stereo photo (Shift+P)" onClick={shoot}>
              <CityIcon name="Stereo" />
              <span>Stereo</span>
            </button>
          )}
          {!view.show && !copyError && (view.ride === "Map" || view.ride === "Stop") && !motionBusy && (
            <>
              <button type="button" className={s.mapTool} aria-label="Route Guide" aria-haspopup="dialog"
                title="Route Guide" onClick={showGuide}>
                <CityIcon name="Ticket" />
                <span>Route Guide</span>
              </button>
              <button type="button" className={s.mapTool} aria-label="Paper Model" aria-haspopup="dialog"
                title="Paper Model" onClick={showModel}>
                <CityIcon name="Paper" />
                <span>Paper Model</span>
              </button>
            </>
          )}
        </div>
        {premiere ? (
          <div className={s.dock}>
            {recording ? <MotionCardCounter progress={recording.progress} onCancel={cancelTake} /> : <span className={s.premiere} role="status">
              Flipbook <span>· {premiere.show.frames.length} frames </span>· {premiere.show.fps} fps
            </span>}
            <div className={s.destination}>
              <MacButton className={s.visit} aria-keyshortcuts="Escape" onClick={() => { setPremiere(undefined); focusScene(); }}>
                Done
              </MacButton>
              <MacButton className={s.visit} onClick={edit}>Edit</MacButton>
            </div>
          </div>
        ) : <div className={s.dock}>
          <div className={s.guidance}>
            {exhibition && (
              <MacButton className={s.eject} aria-label="Eject disk" onClick={() => { eject(); focusScene(); }}>
                <span className={s.routeName}>
                  <DiskIcon size={22} />
                  Eject disk
                  {prints.length === 0 && <span className={s.diskStatus}>
                    {ready === false ? "Needs WebGL" : exhibition.length + (exhibition.length === 1 ? " print" : " prints")}
                  </span>}
                </span>
              </MacButton>
            )}
            {prints.length > 0 && print === undefined && (
              <MacButton className={s.browse} onClick={() => { showPrint(0); focusScene(); }}>
                Prints ({prints.length})
              </MacButton>
            )}
            {print !== undefined && (
              <MacButton className={s.browse} aria-pressed={arranging}
                aria-keyshortcuts={arranging ? "Escape" : undefined}
                onClick={(event) => {
                  setFilmstripOpen(false);
                  setArrangeOpen(arranging ? false : event.detail ? "pointer" : "keyboard");
                }}>
                Arrange
              </MacButton>
            )}
            {(film || view.ride === "Tram") && (
              <MacButton className={s.route} title="No. 9 Projects" aria-keyshortcuts="9" aria-pressed={!!exhibit}
                onClick={() => { tour(); focusScene(); }}>
                <span className={s.routeName}><CityIcon name="Tram" />No. 9 Projects</span>
              </MacButton>
            )}
            {recording ? <MotionCardCounter progress={recording.progress} onCancel={cancelTake} /> : <p aria-live="polite">
              <span className={touchHint ? s.keys : undefined}>
                {print !== undefined ? selected.name + (arranging ? " · Esc to close" : " · Esc to walk")
                  : film ? "Film " + (filmIndex + 1) + " of " + films.length
                  : exhibit ? selected.name : hints[view.ride]}
              </span>
              {touchHint && <span className={s.touch}>{touchHint}</span>}
            </p>}
          </div>
          <div className={s.destination}>
            <div className={s.stops}>
              <button type="button" onClick={() => { step(-1); focusScene(); }} aria-label={print !== undefined ? "Previous print" : film ? "Previous film" : "Previous stop"}
                disabled={updating || (print !== undefined && prints.length === 1)} aria-keyshortcuts={print !== undefined ? "ArrowLeft" : undefined}>
                <CityIcon name="Arrow" />
              </button>
              {print !== undefined ? (
                <MacSelect aria-label="Choose a print" value={print} title={prints[print].name} disabled={updating}
                  onChange={(e) => { showPrint(+e.target.value); focusScene(); }}>
                  {prints.map((item, i) => <option key={item.id} value={i}>{i + 1}/{prints.length} {item.name}</option>)}
                </MacSelect>
              ) : film ? (
                <MacSelect aria-label="Choose a film" value={filmIndex} title={film.title}
                  onChange={(e) => { screen(+e.target.value); focusScene(); }}>
                  {films.map((project, i) => <option key={project.id} value={i}>{project.title}</option>)}
                </MacSelect>
              ) : (
                <MacSelect aria-label={exhibit ? "Choose an exhibit" : "Choose a stop"} value={focused ? view.stop : ""}
                  title={exhibit ? exhibit.title : focused ? selected.name : undefined}
                  onChange={(e) => { visit(+e.target.value); focusScene(); }}>
                  <option disabled value="">Nine stops</option>
                  {exhibit ? lineNine.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)
                    : places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </MacSelect>
              )}
              <button type="button" onClick={() => { step(1); focusScene(); }} aria-label={print !== undefined ? "Next print" : film ? "Next film" : "Next stop"}
                disabled={updating || (print !== undefined && prints.length === 1)} aria-keyshortcuts={print !== undefined ? "ArrowRight" : undefined}>
                <CityIcon name="Arrow" />
              </button>
            </div>
            {print !== undefined ? (
              <MacButton className={s.visit} aria-keyshortcuts={arranging ? undefined : "Escape"} onClick={() => { exitPrint(); focusScene(); }}>
                Done
              </MacButton>
            ) : <MacButton className={s.visit} aria-label={film ? "Open project " + film.title : exhibit ? "Open " + exhibit.title : undefined} onClick={() => focused ? open(view.stop) : visit(view.stop)}>
              {focused ? "Open" : "Visit"}
            </MacButton>}
          </div>
        </div>}
      </section>
      {line && (
        <div className={s.lineRoom}>
          <Suspense fallback={<div className={s.modelLoading} role="status">Opening Night Line…</div>}>
            <NightLine initial="street" street={line.street} active={active} onClose={closePanel} />
          </Suspense>
        </div>
      )}
      {typeof panel === "object" && "views" in panel && (
        <Suspense fallback={<div className={s.modelLoading} role="status">Opening stereo photo…</div>}>
          <Stereo shot={panel} active={active} onClose={() => setPanel(undefined)} />
        </Suspense>
      )}
      {panel === "paper" && (
        <Suspense fallback={<div className={s.modelLoading} role="status">Opening Paper Model…</div>}>
          <PaperModel active={active} pictures={pictures} initialPicture={print === undefined ? undefined : prints[print]} initialNight={view.night}
            onClose={() => setPanel(undefined)} />
        </Suspense>
      )}
      {panel === "guide" && <RouteGuide active={active} initialStop={lineNine.find((stop) => film && stop.film === film.id)?.id ?? view.stop}
        punched={punched} onPunch={punch} onOpen={onOpen} onCinema={showCinema}
        onRide={rideHere} onClose={() => setPanel(undefined)} />}
      {preview && active && <MotionCardPreview card={preview.card} caption={preview.caption} onClose={cancelRecording} />}
    </div>
  );
}
