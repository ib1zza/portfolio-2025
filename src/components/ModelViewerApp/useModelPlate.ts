import { useCallback, useEffect, useRef, useState } from "react";

import { loadStl, type StlMesh } from "../../features/modelViewer/stl";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import type { DiskPicture } from "../../features/scrapbook/disk";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { appPath } from "../../utils/appPath";
import { saveFile } from "../FinderHeights/saveFile";
import type { ReliefTools } from "../ProjectModelViewer/ReliefViewer";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { landscapePlate, readLandscape, type Landscape } from "./terrain";

type Plate = { title: string; id: string; mesh: StlMesh; landscape?: Landscape };
type Output = "png" | "book" | "city" | "loop";

function initialLandscape() {
  return location.pathname === appPath("model-viewer") ? readLandscape(location.search) : null;
}

function downloadName(name: string) {
  return name.replace(/[<>\\/:*?"|\p{Cc}\p{Cf}]/gu, "").slice(0, 95).trim() || "Model";
}

function setSource(source?: Landscape) {
  if (location.pathname !== appPath("model-viewer")) return;
  const url = new URL(location.href);
  if (source) {
    url.searchParams.set("terrain", source.id);
    url.searchParams.set("width", String(source.width));
    url.searchParams.set("lift", String(source.lift));
  } else if (url.searchParams.has("terrain")) {
    for (const key of ["terrain", "width", "lift"]) url.searchParams.delete(key);
  }
  history.replaceState(history.state, "", url);
}

export function useModelPlate(windowId: string, active: boolean) {
  const { openWindowAnimated } = useWindowOpenAnimation();
  const [first] = useState(initialLandscape);
  const [starting, setStarting] = useState(Boolean(first));
  const [plate, setPlate] = useState<Plate | null>(null);
  const [localStl, setLocalStl] = useState<File | null>(null);
  const [tools, setTools] = useState<ReliefTools | null>(null);
  const [operation, setOperation] = useState<"opening" | Output | null>(first ? "opening" : null);
  const busy = operation !== null;
  const [message, setMessage] = useState("");
  const [light, setLight] = useState(315);
  const [replace, setReplace] = useState<DiskPicture | null>(null);
  const work = useRef<AbortController | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const clear = useCallback(() => {
    work.current?.abort();
    setOperation(null);
    setReplace(null);
    setMessage("");
  }, []);

  function cancelOpen() {
    clear();
    setStarting(false);
    setSource(plate?.landscape);
  }

  const close = useCallback((forget = true) => {
    setStarting(false);
    clear();
    if (forget) setLocalStl(null);
    setPlate(null);
    setTools(null);
    setSource();
  }, [clear]);

  const open = useCallback(async (source: Landscape | File) => {
    clear();
    const controller = new AbortController();
    work.current = controller;
    setOperation("opening");
    setMessage("Reading model…");
    const { signal } = controller;
    try {
      const item = source instanceof File
        ? { id: "import", title: downloadName(source.name.replace(/\.stl$/i, "")), mesh: await loadStl(source, signal) }
        : await landscapePlate(source, signal);
      signal.throwIfAborted();
      if (source instanceof File) setLocalStl(source);
      setSource(source instanceof File ? undefined : source);
      setMessage("");
      setTools(null);
      setLight(315);
      setPlate(item);
    } catch (reason) {
      if (!signal.aborted) {
        setMessage(reason instanceof Error ? reason.message : "Cannot open the model.");
      }
    } finally {
      if (!signal.aborted) {
        setStarting(false);
        setOperation(null);
      }
    }
  }, [clear]);

  useEffect(() => {
    let disposed = false;
    // Strict Mode can clean up the first mount before the terrain request starts.
    if (first) queueMicrotask(() => {
      if (!disposed) void open(first);
    });
    return () => {
      disposed = true;
      work.current?.abort();
    };
  }, [first, open]);

  useEffect(() => {
    const current = plate?.landscape;
    function restore() {
      const wanted = initialLandscape();
      if (!wanted) return;
      if (current?.id === wanted.id && current.width === wanted.width && current.lift === wanted.lift) return;
      void open(wanted);
    }
    if (active && current && !initialLandscape()) setSource(current);
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [plate, active, open]);

  const show = useCallback((picture: DiskPicture) => {
    const { items, setActive } = useFileSystem.getState();
    const city = items.finderHeights;
    setReplace(null);
    if (!city) {
      setMessage("Finder Heights is missing from Applications.");
      return;
    }
    const drive = usePictureDisk.getState();
    drive.insert([picture]);
    drive.exhibit();
    openWindowAnimated({
      id: city.id, title: city.name, parentId: city.id,
      openerWindowId: windowId,
      sourceRect: () => stage.current?.getBoundingClientRect() ?? null,
      ...getItemWindowOpenConfig(city),
    });
    setActive(city.id);
  }, [openWindowAnimated, windowId]);

  const take = useCallback(async (mode: Output) => {
    if (!tools || !plate || busy) return;
    clear();
    const controller = new AbortController();
    const { signal } = controller;
    work.current = controller;
    setOperation(mode);
    try {
      if (mode === "loop") {
        const {lightLoop} = await import("./lightLoop");
        const animation = await lightLoop(tools, light, signal, setMessage);
        signal.throwIfAborted();
        saveFile(animation, plate.title + " - Light.gif");
        setMessage("36 frames, one turn of the light.");
        return;
      }
      const canvas = await tools.capture(signal);
      signal.throwIfAborted();
      const name = plate.title + ".png";
      if (mode === "png") {
        const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
        signal.throwIfAborted();
        if (!file) throw new Error("Could not save this view.");
        saveFile(file, name);
        setMessage("Saved a 512 × 512 picture.");
        return;
      }
      const picture = { name, dataUrl: canvas.toDataURL("image/png") };
      if (mode === "book") {
        const append = () => {
          signal.throwIfAborted();
          useScrapbook.getState().addClip(picture, { requireSave: true, skipDuplicate: true });
        };
        if (navigator.locks) await navigator.locks.request("portfolio-2025-scrapbook", { signal }, append);
        else append();
        if (!signal.aborted) setMessage("Copied to Scrapbook.");
        return;
      }
      const pictures = usePictureDisk.getState().pictures;
      if (pictures.length && (pictures.length > 1 || pictures[0].dataUrl !== picture.dataUrl)) setReplace(picture);
      else show(picture);
    } catch {
      if (!signal.aborted) setMessage(mode === "book"
        ? "Cannot copy. Check Scrapbook space and browser storage." : "Could not capture this view. Try again.");
    } finally { if (!signal.aborted) setOperation(null); }
  }, [busy, clear, plate, show, tools, light]);

  useEffect(() => {
    if (operation !== "loop") return;
    if (!active) {
      clear();
      return;
    }
    const hide = () => { if (document.hidden) clear(); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [active, operation, clear]);

  return { plate, localStl, starting, cancelOpen, tools, operation, setTools, busy, message, setMessage, open, close, clear, take, stage,
    light, setLight, replace, setReplace, show };
}
