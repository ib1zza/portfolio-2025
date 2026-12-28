import { useLayoutEffect, useRef, type RefObject } from "react";
import type { World } from "./runtime";
import s from "../FinderHeights.module.scss";

type Props = {
  canvas: RefObject<HTMLCanvasElement | null>;
  world: RefObject<World | null>;
  onSelect: (index: number) => void;
};

export function MapControls({ canvas, world, onSelect }: Props) {
  const pin = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const view = canvas.current!;
    const scene = world.current!;
    scene.setWalkPin(pin.current);
    const fingers = new Map<number, { x: number; y: number }>();
    let moved = false;

    view.style.cursor = "grab";

    function begin(e: PointerEvent) {
      if (e.button !== 0 || fingers.size >= 2) return;
      e.preventDefault();
      view.focus({ preventScroll: true });
      view.setPointerCapture(e.pointerId);
      moved = fingers.size > 0;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    function move(e: PointerEvent) {
      const finger = fingers.get(e.pointerId);
      if (!finger) return;
      const dx = e.clientX - finger.x;
      const dy = e.clientY - finger.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      view.style.cursor = "grabbing";
      const rect = view.getBoundingClientRect();
      if (fingers.size === 2) {
        const other = [...fingers.values()].find((f) => f !== finger)!;
        const before = Math.hypot(finger.x - other.x, finger.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (before > 8 && after > 8) {
          const u = ((finger.x + other.x) / 2 - rect.left) / rect.width;
          const v = ((finger.y + other.y) / 2 - rect.top) / rect.height;
          scene.zoom(Math.log(after / before) / Math.log(1.22), u, v);
        }
      }
      finger.x = e.clientX;
      finger.y = e.clientY;
      scene.pan(dx / rect.width / fingers.size, dy / rect.height / fingers.size);
    }

    function end(e: PointerEvent) {
      const finger = fingers.get(e.pointerId);
      if (!finger) return;
      fingers.delete(e.pointerId);
      if (!fingers.size) view.style.cursor = "grab";
      if (moved || e.type !== "pointerup" || Math.hypot(e.clientX - finger.x, e.clientY - finger.y) >= 5) return;
      const rect = view.getBoundingClientRect();
      onSelect(scene.pickMap((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height));
    }

    function wheel(e: WheelEvent) {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1;
      const rect = view.getBoundingClientRect();
      scene.zoom(
        Math.max(-2, Math.min(2, -e.deltaY * unit / 100)),
        (e.clientX - rect.left) / rect.width,
        (e.clientY - rect.top) / rect.height,
      );
    }

    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || !["+", "=", "-"].includes(e.key)) return;
      e.preventDefault();
      scene.zoom(e.key === "-" ? -1 : 1);
    }

    function reset() {
      for (const id of fingers.keys()) {
        if (view.hasPointerCapture(id)) view.releasePointerCapture(id);
      }
      fingers.clear();
      view.style.cursor = "grab";
    }

    const controller = new AbortController();
    const { signal } = controller;
    view.addEventListener("pointerdown", begin, { signal });
    view.addEventListener("pointermove", move, { signal });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      view.addEventListener(event, end, { signal });
    }
    view.addEventListener("wheel", wheel, { signal, passive: false });
    view.addEventListener("keydown", key, { signal });
    view.addEventListener("blur", reset, { signal });
    window.addEventListener("blur", reset, { signal });
    return () => {
      scene.setWalkPin(null);
      controller.abort();
      reset();
      view.style.cursor = "";
    };
  }, [canvas, world, onSelect]);

  return (
    <button ref={pin} hidden type="button" className={s.walkPin}
      title="Return to my position" aria-label="Return to my position" onClick={() => world.current?.resumeWalk()}>
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="11" fill="white" stroke="white" strokeWidth="4" />
        <circle cx="13" cy="13" r="11" fill="white" stroke="black" strokeWidth="2" />
        <path d="M13 4 L20 20 L13 16 L6 20 Z" fill="black" />
      </svg>
    </button>
  );
}
