import { useCallback, useEffect, useState } from "react";

import type { DiskPicture } from "../../features/scrapbook/disk";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useFileSystem } from "../../store/useFileSystem";
import { useWindowManager } from "../../store/useWindowManager";
import { appPath } from "../../utils/appPath";

const prefix = "#studio-v1?";

function isPrintPack() {
  if (!location.hash.startsWith(prefix)) return false;
  const rows = location.hash.slice(prefix.length).split("&");
  return rows.every((row) => row.startsWith("print="));
}

function initialOrigin() {
  const configured = import.meta.env.VITE_WORK_INDEX_URL;
  if (!configured || !isPrintPack()) return;
  if (location.pathname !== appPath() && location.pathname !== appPath().slice(0, -1)) return;
  try {
    const url = new URL(configured);
    if (configured !== url.origin && configured !== url.origin + "/") return;
    if (url.hostname.includes("*") || url.origin === location.origin) return;
    const local = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(url.hostname);
    if (url.protocol === "https:" || (local && url.protocol === "http:")) return url.origin;
  } catch {
    return;
  }
}

function receiveDisk(origin: string, lifetime: AbortSignal, showError: () => void) {
  if (!isPrintPack()) return;
  const recipes = location.hash.slice(prefix.length);
  history.replaceState(history.state, "", location.pathname + location.search);
  const rows = recipes.split("&");
  if (
    recipes.length > 4096 ||
    rows.length > 6 ||
    rows.some((row) => !/^print=[!-~]+$/.test(row))
  ) {
    showError();
    return;
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const invite = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.referrerPolicy = "no-referrer";
  frame.setAttribute("credentialless", "");
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
  frame.src = origin + "/studio/plates/#studio-render=" + invite;
  const start = location.href;
  const session = new AbortController();
  const { signal } = session;
  let requested = false;
  let inserted: DiskPicture[] | undefined;
  let stopWatching: (() => void) | undefined;
  const timer = window.setTimeout(fail, 15_000);

  function finish(status: "opened" | "cancelled" | "failed") {
    if (signal.aborted) return;
    session.abort();
    window.clearTimeout(timer);
    stopWatching?.();
    frame.remove();
    const drive = usePictureDisk.getState();
    if (status !== "opened" && inserted === drive.pictures) drive.eject();
    if (status === "failed") showError();
  }

  function cancel() {
    finish("cancelled");
  }

  function fail() {
    finish("failed");
  }

  async function receive(event: MessageEvent) {
    const sender = frame.contentWindow;
    if (!sender || event.source !== sender || event.origin !== origin) return;
    const data = event.data;
    if (data?.invite !== invite) return;
    try {
      if (data.type === "studio-error") return fail();
      if (!requested && data.type === "studio-ready") {
        requested = true;
        sender.postMessage({ type: "studio-render", invite, recipes }, origin);
        return;
      }
      if (!requested || data.type !== "studio-disk") return;
      window.removeEventListener("message", receive);
      frame.remove();
      const { MAX_DISK_BYTES, readDisk } = await import("../../features/scrapbook/disk");
      if (typeof data.disk !== "string" || data.disk.length > MAX_DISK_BYTES) return fail();
      const pictures = await readDisk(new File([data.disk], "Studio.macdisk"), signal);
      if (signal.aborted) return;
      if (pictures.length !== rows.length) return fail();
      const manager = useWindowManager.getState();
      const { items, setActive } = useFileSystem.getState();
      const city = items.finderHeights;
      const drive = usePictureDisk.getState();
      if (!city) return fail();
      if (location.href !== start || manager.focusedWindowId || drive.pictures.length) {
        return cancel();
      }

      const { preferredSize, windowOptions } = getItemWindowOpenConfig(city);
      inserted = pictures;
      drive.insert(pictures);
      drive.exhibit();
      // Finder Heights consumes the one-shot visit when the window is active.
      stopWatching = usePictureDisk.subscribe((disk) => {
        if (disk.pictures !== pictures || !disk.exhibition) cancel();
        else if (!disk.visitRequested) finish("opened");
      });
      manager.openWindow(
        city.id,
        city.name,
        city.id,
        undefined,
        preferredSize,
        undefined,
        windowOptions,
      );
      setActive(city.id);
    } catch {
      fail();
    }
  }

  lifetime.addEventListener("abort", cancel, { signal });
  for (const event of [
    "pagehide",
    "popstate",
    "hashchange",
    "pointerdown",
    "keydown",
    "drop",
  ]) {
    window.addEventListener(event, cancel, { capture: true, signal });
  }
  window.addEventListener("message", receive, { signal });
  frame.addEventListener("error", fail, { signal });
  document.body.appendChild(frame);
}

export function useStudioInvite() {
  const [origin] = useState(initialOrigin);
  const [failed, setFailed] = useState(false);
  const dismiss = useCallback(() => setFailed(false), []);
  useEffect(() => {
    if (!import.meta.env.VITE_WORK_INDEX_URL || !origin) return;
    const lifetime = new AbortController();
    // Let Strict Mode finish its initial mount check before consuming the fragment.
    queueMicrotask(() => {
      if (!lifetime.signal.aborted)
        receiveDisk(origin, lifetime.signal, () => setFailed(true));
    });
    return () => lifetime.abort();
  }, [origin]);
  return { invited: Boolean(origin), failed, dismiss };
}
