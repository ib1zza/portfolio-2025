import { memo, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useFileSystem } from "../../store/useFileSystem";
import { useMenuStore } from "../../store/useMenuStore";
import { requestFlipbookShow } from "../FinderHeights/flipbookShow";
import { MacAlertDialog, MacButton, PopupSelect } from "../UIKit";
import { WindowOpenAnimationContext } from "../WindowOpenAnimation/WindowOpenAnimationContext";
import { EditControls, ToolControls } from "./IconPainterComponents";
import { FrameCanvas, type FrameCanvasHandle } from "./FrameCanvas";
import { OpenStripDialog } from "./OpenStripDialog";
import { draftKey, readDraft, storeDraft } from "./flipbookDraft";
import { bloomFrames } from "./bloom";
import { GRID_SIZE } from "./constants";
import { downloadFlipbook } from "./flipbookExport";
import { createBook, editBook, MAX_FRAMES, type Book, type Edit } from "./flipbookModel";
import { createBlankPixels, drawPixels } from "./helpers";
import type { Tool } from "./types";
import s from "./IconPainter.module.scss";

const speeds = [2, 4, 5, 10].map((fps) => ({ value: String(fps), label: `${fps} fps` }));

export interface FlipbookSession {
  draft: Book;
  retryDraft?: boolean;
  bloom: Book;
  project: "draft" | "bloom";
  fps: string;
  grid: boolean;
  onion: boolean;
  tool: Tool;
}

interface FlipbookProps {
  initial?: FlipbookSession;
  icon: boolean[];
  savedIconId?: string;
  windowId?: string;
  focused: boolean;
  onBack: (session: FlipbookSession) => void;
}

const Thumbnail = memo(function Thumbnail({ pixels }: { pixels: boolean[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => drawPixels(ref.current, pixels), [pixels]);
  return <canvas ref={ref} width={GRID_SIZE} height={GRID_SIZE} aria-hidden="true" />;
});

export function Flipbook({ initial, icon, savedIconId, windowId = "iconPainter", focused, onBack }: FlipbookProps) {
  const animation = useContext(WindowOpenAnimationContext);
  const key = draftKey(savedIconId);
  const [restored] = useState(() => readDraft(key));
  const [storage, setStorage] = useState(initial?.retryDraft ? "failed" : restored ? "saved" : "empty");
  const [dialog, setDialog] = useState<"open" | "forget" | null>(null);
  const [session, setSession] = useState<FlipbookSession>(() => initial ?? {
    draft: createBook(restored ?? [icon.slice()]),
    bloom: createBook(bloomFrames()),
    project: "draft",
    fps: "5",
    grid: true,
    onion: false,
    tool: "pencil",
  });
  const { project, fps, grid, onion, tool } = session;
  const { frames, index, past, future } = session[project];
  const sample = project === "bloom";
  const length = frames.length;
  const [preview, setPreview] = useState<number | null>(null);
  const [error, setError] = useState("");
  const playing = preview !== null;
  const shown = preview ?? index;
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const editor = useRef<FrameCanvasHandle>(null);
  const lastDraft = useRef(initial?.retryDraft ? null : session.draft.frames);
  const setAppMenu = useMenuStore((state) => state.setAppMenu);
  const clearAppMenu = useMenuStore((state) => state.clearAppMenu);

  useLayoutEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  const reveal = useCallback(() => {
    const viewport = root.current?.closest<HTMLElement>("[data-window-scroll]");
    if (viewport) viewport.scrollTop = 0;
  }, []);

  useLayoutEffect(reveal, [project, reveal]);

  const remember = useCallback((next: boolean[][]) => {
    if (lastDraft.current === next) return;
    const saved = storeDraft(key, next);
    lastDraft.current = saved ? next : null;
    setStorage(saved ? "saved" : "failed");
  }, [key]);

  useLayoutEffect(() => remember(session.draft.frames), [remember, session.draft.frames]);

  useEffect(() => {
    if (!playing || !focused) return;
    const timer = window.setInterval(() => {
      setPreview((frame) => frame === null ? null : (frame + 1) % length);
    }, 1000 / Number(fps));
    return () => window.clearInterval(timer);
  }, [playing, focused, fps, length]);

  const edit = useCallback((action: Edit) => {
    setPreview(null);
    setSession((current) => ({
      ...current,
      [current.project]: editBook(current[current.project], action),
    }));
  }, []);

  const save = useCallback((format: "gif" | "png") => {
    try {
      downloadFlipbook(frames, Number(fps), format);
      setError("");
    } catch {
      setError("Could not export. Try again or save the other format.");
    }
  }, [frames, fps]);

  const finishProject = useCallback(() => {
    const pixels = editor.current?.takeStroke();
    if (!pixels) return session;
    const book = editBook(session[project], { type: "draw", pixels });
    if (project === "draft") remember(book.frames);
    return { ...session, [project]: book };
  }, [project, remember, session]);

  const replaceDraft = useCallback((replacement: boolean[][]) => {
    const current = finishProject();
    setPreview(null);
    setDialog(null);
    setError("");
    setSession({
      ...current,
      project: "draft",
      draft: editBook(current.draft, { type: "replace", frames: replacement }),
    });
    reveal();
    root.current?.focus({ preventScroll: true });
  }, [finishProject, reveal]);

  const showDialog = useCallback((which: "open" | "forget") => {
    setSession(finishProject());
    setPreview(null);
    setDialog(which);
  }, [finishProject]);

  const show = useCallback((target: "finderHeights" | "scrapbook") => {
    if (!animation || !focused || length < (target === "scrapbook" ? 1 : 2) || length > MAX_FRAMES) return;
    const { items, setActive } = useFileSystem.getState();
    const viewer = items[target];
    if (!viewer) {
      setError("Cannot find " + (target === "scrapbook" ? "Scrapbook" : "Finder Heights") + " in Applications.");
      return;
    }
    const current = finishProject();
    setSession(current);
    setError("");
    root.current?.focus({ preventScroll: true });
    const frames = current[project].frames;
    if (target === "scrapbook" && !frames.some(frame => frame.includes(true))) {
      setError("Draw a character first or try Bloom.");
      return;
    }
    requestFlipbookShow({ frames, fps: Number(fps), editorId: windowId }, target);
    animation.openWindowAnimated({
      id: viewer.id,
      title: viewer.name,
      parentId: viewer.id,
      openerWindowId: windowId,
      sourceRect: () => panel.current?.getBoundingClientRect() ?? null,
      ...getItemWindowOpenConfig(viewer),
    });
    setActive(viewer.id);
  }, [animation, finishProject, focused, fps, length, project, windowId]);

  useEffect(() => {
    if (!focused) return;
    setAppMenu(
      [{
        title: "Flipbook",
        submenu: [
          { title: "Open PNG Strip…", action: () => showDialog("open") },
          { title: "New from Icon", action: () => replaceDraft([icon.slice()]) },
          { title: "Show in City", action: () => show("finderHeights"), disabled: length < 2 || !animation },
          { title: "Walk Cycle…", action: () => show("scrapbook"), disabled: !animation },
          null,
          { title: "New Frame", action: () => edit({ type: "blank" }), disabled: playing || length >= MAX_FRAMES },
          { title: "Duplicate Frame", action: () => edit({ type: "duplicate" }), disabled: playing || length >= MAX_FRAMES },
          { title: "Delete Frame", action: () => edit({ type: "delete" }), disabled: playing || length === 1 },
          null,
          { title: "Forget Local Draft…", action: () => showDialog("forget"), disabled: storage === "empty" },
        ],
      }],
      [
        { title: "Save GIF", action: () => save("gif"), disabled: length === 1 },
        { title: "Save PNG Strip", action: () => save("png") },
        null,
      ],
      [
        { title: "Undo", action: () => edit({ type: "undo" }), disabled: playing || !past.length },
        { title: "Redo", action: () => edit({ type: "redo" }), disabled: playing || !future.length },
      ],
    );
    return clearAppMenu;
  }, [clearAppMenu, edit, focused, future.length, icon, length, past.length, playing,
    animation, replaceDraft, save, setAppMenu, showDialog, show, storage]);

  function switchProject() {
    setPreview(null);
    setError("");
    setSession({ ...finishProject(), project: sample ? "draft" : "bloom" });
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (dialog || !focused || event.defaultPrevented || event.altKey || event.nativeEvent.isComposing) return;
    if (event.currentTarget.querySelector('button[aria-expanded="true"]')) return;
    if (event.ctrlKey || event.metaKey) {
      if (playing || event.key.toLowerCase() !== "z") return;
      edit({ type: event.shiftKey ? "redo" : "undo" });
    } else if (event.key === "Escape" && playing) {
      setPreview(null);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const next = (shown + (event.key === "ArrowLeft" ? -1 : 1) + length) % length;
      edit({ type: "select", index: next });
      root.current?.querySelector<HTMLButtonElement>(`[data-frame="${next}"]`)?.focus();
    } else if (event.key === " " && event.target === event.currentTarget && length > 1) {
      setPreview(playing ? null : index);
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div ref={root} tabIndex={-1} role="group" aria-label="Flipbook"
      className={`${s.iconPainter} ${s.flipbook}`} onKeyDown={keyboard}>
      <div ref={panel} className={s.canvasPanel}>
        <div className={s.example}>
          <Thumbnail pixels={session.bloom.frames[0]} />
          <MacButton variant="secondary" onClick={switchProject}>{sample ? "My flipbook" : "Try Bloom"}</MacButton>
          <span>{sample ? "Bloom" : storage === "saved" ? "Local draft" : "32 × 32 px"}</span>
        </div>
        <FrameCanvas
          ref={editor}
          pixels={frames[shown]}
          previous={onion && !playing && length > 1 ? frames[(index + length - 1) % length] : undefined}
          grid={grid && !playing}
          playing={playing}
          tool={tool}
          onPaint={(pixels) => edit({ type: "draw", pixels })}
        />
        <div className={s.transport}>
          <MacButton disabled={length === 1} onClick={() => setPreview(playing ? null : index)}>
            {playing ? "Stop" : "Play"}
          </MacButton>
          <PopupSelect label="Speed" value={fps} options={speeds}
            onChange={(value) => setSession({ ...session, fps: value })} />
        </div>
      </div>
      <div className={s.toolsPanel}>
        <div className={s.bookTitle}>
          <span>{sample ? "Bloom" : "Flipbook"} · {shown + 1} / {length}</span>
          <MacButton variant="secondary" onClick={() => {
            const current = finishProject();
            onBack({ ...current, retryDraft: lastDraft.current === null });
          }}>Back to icon</MacButton>
        </div>
        <div role="group" aria-label="Frames" className={s.film}>
          {frames.map((pixels, i) => (
            <button type="button" key={i} data-frame={i} aria-label={`Frame ${i + 1}`}
              aria-pressed={i === shown} onClick={() => edit({ type: "select", index: i })}>
              <Thumbnail pixels={pixels} />
            </button>
          ))}
        </div>
        {length === 1 && <span>Add a frame to play.</span>}
        {length === MAX_FRAMES && <span>{MAX_FRAMES} frame limit</span>}
        <fieldset className={s.bookTools} disabled={playing} aria-label="Edit frame">
          <div className={s.section}>
            <MacButton variant="secondary" disabled={length >= MAX_FRAMES} onClick={() => edit({ type: "blank" })}>New frame</MacButton>
            <MacButton variant="secondary" disabled={length >= MAX_FRAMES} onClick={() => edit({ type: "duplicate" })}>Duplicate</MacButton>
            <MacButton variant="secondary" disabled={length === 1} onClick={() => edit({ type: "delete" })}>Delete</MacButton>
          </div>
          <ToolControls tool={tool} onToolChange={(tool) => setSession({ ...session, tool })} />
          <EditControls
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            isGridVisible={grid}
            onUndo={() => edit({ type: "undo" })}
            onRedo={() => edit({ type: "redo" })}
            onToggleGrid={() => setSession({ ...session, grid: !grid })}
            onClear={() => edit({ type: "draw", pixels: createBlankPixels() })}
            onInvert={() => edit({ type: "draw", pixels: frames[index].map((pixel) => !pixel) })}
          >
            <MacButton disabled={length === 1} aria-pressed={onion}
              title="Show the previous frame in dots" onClick={() => setSession({ ...session, onion: !onion })}>
              Onion skin
            </MacButton>
          </EditControls>
        </fieldset>
        <div className={s.section}>
          <MacButton disabled={length === 1} onClick={() => save("gif")}>Save GIF</MacButton>
          <MacButton onClick={() => save("png")}>PNG strip</MacButton>
        </div>
        {error && <span role="alert">{error}</span>}
        {storage === "failed" && <span role="status">Local storage unavailable. Save a PNG strip to keep your work.</span>}
      </div>
      {dialog === "open" && <OpenStripDialog onOpen={replaceDraft} onCancel={() => setDialog(null)} />}
      {dialog === "forget" && (
        <MacAlertDialog
          title="Forget Local Draft?"
          confirmLabel="Forget"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            lastDraft.current = session.draft.frames;
            setStorage(storeDraft(key, null) ? "empty" : "failed");
            setDialog(null);
          }}
        >
          Remove the copy on this device. Your frames stay open. The next edit saves a new draft.
        </MacAlertDialog>
      )}
    </div>
  );
}
