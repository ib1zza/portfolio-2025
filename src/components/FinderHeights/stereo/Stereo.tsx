import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { MacButton } from "../../UIKit/MacButton";
import { saveFile } from "../saveFile";
import type { StereoPrint } from "./useStereoShot";
import { cardPNG, drawCard, loop, sequence, stepTime } from "./print";
import s from "./Stereo.module.scss";

type Props = {
  shot: StereoPrint;
  active: boolean;
  onClose: () => void;
};

function Camera({ angle }: { angle: number }) {
  return (
    <svg className={s.camera} viewBox="0 0 124 72" aria-hidden="true">
      <path d="M4 13H28V8H38V4H86V8H96V13H120V70H4ZM12 6H24V11H12ZM100 7H112V11H100Z" />
      <path fill="white" d="M7 16H117V67H7ZM43 7H81V13H43Z" />
      <path d="M7 27H117V59H7ZM56 18H68V24H56Z"/>
      {[32, 92].map(cx => <g key={cx} transform={"translate(" + cx + " 42)"}>
        <circle r="23" fill="white" />
        <circle r="21" />
        <circle r="17" fill="white" />
        <circle r="15" />
        <g transform={"translate(" + angle * 3 + " 0)"} fill="white">
          <path d="M-6-4h3v-4h6v5h-3v3h-6Z" />
          <path d="M3 4h3v3h-3Z" />
        </g>
      </g>)}
    </svg>
  );
}

export default function Stereo({ shot, active, onClose }: Props) {
  const view = useRef<HTMLCanvasElement>(null);
  const [pair, setPair] = useState(false);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [message, report] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const index = sequence[phase];

  useLayoutEffect(() => {
    if (active) view.current?.focus({ preventScroll: true });
  }, [active]);
  useLayoutEffect(() => {
    const canvas = view.current!;
    if (pair) {
      drawCard(canvas, shot);
      return;
    }
    const frame = shot.views[index];
    if (canvas.width !== frame.width || canvas.height !== frame.height) {
      canvas.width = frame.width;
      canvas.height = frame.height;
    }
    canvas.getContext("2d", { alpha: false })?.putImageData(frame, 0, 0);
  }, [pair, index, shot]);
  useLayoutEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (!active || !playing || pair) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => setPlaying(false);
    const id = window.setInterval(() => {
      if (!document.hidden) setPhase(p => (p + 1) % sequence.length);
    }, stepTime);
    reduce.addEventListener("change", stop);
    return () => {
      window.clearInterval(id);
      reduce.removeEventListener("change", stop);
    };
  }, [playing, pair, active]);

  function inspect(value: number) {
    setPlaying(false);
    setPhase(sequence.indexOf(Math.max(0, Math.min(4, value))));
  }
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    if (pair || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    inspect(Math.floor((e.clientX - box.left) / box.width * shot.views.length));
  }
  async function save(format: "gif" | "png") {
    if (pending.current) return;
    const job = new AbortController();
    pending.current = job;
    setSaving(true);
    report("");
    try {
      const file = format === "gif" ? loop(shot) : await cardPNG(shot);
      if (!job.signal.aborted) {
        saveFile(file, "Finder Heights - " + (format === "gif" ? "Stereo.gif" : "Stereo Pair.png"));
      }
    } catch {
      if (!job.signal.aborted) report("Cannot save this photo. Try the other format.");
    } finally {
      pending.current = null;
      if (!job.signal.aborted) setSaving(false);
    }
  }

  return (
    <div role="dialog" aria-label="Stereo photo" className={s.panel} inert={!active}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") { e.preventDefault(); onClose(); }
      }}>
      <header>
        <h2>Stereo photo</h2>
        <MacButton onClick={onClose}>Done</MacButton>
      </header>
      <div className={s.desk}>
        <div className={s.vise} data-pair={pair}>
          <canvas ref={view} tabIndex={0} role={pair ? "img" : "slider"}
            width={512} height={512} aria-label={pair ? "Left and right camera views" : "Viewpoint"}
            aria-valuemin={pair ? undefined : 1} aria-valuemax={pair ? undefined : 5}
            aria-valuenow={pair ? undefined : index + 1}
            onPointerDown={(e) => {
              if (pair || !e.isPrimary || e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.focus({ preventScroll: true });
              e.currentTarget.setPointerCapture(e.pointerId);
              drag(e);
            }}
            onPointerMove={drag}
            onKeyDown={e => {
              if (pair) return;
              if (e.key === "ArrowRight" || e.key === "ArrowUp") inspect(index + 1);
              else if (e.key === "ArrowLeft" || e.key === "ArrowDown") inspect(index - 1);
              else if (e.key === "Home") inspect(0);
              else if (e.key === "End") inspect(4);
              else if (e.key === " ") setPlaying(!playing);
              else return;
              e.preventDefault();
            }}
          />
        </div>
        <div className={s.controls}>
          <Camera angle={pair ? 0 : index - 2} />
          <h3>{shot.caption}</h3>
          <div className={s.modes}>
            <MacButton onClick={() => { setPair(false); setPlaying(pair || !playing); }} isPressed={playing && !pair}>
              {playing && !pair ? "Pause" : "Play"}
            </MacButton>
            <MacButton onClick={() => { setPlaying(false); setPair(!pair); }}
              aria-pressed={pair} isPressed={pair}>Pair</MacButton>
          </div>
          <div className={s.gauge} aria-hidden="true">
            {shot.views.map((_, i) => <i key={i} data-active={pair ? i === 0 || i === 4 : i === index} />)}
          </div>
          <p>{pair ? "The left and right views fit on a single stereo card." : "Drag across the photo or use the arrow keys to shift your view."}</p>
          <div className={s.export}>
            <MacButton disabled={saving} onClick={() => save("gif")}>Save GIF</MacButton>
            <MacButton disabled={saving} onClick={() => save("png")}>Save pair PNG</MacButton>
          </div>
          {message && <p role="status">{message}</p>}
        </div>
      </div>
    </div>
  );
}
