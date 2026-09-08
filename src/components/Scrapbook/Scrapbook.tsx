import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import { MacButton } from "../UIKit";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useFinderMediaDrop } from "../../hooks/useFinderMediaDrop";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { Z_INDEX } from "../../constants/zIndex";
import {
  createGeneratedFileId,
  useFileSystem,
} from "../../store/useFileSystem";
import s from "./Scrapbook.module.scss";

interface ScrapbookProps {
  windowId?: string;
}

const writeClipToClipboard = async (dataUrl: string) => {
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    await navigator.clipboard.write([
      new ClipboardItem({ [blob.type || "image/png"]: blob }),
    ]);
  } catch {
    await navigator.clipboard?.writeText(dataUrl);
  }
};

export const Scrapbook = memo(function Scrapbook({ windowId }: ScrapbookProps) {
  const clips = useScrapbook((state) => state.clips);
  const index = useScrapbook((state) => state.index);
  const prev = useScrapbook((state) => state.prev);
  const next = useScrapbook((state) => state.next);
  const removeCurrent = useScrapbook((state) => state.removeCurrent);
  const addFromSource = useScrapbook((state) => state.addFromSource);
  const addGeneratedFile = useFileSystem((state) => state.addGeneratedFile);
  const current = clips[index];
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);

  const copyToDesktop = useCallback(() => {
    if (!current) return;

    addGeneratedFile({
      id: createGeneratedFileId(),
      name: current.name.endsWith(".png") ? current.name : `${current.name}.png`,
      parentId: "root",
      fileUrl: current.dataUrl,
      openWithApp: "image-viewer",
      createdAt: Date.now(),
    });
  }, [addGeneratedFile, current]);

  const copyCurrent = useCallback(() => {
    if (!current) return;
    void writeClipToClipboard(current.dataUrl);
  }, [current]);

  const cutCurrent = useCallback(() => {
    const removed = removeCurrent();
    if (removed) void writeClipToClipboard(removed.dataUrl);
  }, [removeCurrent]);

  const fileMenu = useMemo(
    () => [
      { title: "Copy", action: copyCurrent, disabled: !current },
      { title: "Cut", action: cutCurrent, disabled: !current },
      { title: "Clear", action: () => removeCurrent(), disabled: !current },
      null,
      {
        title: "Copy to Desktop",
        action: copyToDesktop,
        disabled: !current,
      },
    ],
    [copyCurrent, copyToDesktop, current, cutCurrent, removeCurrent],
  );

  useFocusedAppMenu(windowId, [], fileMenu);

  useFinderMediaDrop(windowId, ["image"], (fileUrl, name) => {
    void addFromSource(fileUrl, name);
  });

  const pointerCleanupRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      pointerCleanupRef.current?.();
    },
    [],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!current || event.button !== 0) return;

      const origin = { x: event.clientX, y: event.clientY };
      let dragged = false;
      const element = event.currentTarget;
      const pointerId = event.pointerId;

      try {
        element.setPointerCapture?.(pointerId);
      } catch {
        // Ignore if pointer capture fails
      }

      const cleanup = () => {
        try {
          if (element.hasPointerCapture?.(pointerId)) {
            element.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore if pointer capture is not held or element is detached
        }
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        window.removeEventListener("pointercancel", handleUp);
        pointerCleanupRef.current = null;
        setGhost(null);
      };

      const handleMove = (moveEvent: PointerEvent) => {
        if (
          Math.abs(moveEvent.clientX - origin.x) > 4 ||
          Math.abs(moveEvent.clientY - origin.y) > 4
        ) {
          dragged = true;
          setGhost({ x: moveEvent.clientX, y: moveEvent.clientY });
        }
      };

      const handleUp = (upEvent: PointerEvent) => {
        cleanup();
        if (!dragged || upEvent.type === "pointercancel") return;

        const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
        const overWindow = target?.closest<HTMLElement>("[data-window-id]");
        if (overWindow && overWindow.dataset.windowId === windowId) return;

        copyToDesktop();
      };

      pointerCleanupRef.current = cleanup;
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
      window.addEventListener("pointercancel", handleUp);
    },
    [copyToDesktop, current, windowId],
  );

  return (
    <div className={s.scrapbook}>
      <div
        className={s.page}
        onPointerDown={handlePointerDown}
        role="img"
        aria-label={current ? current.name : "Empty scrapbook"}
      >
        {current ? (
          <img className={s.clip} src={current.dataUrl} alt={current.name} />
        ) : (
          <p className={s.empty}>The Scrapbook is empty.</p>
        )}
      </div>
      <div className={s.nav}>
        <MacButton type="button" onClick={prev} disabled={!current || index === 0}>
          &lt;
        </MacButton>
        <span className={s.status}>
          {clips.length === 0 ? "0 of 0" : `${index + 1} of ${clips.length}`}
        </span>
        <MacButton
          type="button"
          onClick={next}
          disabled={!current || index >= clips.length - 1}
        >
          &gt;
        </MacButton>
      </div>
      {ghost && current ? (
        <img
          className={s.ghost}
          src={current.dataUrl}
          alt=""
          style={{
            left: ghost.x - 32,
            top: ghost.y - 32,
            zIndex: Z_INDEX.finderDragging,
          }}
        />
      ) : null}
    </div>
  );
});
