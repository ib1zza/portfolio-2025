import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  distance,
  drop,
  limit,
  machine,
  names,
  reposition,
  tick,
  type Point,
} from "./machine";
import { paint } from "./render";
import { Tape } from "./tape";
import { useStudioWindow, type StudioWindowProps } from "../../hooks/useStudioWindow";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { openFinderView } from "../../utils/routing";
import { MacButton } from "../UIKit/MacButton";
import s from "./Clockwork.module.scss";

const presets = ["twin", "orrery", "cascade"];
const tools = ["Magnet", "Move", "Rail", "Drop"];
const hints = [
  "Hold and drag to pull the marbles. Release to fling them.",
  "Drag a wheel clear of the rails and other wheels.",
  "Drag to lay a rail. Tap a custom rail to remove it.",
  `Tap to launch a marble. Up to ${limit} fit in the case.`,
];

function create(index: number) {
  const m = machine(index);
  const tape = new Tape();
  tape.record(m);
  return { m, tape };
}

function pointer(e: PointerEvent<HTMLCanvasElement>): Point {
  const r = e.currentTarget.getBoundingClientRect();
  return {
    x: Math.min(
      584,
      Math.max(16, Math.round(((e.clientX - r.left) * 600) / r.width)),
    ),
    y: Math.min(
      384,
      Math.max(16, Math.round(((e.clientY - r.top) * 400) / r.height)),
    ),
  };
}

function caseFrom(search: string) {
  return Math.max(0, presets.indexOf(new URLSearchParams(search).get("case") ?? ""));
}

export default function Clockwork({
  windowId, isActive = true, initialSearch = location.search, onClose,
}: StudioWindowProps) {
  const [{ m, tape }, replace] = useState(() => create(caseFrom(initialSearch)));
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [slow, slowDown] = useState(false);
  const [looping, setLooping] = useState(false);
  const [tool, choose] = useState(0);
  const [notice, setNotice] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const dial = useRef<HTMLSpanElement>(null);
  const grab = useRef({ x: 0, y: 0 });
  const [revision, update] = useReducer((v: number) => v + 1, 0);
  const [, refreshTape] = useReducer((v: number) => v + 1, 0);
  const endLoop = useCallback(() => {
    if (looping) {
      setLooping(false);
      pause(true);
    }
  }, [looping]);
  const toggleLoop = useCallback(() => {
    if (looping) {
      endLoop();
    } else if (tape.frames.length > 1) {
      tape.seek(m, 0);
      setNotice("");
      setLooping(true);
      pause(false);
      update();
    }
  }, [looping, endLoop, tape, m]);
  const gravity = useCallback((angle: number) => {
    endLoop();
    m.rotate = false;
    m.gravity = angle;
    update();
  }, [m, endLoop]);
  const load = useCallback((index: number) => {
    setLooping(false);
    replace(create(index));
    setNotice("");
  }, []);
  const add = useCallback((p?: Point) => {
    endLoop();
    const count = m.balls.length;
    drop(m, p);
    if (count === limit) setNotice("Case full. Rewind or reset to add a ball.");
    else if (count === m.balls.length) setNotice("No room here. Try another spot.");
    else setNotice("");
    update();
  }, [m, endLoop]);
  const seek = useCallback((frame: number) => {
    pause(true);
    setLooping(false);
    tape.seek(m, frame);
    setNotice("");
    update();
  }, [m, tape]);

  useEffect(() => {
    if (paused || !isActive) return;
    if (!looping) tape.saveEdits(m);
    const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
    let id = 0,
      last = performance.now(),
      elapsed = 0;
    function loop(now: number) {
      elapsed += Math.min(0.1, (now - last) / 1000) * (slow ? 0.25 : 1);
      last = now;
      if (elapsed >= 1 / 30) {
        const previous = tape.cursor;
        while (elapsed >= 1 / 30) {
          if (looping) tape.advanceLoop(m);
          else {
            tick(m, 1 / 30);
            tape.record(m);
          }
          elapsed -= 1 / 30;
        }
        paint(ctx, m);
        dial.current!.style.transform = "rotate(" + m.gravity + "rad)";
        const stride = looping ? 3 : 5;
        if (!previous || Math.floor(previous / stride) !== Math.floor(tape.cursor / stride)) {
          refreshTape();
        }
      }
      id = requestAnimationFrame(loop);
    }
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [m, tape, paused, slow, looping, isActive]);

  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
    paint(ctx, m);
    dial.current!.style.transform = "rotate(" + m.gravity + "rad)";
  }, [m, revision]);

  function handle(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") onClose?.();
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (!e.repeat) pause((v) => !v);
    }
    const direction = [
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
    ].indexOf(e.key);
    if (direction >= 0) {
      e.preventDefault();
      gravity((direction * Math.PI) / 2);
    }
    if (e.key === "r" && !e.repeat && tape.cursor > 0) seek(tape.cursor - 60);
    if (e.key === "b") add();
    if (e.code === "KeyL" && !e.repeat) toggleLoop();
  }
  useStudioWindow("/clockwork", windowId, isActive, "?case=" + presets[m.index], (search) => {
    const next = caseFrom(search);
    if (next !== m.index) load(next);
  }, handle);
  const fileMenu = useMemo(() => [
    { title: "Reset", action: () => load(m.index) },
    null,
    { title: "Open Print Lab", action: () => openFinderView("/print-lab") },
    { title: "Open Scrapbook", action: () => openFinderView("/scrapbook") },
  ], [load, m.index]);
  useFocusedAppMenu(windowId, undefined, fileMenu);

  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    endLoop();
    const p = pointer(e);
    setNotice("");
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 0) m.magnet = p;
    if (tool === 1) {
      m.selected = m.wheels.findIndex(
        (w) => Math.hypot(w.x - p.x, w.y - p.y) <= w.r + 4,
      );
      if (m.selected === -1) setNotice("Grab a wheel by its hub.");
      else {
        const w = m.wheels[m.selected];
        grab.current = { x: w.x - p.x, y: w.y - p.y };
      }
    }
    if (tool === 2) m.preview = { ...p, u: p.x, v: p.y };
    if (tool === 3) return add(p);
    update();
  }
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p = pointer(e);
    if (m.magnet) m.magnet = p;
    if (m.selected !== -1) reposition(m, { x: p.x + grab.current.x, y: p.y + grab.current.y });
    if (m.preview) {
      m.preview.u = p.x;
      m.preview.v = p.y;
    }
    if ((paused || slow) && (m.magnet || m.selected !== -1 || m.preview)) update();
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || (!m.magnet && !m.preview && m.selected === -1)) return;
    const r = m.preview;
    if (r && e.type === "pointerup") {
      if (Math.hypot(r.u - r.x, r.v - r.y) < 14) {
        const i = m.rails.findIndex(
          (other, i) => i >= m.base && distance(r, other) < 12,
        );
        if (i >= 0) m.rails.splice(i, 1);
        else setNotice("Drag farther to add a rail.");
      } else if (m.rails.length >= m.base + 12)
        setNotice("12 rails fitted. Tap a custom rail to remove it.");
      else if (m.wheels.some((w) => distance(w, r) < w.r + 6))
        setNotice("Rail crosses a wheel. Leave a little more room.");
      else m.rails.push(r);
    }
    m.magnet = null;
    m.preview = null;
    m.selected = -1;
    update();
  }
  return (
    <section className={s.page} aria-label="Clockwork">
      <div className={s.row}>
        <div className={s.stage}>
          <canvas
            ref={canvas}
            width="600"
            height="400"
            tabIndex={0}
            role="img"
            aria-label={hints[tool]}
            style={{ cursor: tool === 1 ? m.selected === -1 ? "grab" : "grabbing" : "crosshair" }}
            onPointerDown={down}
            onPointerMove={drag}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
          />
          <div className={s.tape}>
            <MacButton
              onClick={() => seek(tape.cursor - 60)}
              disabled={!tape.cursor}
            >
              ↞ 2s
            </MacButton>
            <input
              aria-label="Rewind the last eight seconds"
              aria-valuetext={(tape.cursor / 30).toFixed(2) + " seconds"}
              type="range"
              min="0"
              disabled={tape.frames.length < 2}
              max={Math.max(tape.frames.length - 1, 1)}
              value={tape.cursor}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <MacButton
              aria-pressed={looping}
              aria-keyshortcuts="L"
              disabled={tape.frames.length < 2}
              title="Loop the recorded tape (L)"
              onClick={toggleLoop}
            >
              Loop
            </MacButton>
            <MacButton onClick={() => pause(!paused)}>
              {paused ? "Play" : "Pause"}
            </MacButton>
            <MacButton aria-pressed={slow} onClick={() => slowDown(!slow)}>
              ¼×
            </MacButton>
          </div>
          {looping ? (
            <p className={s.counter}>
              <span>{(tape.cursor / 30).toFixed(2)} / {((tape.frames.length - 1) / 30).toFixed(2)} s</span>
              <span>Edit to stop replay.</span>
            </p>
          ) : <p role="status">{notice || hints[tool]}</p>}
        </div>
        <aside>
          <div className={s.presets}>
            {names.map((name, i) => (
              <button
                key={name}
                onClick={() => load(i)}
                aria-pressed={m.index === i}
              >
                {name}
              </button>
            ))}
          </div>
          <div className={s.tools}>
            {tools.map((label, i) => (
              <MacButton
                key={label}
                aria-pressed={i === tool}
                onClick={() => {
                  choose(i);
                  setNotice("");
                }}
              >
                {label}
              </MacButton>
            ))}
          </div>
          <div className={s.gravity}>
            <button
              className={s.gauge}
              aria-label="Turn gravity clockwise"
              title="Turn gravity clockwise"
              onClick={() =>
                gravity(
                  ((Math.round(m.gravity / (Math.PI / 2)) + 1) * Math.PI) /
                    2,
                )
              }
            >
              <span ref={dial}>➤</span>
            </button>
            <div>
              Gravity
              <MacButton
                aria-pressed={m.rotate}
                onClick={() => {
                  endLoop();
                  m.rotate = !m.rotate;
                  update();
                }}
              >
                {m.rotate ? "Auto" : "Fixed"}
              </MacButton>
            </div>
          </div>
          <div className={s.actions}>
            <MacButton
              onClick={() => add()}
              disabled={m.balls.length >= limit}
            >
              ＋ Ball <kbd>{String(m.balls.length).padStart(2, "0")}</kbd>
            </MacButton>
            <MacButton onClick={() => load(m.index)}>Reset</MacButton>
          </div>
        </aside>
      </div>
    </section>
  );
}
