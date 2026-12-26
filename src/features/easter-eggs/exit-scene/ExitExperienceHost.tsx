import type { Projection } from "./ProjectorScreen";
import { useCallback, useEffect, useRef, useState } from "react";

import { captureDesktopSnapshot } from "./captureDesktopSnapshot";
import { ExitSceneOverlay } from "./ExitSceneOverlay";
import { preloadMacintoshModel } from "./macintoshModelLoader";
import { unlockExitDesktop } from "./unlockExitDesktop";

interface ExitExperienceHostProps {
  projection?: Projection;
  onComplete: () => void;
  onFailure: (message: string) => void;
  onReady: () => void;
}

interface ExitSnapshot {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
}

export function ExitExperienceHost({
  projection,
  onComplete,
  onFailure,
  onReady,
}: ExitExperienceHostProps) {
  const [snapshot, setSnapshot] = useState<ExitSnapshot | null>(null);
  const focusRef = useRef<HTMLElement | null>(null);
  const previousAriaHiddenRef = useRef<string | null>(null);
  const previousInertRef = useRef(false);
  const failureRef = useRef(onFailure);
  const focusRestoredRef = useRef(false);

  useEffect(() => {
    failureRef.current = onFailure;
  }, [onFailure]);

  const restoreDesktop = useCallback(() => {
    const desktop = document.querySelector<HTMLElement>("[data-desktop]");
    if (desktop) {
      desktop.inert = previousInertRef.current;
      if (!previousInertRef.current) {
        desktop.removeAttribute("inert");
      }

      desktop.style.removeProperty("visibility");

      const ariaHidden = previousAriaHiddenRef.current;
      if (ariaHidden === null) {
        desktop.removeAttribute("aria-hidden");
      } else {
        desktop.setAttribute("aria-hidden", ariaHidden);
      }
    }

    document.body.classList.remove("exit-scene-active");

    if (!focusRestoredRef.current) {
      focusRestoredRef.current = true;
      window.requestAnimationFrame(() => {
        focusRef.current?.focus();
        focusRef.current = null;
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const desktop = document.querySelector<HTMLElement>("[data-desktop]");

    const captureDesktop = async () => {
      try {
        if (!desktop) throw new Error("Desktop capture target is unavailable");

        // Preload the 3D model in parallel while the desktop snapshot is being captured
        void preloadMacintoshModel();

        focusRestoredRef.current = false;
        focusRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        previousAriaHiddenRef.current = desktop.getAttribute("aria-hidden");
        previousInertRef.current = desktop.inert;

        // Lock interaction only. Do not hide the desktop — a failed unlock used
        // to leave inert=true forever (cursor moves, clicks do nothing).
        desktop.inert = true;
        desktop.setAttribute("aria-hidden", "true");
        document.body.classList.add("exit-scene-active");

        await new Promise<void>((resolve) => {
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => resolve());
          });
        });

        if (cancelled) return;
        const canvas = await captureDesktopSnapshot(desktop);

        if (cancelled) {
          canvas.width = 0;
          canvas.height = 0;
          return;
        }

        setSnapshot({
          canvas,
          reducedMotion: window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches,
        });
      } catch (error) {
        if (cancelled) return;
        console.error("Exit scene capture failed:", error);
        restoreDesktop();
        failureRef.current("logout: unable to leave the desktop");
      }
    };

    void captureDesktop();

    return () => {
      cancelled = true;
      // Always unlock on cleanup — never gate this behind a one-shot flag.
      restoreDesktop();
    };
  }, [restoreDesktop]);

  const finish = useCallback(
    (failureMessage?: string) => {
      const snapshotCanvas = snapshot?.canvas;
      restoreDesktop();
      unlockExitDesktop();

      if (failureMessage) {
        onFailure(failureMessage);
      } else {
        onComplete();
      }

      if (snapshotCanvas) {
        window.requestAnimationFrame(() => {
          snapshotCanvas.width = 0;
          snapshotCanvas.height = 0;
        });
      }
    },
    [onComplete, onFailure, restoreDesktop, snapshot],
  );

  if (!snapshot) return null;

  return (
    <ExitSceneOverlay
      projection={projection}
      snapshotCanvas={snapshot.canvas}
      reducedMotion={snapshot.reducedMotion}
      onReady={onReady}
      onComplete={() => finish()}
      onFailure={() => finish("logout: unable to render the room")}
    />
  );
}
