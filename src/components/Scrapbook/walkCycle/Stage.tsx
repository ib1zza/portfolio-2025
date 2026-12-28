import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import { MacButton } from "../../UIKit/MacButton";
import type { ScenePlan } from "./render";
import { sceneFrames } from "./render";
import type { Position, Scenery } from "./scene";
import { edge } from "./scene";
import { brush, choreography, smoothPath } from "./timeline";
import s from "./WalkCycle.module.scss";

export type Tool = "path" | "cover" | "erase";
type Stroke = {
  id: number;
  last: Position;
  scene: Scenery;
};

interface StageProps {
  plan: ScenePlan;
  active: boolean;
  busy: boolean;
  playing: boolean;
  tool: Tool | null;
  radius: number;
  delay: number;
  change: (next: Scenery) => void;
  play: (run: boolean) => void;
  message: (text: string) => void;
  frame: { current: number };
}

const clamp = (n: number) => Math.min(edge - 1, Math.max(0, Math.round(n)));

function point(event: PointerEvent<HTMLCanvasElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: clamp((event.clientX - box.x) * edge / box.width),
    y: clamp((event.clientY - box.y) * edge / box.height),
  };
}

function tracing(pen: CanvasRenderingContext2D, scene: Scenery, tool: Tool, cursor: Position | null, size: number) {
  pen.save();
  if (tool !== "path") {
    const paper = pen.getImageData(0, 0, edge, edge);
    for (let i = 0; i < scene.mask.length; i++) {
      if (!scene.mask[i]) continue;
      const ink = (i + (i >> 9)) % 9 < 5 ? 255 : 0;
      const j = i * 4;
      paper.data[j] = paper.data[j + 1] = paper.data[j + 2] = ink;
    }
    pen.putImageData(paper, 0, 0);
  }
  pen.beginPath();
  pen.lineCap = "round";
  pen.lineJoin = "round";
  scene.path.forEach((p, i) => {
    if (i) pen.lineTo(p.x, p.y);
    else pen.moveTo(p.x, p.y);
  });
  pen.lineWidth = 5;
  pen.strokeStyle = "white";
  pen.stroke();
  pen.lineWidth = 3;
  pen.strokeStyle = "black";
  pen.setLineDash([6, 8]);
  pen.stroke();
  pen.setLineDash([]);
  if (cursor) {
    pen.beginPath();
    pen.arc(cursor.x, cursor.y, tool === "path" ? 6 : size, 0, 2 * Math.PI);
    pen.strokeStyle = "white";
    pen.lineWidth = 4;
    pen.stroke();
    pen.strokeStyle = "black";
    pen.lineWidth = 2;
    pen.stroke();
  }
  pen.restore();
}

export function Stage({ active, busy, plan, playing, tool, radius, change, play, message, delay, frame }: StageProps) {
  const view = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const cursor = useRef<Position | null>(null);
  const [offset, setOffset] = useState(() => frame.current);
  const render = useMemo(() => sceneFrames(plan), [plan]);
  const length = plan.poses.length;
  const index = Math.max(0, Math.min(length - 1, offset));
  useEffect(() => {
    setOffset(value => Math.min(value, length - 1));
  }, [length]);
  const position = useRef<Position[]>([]);
  const [hovering, redraw] = useState(0);

  useLayoutEffect(() => {
    frame.current = index;
    const pen = view.current?.getContext("2d", { willReadFrequently: true });
    if (!pen || !active) return;
    pen.putImageData(new ImageData(render(index), edge, edge), 0, 0);
    if (tool) tracing(pen, stroke.current?.scene ?? plan.scenery, tool, cursor.current, radius);
  }, [plan, index, active, tool, radius, render, frame, hovering]);

  useEffect(() => {
    stroke.current = null;
    cursor.current = null;
    position.current = [];
    redraw(n => n + 1);
  }, [active, tool]);

  useEffect(() => {
    if (!playing || !active) return;
    let timer = 0;
    function resume() {
      window.clearInterval(timer);
      if (!document.hidden) {
        timer = window.setInterval(() => setOffset(i => (Math.min(i, length - 1) + 1) % length), delay);
      }
    }
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [active, playing, delay, length]);

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!active || !event.isPrimary || event.button !== 0) return;
    if (!tool) {
      play(!playing);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const here = point(event);
    const scene = { ...plan.scenery };
    if (tool === "path") {
      scene.path = [here];
    } else {
      scene.mask = scene.mask.slice();
      brush(scene.mask, here, here, radius, tool === "cover");
    }
    position.current = [];
    stroke.current = { id: event.pointerId, last: here, scene };
    cursor.current = here;
    redraw(n => n + 1);
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!tool || !event.isPrimary) return;
    const here = point(event);
    const part = stroke.current;
    cursor.current = here;
    if (part && part.id === event.pointerId) {
      if (tool === "path") {
        if (Math.hypot(part.last.x - here.x, part.last.y - here.y) > 2) {
          part.scene.path.push(here);
          part.last = here;
        }
      } else {
        brush(part.scene.mask, part.last, here, radius, tool === "cover");
        part.last = here;
      }
    }
    redraw(n => n + 1);
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const part = stroke.current;
    if (!part || part.id !== event.pointerId) return;
    draw(event);
    stroke.current = null;
    if (tool === "path") {
      part.scene.path = smoothPath(part.scene.path);
      const poses = choreography(part.scene.path, plan.actor, plan.size);
      if (!poses.length) {
        message("Drag a longer line to set the route.");
        return;
      }
      setOffset(0);
    }
    change(part.scene);
  }
  function cancel() {
    stroke.current = null;
    cursor.current = null;
    position.current = [];
    redraw(n => n + 1);
  }

  function key(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!active || event.metaKey || event.ctrlKey || event.altKey) return;
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    };
    if (!step[event.key] && event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    const delta = step[event.key];
    if (!tool) {
      if (delta) {
        play(false);
        setOffset((index + (delta[0] || delta[1]) + length) % length);
      } else if (!event.repeat) play(!playing);
      return;
    }
    const here = cursor.current ?? { x: 256, y: 390 };
    if (delta) {
      const by = event.shiftKey ? 20 : 4;
      cursor.current = { x: clamp(here.x + by * delta[0]), y: clamp(here.y + by * delta[1]) };
      redraw(n => n + 1);
    } else if (tool !== "path") {
      const mask = plan.scenery.mask.slice();
      brush(mask, here, here, radius, tool === "cover");
      change({ ...plan.scenery, mask });
    } else {
      const points = position.current;
      points.push(here);
      const next = { ...plan.scenery, path: points };
      if (event.key === "Enter" && choreography(points, plan.actor, plan.size).length) {
        change({ ...next, path: [...points] });
        setOffset(0);
        cancel();
      } else {
        stroke.current = { id: -1, last: here, scene: next };
        message("Move with arrows. Space adds a point. Enter finishes.");
        redraw(n => n + 1);
      }
    }
  }

  return <section className={s.stage} inert={busy || undefined}>
    <div className={s.paper}>
      <canvas ref={view} className={s.window} width={edge} height={edge}
        tabIndex={0} role="application" aria-label="Walk Cycle preview"
        aria-describedby="walk-director-help" data-edit={tool ?? undefined}
        onPointerDown={begin} onPointerMove={draw} onPointerUp={finish}
        onPointerCancel={cancel} onLostPointerCapture={event => {
          if (stroke.current?.id === event.pointerId) cancel();
        }}
        onPointerLeave={() => {
          if (!stroke.current && cursor.current) { cursor.current = null; redraw(n => n + 1); }
        }}
        onKeyDown={key} />
    </div>
    <div className={s.transport}>
      <MacButton onClick={() => play(!playing)}>
        <svg width="12" height="14" viewBox="0 0 6 7" shapeRendering="crispEdges" aria-hidden="true">
          <path d={playing ? "M0 0h2v7H0zM4 0h2v7H4z" : "M0 0h1v1h2v1h2v1h1v1H5v1H3v1H1v1H0z"} />
        </svg>
        {playing ? "Pause" : "Play"}
      </MacButton>
      <input type="range" min={0} max={length - 1} value={index} aria-label="Frame"
        aria-valuetext={String(index + 1) + " of " + length} onChange={event => {
          play(false);
          setOffset(Number(event.target.value));
        }} />
      <output aria-hidden="true">{String(index + 1).padStart(3, "0")}</output>
    </div>
  </section>;
}
