import clsx from "clsx";
import { useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { GRID_SIZE } from "./constants";
import { drawPixels, getIndexFromEvent, paintLine, paintPixel } from "./helpers";
import type { Tool } from "./types";
import s from "./IconPainter.module.scss";

const scale = 8;

function drawFrame(canvas: HTMLCanvasElement | null, pixels: boolean[], previous?: boolean[]) {
  drawPixels(canvas, pixels, scale);
  const context = canvas?.getContext("2d");
  if (!previous || !context) return;
  context.fillStyle = "#000";
  previous.forEach((on, i) => {
    if (!on || pixels[i]) return;
    const x = (i % GRID_SIZE) * scale;
    const y = Math.floor(i / GRID_SIZE) * scale;
    for (let dy = 0; dy < scale; dy += 2) {
      for (let dx = dy % 4; dx < scale; dx += 4) {
        context.fillRect(x + dx, y + dy, 2, 2);
      }
    }
  });
}

export interface FrameCanvasHandle {
  takeStroke: () => boolean[] | undefined;
}

interface FrameCanvasProps {
  ref: Ref<FrameCanvasHandle>;
  pixels: boolean[];
  previous?: boolean[];
  grid: boolean;
  playing: boolean;
  tool: Tool;
  onPaint: (pixels: boolean[]) => void;
}

export function FrameCanvas({ ref, pixels, previous, grid, playing, tool, onPaint }: FrameCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ pointer: number; last: number; draft: boolean[] } | null>(null);
  const [cursor, setCursor] = useState(0);

  useImperativeHandle(ref, () => ({
    takeStroke() {
      const draft = stroke.current?.draft;
      stroke.current = null;
      return draft;
    },
  }), []);

  useLayoutEffect(() => {
    stroke.current = null;
    drawFrame(canvas.current, pixels, previous);
  }, [pixels, previous]);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (playing || stroke.current || event.button !== 0) return;
    const index = getIndexFromEvent(event);
    if (index === null) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const draft = paintPixel(pixels, index, tool);
    stroke.current = { pointer: event.pointerId, last: index, draft };
    drawFrame(canvas.current, draft, previous);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = stroke.current;
    if (!current || event.pointerId !== current.pointer || tool === "fill") return;
    const index = getIndexFromEvent(event);
    if (index === null || index === current.last) return;
    current.draft = paintLine(current.draft, current.last, index, tool);
    current.last = index;
    drawFrame(canvas.current, current.draft, previous);
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const current = stroke.current;
    if (!current || event.pointerId !== current.pointer) return;
    if (event.type === "pointerup") move(event);
    stroke.current = null;
    onPaint(current.draft);
  }

  const x = cursor % GRID_SIZE;
  const y = Math.floor(cursor / GRID_SIZE);

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (playing || stroke.current || event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft": if (x > 0) setCursor(cursor - 1); break;
      case "ArrowRight": if (x < GRID_SIZE - 1) setCursor(cursor + 1); break;
      case "ArrowUp": if (y > 0) setCursor(cursor - GRID_SIZE); break;
      case "ArrowDown": if (y < GRID_SIZE - 1) setCursor(cursor + GRID_SIZE); break;
      case " ":
      case "Enter": onPaint(paintPixel(pixels, cursor, tool)); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div
      className={clsx(s.canvas, s.frameCanvas, grid && s.grid)}
      tabIndex={playing ? -1 : 0}
      role="group"
      aria-label={playing ? "Loop preview" : `Frame canvas. Column ${x + 1}, row ${y + 1}. Arrow keys move, Space paints.`}
      onKeyDown={keyboard}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      <canvas ref={canvas} className={s.canvasBitmap}
        width={GRID_SIZE * scale} height={GRID_SIZE * scale} aria-hidden="true" />
      <span className={s.pixelCursor} style={{ left: `${100 * x / GRID_SIZE}%`, top: `${100 * y / GRID_SIZE}%` }} />
    </div>
  );
}
