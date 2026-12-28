import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { useScrapbook, type ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { selectTray } from "../../features/scrapbook/selection";
import { animationGif, prepareGif } from "../../features/scrapbook/gif";
import { MacButton } from "../UIKit/MacButton";
import { MacSlider } from "../UIKit/MacSlider";
import { AlbumIcon } from "./AlbumIcon";
import s from "./SlideShow.module.scss";

const Room = lazy(() =>
  import("../../features/easter-eggs/exit-scene/ExitExperienceHost").then(
    ({ ExitExperienceHost }) => ({ default: ExitExperienceHost }),
  ),
);

class RoomBoundary extends Component<{
  children: ReactNode;
  onError: () => void;
}> {
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.props.children;
  }
}

function supportsRoom() {
  if (
    !window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 760px)",
    ).matches
  )
    return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

function GifPreview({ pictures, onBack }: { pictures: ScrapbookClip[]; onBack: () => void }) {
  const [seconds, setSeconds] = useState(1);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [film, setFilm] = useState<Awaited<ReturnType<typeof prepareGif>>>();
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    prepareGif(pictures, controller.signal).then(setFilm).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [pictures]);

  useEffect(() => {
    if (!film) return;
    const source = URL.createObjectURL(animationGif(film.frames, seconds));
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [film, seconds]);

  function save() {
    const link = document.createElement("a");
    link.href = url;
    link.download = "Scrapbook.gif";
    link.click();
  }

  return (
    <>
      <figure className={`${s.flat} ${s.preview}`}>
        {failed ? (
          <p role="alert">Cannot read a picture. Go back and check the tray.</p>
        ) : film && url ? (
          <img src={playing ? url : film.poster} alt="Scrapbook GIF preview" width={512} height={512}
            onError={() => setFailed(true)} />
        ) : (
          <p role="status">Preparing GIF…</p>
        )}
        <figcaption>{pictures.length} frames · {pictures.length * seconds} s per loop</figcaption>
      </figure>
      <div className={`${s.controls} ${s.export}`}>
        <div className={s.timing}>
          <span>{seconds} s / frame</span>
          <MacSlider className={s.slider} min={0.5} max={3} step={0.5} value={seconds}
            aria-label="Seconds per frame" onChange={setSeconds} />
        </div>
        <MacButton disabled={!url || failed} onClick={() => setPlaying(!playing)}>
          {playing ? "Stop" : "Play"}
        </MacButton>
        <MacButton disabled={!url || failed} onClick={save}>Save GIF</MacButton>
        <MacButton onClick={onBack}>Back</MacButton>
      </div>
    </>
  );
}

export function SlideShow({
  ids,
  onClose,
}: {
  ids: string[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const { clips, index, setIndex } = useScrapbook();
  const [activeId, setActiveId] = useState(clips[index]?.id);
  const position = Math.max(0, ids.indexOf(activeId));
  const current = clips.find((clip) => clip.id === ids[position]);
  const [capable] = useState(supportsRoom);
  const [room, setRoom] = useState(capable);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [gif, setGif] = useState<ScrapbookClip[]>();
  const backToShow = useCallback(() => {
    setGif(undefined);
  }, []);
  const returning = useRef(false);
  useEffect(() => {
    const el = dialog.current;
    if (gif) {
      el?.querySelector<HTMLElement>('[role="slider"]')?.focus();
    } else if (returning.current) {
      el?.querySelector<HTMLButtonElement>("[data-gif], [data-close-show]")?.focus();
    }
    returning.current = !!gif;
  }, [gif]);
  const fallback = useCallback(() => {
    if (document.activeElement?.hasAttribute("data-toggle-projector")) {
      dialog.current?.querySelector<HTMLButtonElement>("[data-close-show]")?.focus({ preventScroll: true });
    }
    setFailed(true);
    setRoom(false);
  }, []);
  const loaded = useCallback(() => setReady(true), []);
  const move = useCallback(
    (direction: number) => {
      if (ids.length < 2) return;
      const id = ids[(position + ids.length + direction) % ids.length];
      setActiveId(id);
      setIndex(clips.findIndex((clip) => clip.id === id));
    },
    [clips, ids, position, setIndex],
  );

  const resetSwipe = (figure: HTMLElement) => {
    swipe.current = null;
    figure.style.removeProperty("--swipe-offset");
    delete figure.dataset.dragging;
  };

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (!room || !el || gif) return;
    el.addEventListener("webglcontextlost", fallback, true);
    const timeout = !ready ? window.setTimeout(fallback, 12000) : undefined;
    return () => {
      el.removeEventListener("webglcontextlost", fallback, true);
      window.clearTimeout(timeout);
    };
  }, [room, ready, fallback, gif]);

  useEffect(() => {
    if (!current) {
      onClose();
      return;
    }
    const key = (event: KeyboardEvent) => {
      if (gif && event.key !== "Escape") return;
      if (!["ArrowLeft", "ArrowRight", "Escape"].includes(event.key)) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (event.key === "Escape") {
        if (gif) backToShow();
        else onClose();
      }
      else move(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [current, move, onClose, gif, backToShow]);

  if (!current) return null;
  return createPortal(
    <dialog
      ref={dialog}
      className={s.show}
      aria-label="Scrapbook slide show"
      onCancel={(event) => {
        event.preventDefault();
        if (gif) backToShow();
        else onClose();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {gif && <GifPreview pictures={gif} onBack={backToShow} />}
      {!gif && room && (
        <RoomBoundary onError={fallback}>
          <Suspense fallback={null}>
            <Room
              onComplete={onClose}
              onFailure={fallback}
              onReady={loaded}
              projection={{
                clip: current,
                next: () => move(1),
                onError: fallback,
              }}
            />
          </Suspense>
        </RoomBoundary>
      )}
      {!gif && (!room || !ready) && (
        <figure
          className={s.flat}
          onTouchStart={(e) => {
            if (e.touches.length !== 1 || ids.length < 2) {
              resetSwipe(e.currentTarget);
              return;
            }
            const touch = e.touches[0];
            swipe.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchMove={(e) => {
            if (!swipe.current) return;
            const dx = e.touches[0].clientX - swipe.current.x;
            const dy = e.touches[0].clientY - swipe.current.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
            if (Math.abs(dx) <= Math.abs(dy)) {
              resetSwipe(e.currentTarget);
              return;
            }
            const offset = Math.max(-48, Math.min(48, dx * 0.35));
            e.currentTarget.dataset.dragging = "true";
            e.currentTarget.style.setProperty("--swipe-offset", `${offset}px`);
          }}
          onTouchEnd={(e) => {
            if (!swipe.current) return;
            const dx = e.changedTouches[0].clientX - swipe.current.x;
            const dy = e.changedTouches[0].clientY - swipe.current.y;
            resetSwipe(e.currentTarget);
            if (Math.abs(dx) > Math.max(48, Math.abs(dy))) move(dx < 0 ? 1 : -1);
          }}
          onTouchCancel={(e) => resetSwipe(e.currentTarget)}
        >
          <img src={current.dataUrl} width={512} height={512} alt={current.name} />
          <figcaption>
            {room ? "Warming up projector…" : current.name}
          </figcaption>
        </figure>
      )}
      {!gif && <div className={s.controls}>
        <MacButton
          iconOnly
          disabled={ids.length < 2}
          onClick={() => move(-1)}
          aria-label="Previous slide"
        >
          <AlbumIcon name="left" />
        </MacButton>
        <span aria-live="polite">
          {position + 1} / {ids.length}
        </span>
        <MacButton
          iconOnly
          disabled={ids.length < 2}
          onClick={() => move(1)}
          aria-label="Next slide"
        >
          <AlbumIcon name="right" />
        </MacButton>
        {capable && !failed && (
          <MacButton
            data-toggle-projector
            onClick={() => {
              setReady(false);
              setRoom(!room);
            }}
          >
            {room ? "Full image" : "Projector"}
          </MacButton>
        )}
        {ids.length >= 2 && (
          <MacButton data-gif onClick={() => {
            setReady(false);
            setGif(selectTray(clips, ids));
          }}>GIF…</MacButton>
        )}
        <MacButton data-close-show onClick={onClose}>Close</MacButton>
      </div>}
    </dialog>,
    document.body,
  );
}
