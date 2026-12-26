import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import clsx from "clsx";

import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useFinderMediaDrop } from "../../hooks/useFinderMediaDrop";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { Z_INDEX } from "../../constants/zIndex";
import {
  createGeneratedFileId,
  useFileSystem,
} from "../../store/useFileSystem";
import { LightTable } from "./LightTable";
import { readTray } from "./tray";
import { SlideShow } from "./SlideShow";
import { MacButton } from "../UIKit/MacButton";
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
    await navigator.clipboard.writeText(dataUrl);
  }
};

const ArrowIcon = () => (
  <svg
    width="12"
    height="10"
    viewBox="0 0 12 10"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M7 0H5V1H4V2H3V3H2V4H1V5H0V6H3V10H9V6H12V5H11V4H10V3H9V2H8V1H7V0ZM7 1V2H8V3H9V4H10V5H8V9H4V5H2V4H3V3H4V2H5V1H7Z"
      fill="black"
    />
    <path d="M7 1H5V2H4V3H3V4H2V5H4V9H8V5H10V4H9V3H8V2H7V1Z" fill="white" />
  </svg>
);

export const Scrapbook = memo(function Scrapbook({ windowId }: ScrapbookProps) {
  const clips = useScrapbook((state) => state.clips);
  const index = useScrapbook((state) => state.index);
  const prev = useScrapbook((state) => state.prev);
  const next = useScrapbook((state) => state.next);
  const setIndex = useScrapbook((state) => state.setIndex);
  const removeCurrent = useScrapbook((state) => state.removeCurrent);
  const addFromSource = useScrapbook((state) => state.addFromSource);
  const addGeneratedFile = useFileSystem((state) => state.addGeneratedFile);
  const current = clips[index];
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"table" | "tray" | "all" | null>(null);
  const pictures = useMemo(
    () => clips.filter((clip) => clip.id !== "clip-scsi-memo-1988"),
    [clips],
  );
  const [tray, setTray] = useState<string[] | null>();
  const order = useMemo(() => {
    if (tray === undefined) return readTray(pictures);
    if (tray === null) return pictures.map((clip) => clip.id);
    return tray.filter((id) => pictures.some((clip) => clip.id === id));
  }, [pictures, tray]);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const tableOpen = mode === "table" || mode === "tray";
  const closeShow = useCallback(() => setMode(null), []);
  const book = useRef<HTMLDivElement>(null);
  const openTable = useCallback(() => setMode("table"), []);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingThumbRef = useRef(false);

  const copyToDesktop = useCallback(() => {
    if (!current) return;

    addGeneratedFile({
      id: createGeneratedFileId(),
      name: current.name.endsWith(".png")
        ? current.name
        : `${current.name}.png`,
      parentId: "root",
      fileUrl: current.dataUrl,
      openWithApp: "image-viewer",
      createdAt: Date.now(),
    });
  }, [addGeneratedFile, current]);

  const copyCurrent = useCallback(
    async (cut: boolean) => {
      if (!current) return;
      setError(null);
      try {
        await writeClipToClipboard(current.dataUrl);
        const state = useScrapbook.getState();
        if (cut && state.clips[state.index]?.id === current.id) removeCurrent();
      } catch {
        setError("Cannot copy. Allow clipboard access or use Copy to Desktop.");
      }
    },
    [current, removeCurrent],
  );

  const fileMenu = useMemo(
    () => [
      { title: "Copy", action: () => void copyCurrent(false), disabled: !current },
      { title: "Cut", action: () => void copyCurrent(true), disabled: !current },
      { title: "Clear", action: () => removeCurrent(), disabled: !current },
      null,
      {
        title: "Copy to Desktop",
        action: copyToDesktop,
        disabled: !current,
      },
    ],
    [copyCurrent, copyToDesktop, current, removeCurrent],
  );

  const tableMenu = useMemo(() => [{ title: "Back to Scrapbook", action: closeShow }], [closeShow]);
  const focused = useFocusedAppMenu(windowId, undefined, tableOpen ? tableMenu : fileMenu);
  const active = !windowId || focused;
  useEffect(() => {
    if (active) return;
    if (mode === "tray") openTable();
    if (mode === "all") closeShow();
  }, [active, mode, openTable, closeShow]);

  useEffect(() => {
    if (mode !== null || !trigger.current) return;
    const source = trigger.current;
    trigger.current = null;
    if (!active) return;
    const target = source.disabled
      ? book.current?.querySelector<HTMLButtonElement>("[data-open-table]")
      : source;
    target?.focus({ preventScroll: true });
  }, [mode, active]);

  useFinderMediaDrop(windowId, ["image"], (fileUrl, name) => {
    setError(null);
    void addFromSource(fileUrl, name).catch(() =>
      setError("Cannot open this picture. Try another image."),
    );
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
      if (!current || event.button !== 0 || !event.isPrimary) return;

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
        if (moveEvent.pointerId !== pointerId) return;
        if (
          Math.abs(moveEvent.clientX - origin.x) > 4 ||
          Math.abs(moveEvent.clientY - origin.y) > 4
        ) {
          dragged = true;
          setGhost({ x: moveEvent.clientX, y: moveEvent.clientY });
        }
      };

      const handleUp = (upEvent: PointerEvent) => {
        if (upEvent.pointerId !== pointerId) return;
        cleanup();
        if (!dragged || upEvent.type === "pointercancel") return;

        const target = document.elementFromPoint(
          upEvent.clientX,
          upEvent.clientY,
        );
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

  const handleThumbPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (clips.length <= 1 || event.button !== 0 || !event.isPrimary) return;
      event.stopPropagation();
      event.preventDefault();

      const track = trackRef.current;
      if (!track) return;

      const trackRect = track.getBoundingClientRect();
      const thumbWidth = event.currentTarget.offsetWidth || 14;
      const travel = trackRect.width - thumbWidth;
      if (travel <= 0) return;

      isDraggingThumbRef.current = true;
      const pointerId = event.pointerId;
      const thumbEl = event.currentTarget;

      try {
        thumbEl.setPointerCapture?.(pointerId);
      } catch {
        // Ignore
      }

      const updateIndexFromPointer = (clientX: number) => {
        const offset = clientX - trackRect.left - thumbWidth / 2;
        const ratio = Math.max(0, Math.min(1, offset / travel));
        const targetIndex = Math.round(ratio * (clips.length - 1));
        setIndex(targetIndex);
      };

      const handlePointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== pointerId) return;
        updateIndexFromPointer(moveEvent.clientX);
      };

      const handlePointerUp = (upEvent?: PointerEvent) => {
        if (upEvent && upEvent.pointerId !== pointerId) return;
        pointerCleanupRef.current = null;
        isDraggingThumbRef.current = false;
        try {
          if (thumbEl.hasPointerCapture?.(pointerId)) {
            thumbEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore
        }
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointercancel", handlePointerUp);
      };

      pointerCleanupRef.current = handlePointerUp;
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerUp);
    },
    [clips.length, setIndex],
  );

  const handleTrackPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (clips.length <= 1 || event.button !== 0) return;
      if (isDraggingThumbRef.current) return;

      const track = trackRef.current;
      if (!track) return;

      const trackRect = track.getBoundingClientRect();
      const thumbEl = track.querySelector<HTMLDivElement>(`.${s.thumb}`);
      const thumbWidth = thumbEl?.offsetWidth || 14;
      const travel = trackRect.width - thumbWidth;
      if (travel <= 0) return;

      const clickOffset = event.clientX - trackRect.left;
      const currentThumbLeft = (index / (clips.length - 1)) * travel;

      if (clickOffset < currentThumbLeft) {
        prev();
      } else if (clickOffset > currentThumbLeft + thumbWidth) {
        next();
      }
    },
    [clips.length, index, next, prev],
  );

  const thumbStyle = useMemo(() => {
    if (clips.length <= 1) {
      return { left: 0 };
    }
    const ratio = index / (clips.length - 1);
    return {
      left: `calc(${ratio * 100}% - ${ratio} * var(--window-scrollbar-size))`,
    };
  }, [clips.length, index]);

  return (
    <div
      className={s.scrapbook}
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          event.target instanceof HTMLButtonElement
        ) {
          event.stopPropagation();
        }
      }}
    >
      <div ref={book} className={s.book} hidden={tableOpen}>
        <div className={s.frameWrapper}>
          <div className={s.frameOuter}>
            <div
              className={s.frameInner}
              onPointerDown={handlePointerDown}
              role={current ? undefined : "region"}
              aria-label={current ? undefined : "Empty scrapbook"}
            >
              {current ? (
                <img
                  className={s.clip}
                  src={current.dataUrl}
                  alt={current.name}
                  width={512}
                  height={512}
                />
              ) : (
                <p className={s.empty}>The Scrapbook is empty.</p>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className={s.error} role="alert">
            {error}
            <MacButton type="button" className={s.project} onClick={() => setError(null)}>
              OK
            </MacButton>
          </div>
        )}
        <div className={s.scrollBar}>
          <button
            type="button"
            className={clsx(s.navButton, s.navButtonLeft)}
            onClick={prev}
            disabled={!current || index === 0}
            aria-label="Previous clip"
          >
            <ArrowIcon />
          </button>

          <div
            ref={trackRef}
            className={clsx(s.track, {
              [s.emptyTrack]: clips.length <= 1,
            })}
            onPointerDown={handleTrackPointerDown}
          >
            {current && (
              <div
                className={s.thumb}
                style={thumbStyle}
                onPointerDown={handleThumbPointerDown}
                role="slider"
                tabIndex={clips.length > 1 ? 0 : -1}
                aria-disabled={clips.length < 2}
                aria-valuenow={index + 1}
                aria-valuemin={1}
                aria-valuemax={clips.length}
                aria-label="Scrapbook scroll"
                onKeyDown={(event) => {
                  switch (event.key) {
                    case "ArrowLeft":
                    case "ArrowDown":
                      prev();
                      break;
                    case "ArrowRight":
                    case "ArrowUp":
                      next();
                      break;
                    case "Home":
                      setIndex(0);
                      break;
                    case "End":
                      setIndex(clips.length - 1);
                      break;
                    default:
                      return;
                  }
                  event.preventDefault();
                  event.stopPropagation();
                }}
              />
            )}
          </div>

          <button
            type="button"
            className={clsx(s.navButton, s.navButtonRight)}
            onClick={next}
            disabled={!current || index >= clips.length - 1}
            aria-label="Next clip"
          >
            <ArrowIcon />
          </button>
        </div>

        <div className={s.footer}>
          <span className={s.counter}>
            {clips.length === 0 ? "0 / 0" : `${index + 1} / ${clips.length}`}
          </span>
          <MacButton
            className={s.project}
            disabled={!current || !pictures.includes(current)}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              setMode("all");
            }}
          >
            Slide Show…
          </MacButton>
          <MacButton
            className={s.project}
            data-open-table
            onClick={(event) => {
              trigger.current = event.currentTarget;
              openTable();
            }}
          >
            Light Table…
          </MacButton>
          <span className={s.fileType}>PICT</span>
        </div>
      </div>
      {tableOpen && (
        <LightTable
          clips={pictures}
          order={order}
          playing={mode === "tray"}
          active={active}
          onOrder={setTray}
          onClose={closeShow}
          onPlay={() => {
            setIndex(clips.findIndex((clip) => clip.id === order[0]));
            setMode("tray");
          }}
        />
      )}
      {active && (mode === "tray" || mode === "all") && (
        <SlideShow
          onClose={mode === "tray" ? openTable : closeShow}
          ids={mode === "tray" ? order : pictures.map((clip) => clip.id)}
        />
      )}
      {ghost && current ? (
        <img
          className={s.ghost}
          src={current.dataUrl}
          alt=""
          style={{
            left: ghost.x,
            top: ghost.y,
            zIndex: Z_INDEX.finderDragging,
          }}
        />
      ) : null}
    </div>
  );
});
