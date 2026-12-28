import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import type { StlMesh } from "../../features/modelViewer/stl";
import { useDocumentVisible } from "../../hooks/useDocumentVisible";
import { createReliefPrint } from "./reliefPrint";
import s from "./ReliefViewer.module.scss";

export interface ReliefTools {
  reset: () => void;
  capture: (signal: AbortSignal, lightOverride?: number) => Promise<HTMLCanvasElement>;
}

interface ReliefViewerProps {
  mesh: StlMesh;
  light: number;
  isActive: boolean;
  className: string;
  onReady: (tools: ReliefTools | null) => void;
}

export default function ReliefViewer({
  mesh, light, isActive, className, onReady,
}: ReliefViewerProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createReliefPrint> | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; scale: number } | null>(null);
  const [error, setError] = useState("");
  const visible = useDocumentVisible();
  const active = isActive && visible;

  const latest = useRef({ active, light, onReady });
  const invalidate = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    latest.current = { active, light, onReady };
  }, [active, light, onReady]);

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let frame = 0;
    let blocked = false;
    let announced = false;

    function unavailable(message: string) {
      blocked = true;
      announced = false;
      latest.current.onReady(null);
      setError(message);
    }

    function paint() {
      frame = 0;
      if (blocked || !element || !latest.current.active) return;
      let print: ReturnType<typeof createReliefPrint>;
      try {
        print = scene.current ??= createReliefPrint(element, mesh);
        const size = Math.min(element.clientWidth, element.clientHeight, 768);
        if (size > 0) print.render(latest.current.light, size);
      } catch {
        unavailable("This preview needs WebGL 2. Try another browser.");
        return;
      }

      if (!announced) {
        announced = true;
        setError("");
        latest.current.onReady({
          reset() {
            print.reset();
            requestDraw();
          },
          async capture(signal, angle = latest.current.light) {
            return print.capture(angle, signal);
          },
        });
      }
    }

    function requestDraw() {
      if (!frame && !blocked && latest.current.active) frame = requestAnimationFrame(paint);
    }

    function contextLost(event: Event) {
      event.preventDefault();
      drag.current = null;
      unavailable("The graphics connection was lost. Reopen the model if it doesn’t return.");
    }

    function restored() {
      blocked = false;
      setError("");
      requestDraw();
    }

    invalidate.current = requestDraw;
    const observer = new ResizeObserver(requestDraw);
    observer.observe(element);
    element.addEventListener("webglcontextlost", contextLost);
    element.addEventListener("webglcontextrestored", restored);
    requestDraw();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      element.removeEventListener("webglcontextlost", contextLost);
      element.removeEventListener("webglcontextrestored", restored);
      scene.current?.dispose();
      scene.current = null;
      drag.current = null;
      blocked = true;
      latest.current.onReady(null);
    };
  }, [mesh]);

  useLayoutEffect(() => {
    if (active) invalidate.current();
    else drag.current = null;
  }, [active, light]);

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    el.focus({ preventScroll: true });
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      scale: 180 / Math.min(el.clientWidth, el.clientHeight),
    };
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const from = drag.current;
    if (!active || from?.id !== event.pointerId) return;
    scene.current?.rotate((event.clientX - from.x) * from.scale, (event.clientY - from.y) * from.scale);
    from.x = event.clientX;
    from.y = event.clientY;
    invalidate.current();
  }

  function end(event: PointerEvent<HTMLCanvasElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  function key(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!active || event.metaKey || event.altKey || event.ctrlKey) return;
    const step = event.shiftKey ? 1 : 10;
    switch (event.key) {
      case "ArrowLeft": scene.current?.rotate(-step, 0); break;
      case "ArrowRight": scene.current?.rotate(step, 0); break;
      case "ArrowUp": scene.current?.rotate(0, -step); break;
      case "ArrowDown": scene.current?.rotate(0, step); break;
      case "Home": scene.current?.reset(); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    invalidate.current();
  }

  return (
    <div className={className}>
      <canvas
        ref={canvas}
        className={s.canvas}
        hidden={!!error}
        role="application"
        aria-label="3D model. Drag or use the arrow keys to rotate. Hold Shift for fine adjustments. Press Home to reset."
        tabIndex={0}
        onKeyDown={key}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onLostPointerCapture={end}
        onPointerCancel={end}
      />
      {error && <div className={s.error} role="alert">{error}</div>}
    </div>
  );
}
