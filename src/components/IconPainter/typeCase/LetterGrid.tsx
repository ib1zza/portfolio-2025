import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { baseline, bit, columns, rows, type Glyph } from "../../../features/typeCase/matrix";
import { stroke, type Point } from "../../../features/typeCase/editor";
import { dots } from "../../../features/typeCase/specimen";
import s from "./TypeCase.module.scss";

const scale = 32;
const bound = (x:number,y:number) => ({
  x:Math.min(columns-1, Math.max(0, x)),
  y:Math.min(rows-1, Math.max(0, y)),
});

type Props = {
  disabled: boolean;
  letter: string;
  glyph: Glyph;
  onPaint: (result:Glyph) => void;
  onPreview: (result: Glyph | null) => void;
};

function point(event: PointerEvent<HTMLCanvasElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return bound(Math.floor((event.clientX - box.left) * columns / box.width),
    Math.floor((event.clientY - box.top) * rows / box.height));
}

export function LetterGrid({disabled, letter, glyph, onPaint, onPreview}:Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const trail = useRef<{id:number; mark:Point; next:Glyph; brush:boolean} | null>(null);
  const [caret, setCaret] = useState<Point | null>(null);
  const space = letter === " ";

  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d", {alpha:false})!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = "#000";
    dots(ctx, glyph, 0, 0, scale);
    // Invert the rules so the grid stays visible inside a filled stroke.
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.globalCompositeOperation = "difference";
    for (let x=1; x<columns; x++) {
      for (let y=0; y<canvas.height; y+=6) ctx.fillRect(x*scale-1,y,2,2);
    }
    for (let y=1; y<rows; y++) {
      if (y===baseline) ctx.fillRect(0,y*scale-1,canvas.width,2);
      else for (let x=0; x<canvas.width; x+=6) ctx.fillRect(x,y*scale-1,2,2);
    }
    if (caret) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff";
      ctx.strokeRect(caret.x*scale+5,caret.y*scale+5,scale-10,scale-10);
    }
    ctx.restore();
  }, [glyph, caret]);

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    const line = trail.current;
    if (!line || event.pointerId !== line.id) return;
    const mark = point(event);
    if (line.mark.x === mark.x && line.mark.y === mark.y) return;
    line.next = stroke(line.next,line.mark,mark,line.brush);
    line.mark = mark;
    onPreview(line.next);
  }

  function cancel(event: PointerEvent<HTMLCanvasElement>) {
    if (trail.current?.id !== event.pointerId) return;
    trail.current = null;
    onPreview(null);
  }

  function move(event: KeyboardEvent<HTMLCanvasElement>) {
    if (trail.current || disabled || space) return;
    const cursor = caret ?? {x:0, y:0};
    const {x,y} = cursor;
    switch (event.key) {
      case "ArrowUp": setCaret(bound(x,y-1)); break;
      case "ArrowDown": setCaret(bound(x,y+1)); break;
      case "ArrowLeft": setCaret(bound(x-1,y)); break;
      case "ArrowRight": setCaret(bound(x+1,y)); break;
      case " ":
      case "Enter":
        setCaret(cursor);
        if (!event.repeat) onPaint(stroke(glyph,cursor,cursor,!(glyph.rows[y] & bit(x))));
        break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  return <canvas className={s.grid} ref={ref} width={columns*scale} height={rows*scale}
    role="button" aria-disabled={space || disabled} tabIndex={space || disabled ? -1 : 0}
    aria-label={"Draw " + (space ? "space" : letter) + ". Arrows move, Space toggles a dot."}
    onKeyDown={move} onBlur={() => setCaret(null)}
    onFocus={event => {
      if (event.currentTarget.matches(":focus-visible")) setCaret({x:0,y:0});
    }}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0 || trail.current || disabled || space) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setCaret(null);
      const mark = point(event);
      const brush = !(glyph.rows[mark.y] & bit(mark.x));
      const next = stroke(glyph,mark,mark,brush);
      trail.current = {id:event.pointerId,mark,next,brush};
      onPreview(next);
    }}
    onPointerMove={draw}
    onPointerUp={event => {
      if (event.pointerId !== trail.current?.id) return;
      draw(event);
      const {next} = trail.current;
      trail.current = null;
      onPaint(next);
    }}
    onLostPointerCapture={cancel} onPointerCancel={cancel}
  />;
}
