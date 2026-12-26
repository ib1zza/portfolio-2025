import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  copyToScrapbook,
  useScrapbook,
} from "../../features/scrapbook/useScrapbook";
import { MAX_SCRAPBOOK_CLIPS } from "../../features/scrapbook/scrapbookImage";
import { drawKnot } from "./kinetic";
import { harbor, ink, typeWave } from "./plates";
import { downloadStrip } from "./proofStrip";
import { useStudioWindow, type StudioWindowProps } from "../../hooks/useStudioWindow";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { openFinderView } from "../../utils/routing";
import { MacButton } from "../UIKit/MacButton";
import { MacTextInput } from "../UIKit/MacTextInput";
import s from "./PrintLab.module.scss";

type Point = { x: number; y: number };

function automaticPoint(t: number): Point {
  return {
    x: 0.5 + 0.32 * Math.sin(t * 0.38),
    y: 0.36 - 0.2 * Math.cos(t * 0.55),
  };
}

function follow(from: Point, to: Point, seconds: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.0005) return to;
  const maxStep = Math.min(0.035, seconds * 1.8);
  const fraction = Math.min(1 - Math.exp(-24 * seconds), maxStep / distance);
  return { x: from.x + dx * fraction, y: from.y + dy * fraction };
}

const plates = [
  {
    id: "neva",
    title: "Neva Nights",
    hint: "Drag up to lift the bridge. Move sideways to steer the boat.",
    path: "M1 17h5l5-8M23 17h-5l-5-8M1 21h22M4 13V6m-2 2h4M20 13V6m-2 2h4",
  },
  {
    id: "knot",
    title: "Wire Knot",
    hint: "Drag to turn the knot. Try another plate for a new weave.",
    path: "M12 5C2 -3 -3 19 9 20C19 21 21 4 12 5C3 6 6 23 17 20C27 17 20 -2 12 5Z",
  },
  {
    id: "type",
    title: "Type Echo",
    hint: "Type a word. Drag to tilt the letters and pull the layers apart.",
    path: "M4 8V4h16v4M12 4v15M8 19h8M2 10V2h16M14 7v9",
  },
];
function entry(search: string) {
  const params = new URLSearchParams(search);
  const plate = plates.findIndex((p) => p.id === params.get("plate"));
  const n = Number(params.get("n"));
  return {
    plate: Math.max(0, plate),
    seed: Number.isInteger(n) && n >= 1 && n <= 999 ? n : 37,
  };
}

export default function PrintLab({
  windowId, isActive = true, initialSearch = location.search, onClose,
}: StudioWindowProps) {
  const [{ plate, seed }, select] = useState(() => entry(initialSearch));
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [inverse, invert] = useState(false);
  const [word, type] = useState("ECHO");
  const [status, notify] = useState("");
  const [busy, copying] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [manual, setManual] = useState(false);
  const target = useRef<Point | null>(null);
  const position = useRef(automaticPoint(0));
  const repaintStill = useRef<(() => void) | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const current = plates[plate];
  const number = String(seed).padStart(3, "0");


  const move = useCallback((point: Point | null) => {
    if (Boolean(target.current) !== Boolean(point)) setManual(point !== null);
    target.current = point;
    if (repaintStill.current) {
      position.current = point ?? automaticPoint(time.current);
      repaintStill.current();
    }
  }, []);

  const change = useCallback(
    (index: number) => {
      select((old) => ({ ...old, plate: index }));
      move(null);
      notify("");
    },
    [move],
  );
  useStudioWindow("/print-lab", windowId, isActive, "?plate=" + current.id + "&n=" + seed,
    (search) => {
      const next = entry(search);
      if (next.plate !== plate || next.seed !== seed) {
        select(next);
        move(null);
        notify("");
      }
    },
    (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") onClose?.();
      if (["1", "2", "3"].includes(e.key)) change(Number(e.key) - 1);
      if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!e.repeat) pause((v) => !v);
      }
    },
  );
  const paintFrame = useCallback(
    (ctx: CanvasRenderingContext2D, t: number, { x, y }: Point) => {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 480, 320);
      if (plate === 0) harbor(ctx, t, x, y, seed);
      if (plate === 1) drawKnot(ctx, t, x, y, seed);
      if (plate === 2) typeWave(ctx, t, x, y, seed, word.trim() || "ECHO");
      ctx.restore();
      ink(ctx, inverse);
    },
    [plate, seed, word, inverse],
  );
  const renderedFrame = useRef<typeof paintFrame | null>(null);
  const paint = useCallback((ctx: CanvasRenderingContext2D) => {
    paintFrame(ctx, time.current, position.current);
    renderedFrame.current = paintFrame;
  }, [paintFrame]);

  function currentPrint() {
    const surface = canvas.current!;
    if (renderedFrame.current !== paintFrame) {
      paint(surface.getContext("2d", { willReadFrequently: true })!);
    }
    return surface;
  }

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
    let id = 0,
      last = performance.now();
    function loop(now: number) {
      const elapsed = Math.max(0, now - last);
      const steering = target.current && target.current !== position.current;
      if (plate === 0 || elapsed >= (steering ? 15 : 40)) {
        const seconds = Math.min(plate === 0 ? 0.05 : 0.1, elapsed / 1000);
        time.current += seconds;
        last = now;
        const point = target.current ?? automaticPoint(time.current);
        position.current =
          plate === 0 ? follow(position.current, point, seconds) : point;
        paint(ctx);
      }
      id = requestAnimationFrame(loop);
    }
    if (paused || !isActive) {
      repaintStill.current = () => paint(ctx);
      paint(ctx);
    } else {
      if (plate !== 0) paint(ctx);
      id = requestAnimationFrame(loop);
    }
    return () => {
      repaintStill.current = null;
      cancelAnimationFrame(id);
    };
  }, [isActive, paused, plate, paint]);

  function steer(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    move({
      x: clamp((e.clientX - r.left) / r.width),
      y: clamp((e.clientY - r.top) / r.height),
    });
  }

  function save() {
    const a = document.createElement("a");
    a.download = current.id + "-" + number + ".png";
    a.href = currentPrint().toDataURL();
    a.click();
  }
  async function saveStrip() {
    if (printing) return;
    const now = time.current;
    const held = target.current && position.current;
    setPrinting(true);
    notify("");
    try {
      await downloadStrip(currentPrint(), current, number, (ctx, offset) => {
        const t = now + offset;
        paintFrame(ctx, t, held ?? automaticPoint(t));
      });
    } catch {
      notify("Could not save the strip. Try Save PNG.");
    } finally {
      setPrinting(false);
    }
  }
  async function copy() {
    if (busy) return;
    if (useScrapbook.getState().clips.length >= MAX_SCRAPBOOK_CLIPS) {
      notify("Scrapbook full. Save a PNG or remove a clip first.");
      return;
    }
    copying(true);
    try {
      await copyToScrapbook(
        currentPrint(),
        current.title + " " + number,
        { requireSave: true },
      );
      notify("Print saved to Scrapbook.");
    } catch {
      notify("Could not save this print. Try Save PNG.");
    } finally {
      copying(false);
    }
  }

  useFocusedAppMenu(windowId, [], [
    { title: "Save PNG", action: save },
    { title: "Save strip", action: () => void saveStrip(), disabled: printing },
    { title: "Copy to Scrapbook", action: () => void copy(), disabled: busy },
    null,
    { title: "Open Scrapbook", action: () => openFinderView("/scrapbook") },
    { title: "Open Dither Studio", action: () => openFinderView("/dither-studio") },
  ]);

  return (
    <section className={s.lab} aria-label="Print Lab">
      <div className={s.workbench}>
        <div className={s.paper}>
          <div className={s.caption}>
            <b>{current.title}</b>
            <span>PLATE № {number}</span>
          </div>
          <canvas
            ref={canvas}
            aria-label={current.hint}
            width={480}
            height={320}
            tabIndex={0}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              steer(e);
            }}
            onPointerMove={(e) => {
              if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId))
                steer(e);
            }}
            onKeyDown={(e) => {
              if (
                ![
                  "ArrowUp",
                  "ArrowDown",
                  "ArrowLeft",
                  "ArrowRight",
                ].includes(e.key)
              )
                return;
              e.preventDefault();
              const dir = (a: string, b: string) =>
                Number(e.key === a) - Number(e.key === b);
              const adjust = (n: number) => Math.max(0, Math.min(1, n));
              const point = target.current ?? position.current;
              move({
                x: adjust(point.x + dir("ArrowRight", "ArrowLeft") * 0.05),
                y: adjust(point.y + dir("ArrowDown", "ArrowUp") * 0.05),
              });
            }}
          />
          <div className={s.hint}>{current.hint}</div>
        </div>
        <aside>
          <div className={s.modes}>
            {plates.map((p, i) => (
              <button
                key={p.id}
                aria-keyshortcuts={String(i + 1)}
                aria-pressed={i === plate}
                onClick={() => change(i)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d={p.path} />
                </svg>
                {p.title}
                <kbd aria-hidden="true">{i + 1}</kbd>
              </button>
            ))}
          </div>
          {plate === 2 && (
            <label>
              Type{" "}
              <MacTextInput
                maxLength={10}
                value={word}
                onChange={(e) => type(e.target.value)}
              />
            </label>
          )}
          <div className={s.controls}>
            <MacButton onClick={() => pause(!paused)}>
              {paused ? "Play" : "Pause"}
            </MacButton>
            <MacButton onClick={() => invert(!inverse)} aria-pressed={inverse}>
              Invert
            </MacButton>
            <MacButton onClick={() => move(null)} disabled={!manual}>
              Auto
            </MacButton>
            <MacButton
              onClick={() => {
                notify("");
                select({ plate, seed: (seed % 999) + 1 });
              }}
            >
              Next №
            </MacButton>
          </div>
          <div className={s.print}>
            <div className={s.downloads}>
              <MacButton variant="default" onClick={save}>
                Save PNG
              </MacButton>
              <MacButton
                aria-disabled={printing || undefined}
                title="Save three frames in one PNG, two seconds apart"
                onClick={() => void saveStrip()}
              >
                {printing ? "Printing…" : "Save strip"}
              </MacButton>
            </div>
            <MacButton aria-disabled={busy || undefined} onClick={() => void copy()}>
              {busy ? "Copying…" : "Copy to Scrapbook"}
            </MacButton>
            <p role="status">{status}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
