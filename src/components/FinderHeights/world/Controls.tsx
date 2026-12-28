import { useLayoutEffect, useRef, type RefObject } from "react";
import type { WorldInput } from "./contracts";
import s from "./Controls.module.scss";

type Props = {
  canvas: RefObject<HTMLCanvasElement | null>;
  active: boolean;
  input: WorldInput;
  riding: boolean;
  viewing?: boolean;
  action: string;
  onAction: () => void;
  onInput: () => void;
  onPick: (u: number, v: number) => void;
};

const movement = new Set([
  "KeyW", "KeyS", "KeyA", "KeyD", "ArrowLeft", "ArrowRight",
  "ArrowUp", "ArrowDown", "ShiftLeft", "ShiftRight",
]);

export function Controls({ canvas, active, input, riding, viewing, action, onAction, onPick, onInput }: Props) {
  const stick = useRef<HTMLDivElement>(null);
  const pending = riding && action === "Stop requested";
  const canAct = !!action && !pending;
  const handlers = useRef({ onPick, onAction, onInput, canAct });
  useLayoutEffect(() => {
    handlers.current = { onPick, onAction, onInput, canAct };
  }, [onPick, onAction, onInput, canAct]);

  useLayoutEffect(() => {
    const target = canvas.current;
    if (!active || !target) return;
    const view = target;
    const pad = stick.current;
    const keys = new Set<string>();
    let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
    let thumb: number | undefined;
    let x = 0;
    let y = 0;
    const held = (code: string) => Number(keys.has(code));
    const clamp = (value: number) => Math.max(-1, Math.min(1, value));

    function sync() {
      input.forward = clamp(y + held("KeyW") + held("ArrowUp") - held("KeyS") - held("ArrowDown"));
      input.right = clamp(x + held("KeyD") - held("KeyA"));
      input.turn = held("ArrowRight") - held("ArrowLeft");
      input.sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
      handlers.current.onInput();
    }

    function keyDown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.isComposing) return;
      const use = e.code === "KeyE" || e.key === "Enter";
      if (!use && !movement.has(e.code)) return;
      if (!e.code.startsWith("Shift")) e.preventDefault();
      e.stopPropagation();
      if (use) {
        if (!e.repeat && handlers.current.canAct) handlers.current.onAction();
      } else if (riding && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
        input.lookY += e.code === "ArrowUp" ? -0.07 : 0.07;
        handlers.current.onInput();
      } else {
        keys.add(e.code);
        sync();
      }
    }

    function keyUp(e: KeyboardEvent) {
      if (keys.delete(e.code)) sync();
    }

    function begin(e: PointerEvent) {
      if (drag || e.button !== 0) return;
      e.preventDefault();
      view.focus({ preventScroll: true });
      view.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    }

    function move(e: PointerEvent) {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      const scale = Math.PI / Math.max(260, view.getBoundingClientRect().width);
      input.lookX += dx * scale;
      input.lookY += dy * scale;
      handlers.current.onInput();
    }

    function end(e: PointerEvent) {
      if (drag?.id !== e.pointerId) return;
      const tap = e.type === "pointerup" && !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4;
      drag = undefined;
      if (tap) {
        const rect = view.getBoundingClientRect();
        handlers.current.onPick((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
      }
    }

    function steer(e: PointerEvent) {
      if (!pad || e.pointerId !== thumb) return;
      const rect = pad.getBoundingClientRect();
      const dx = e.clientX - rect.left - rect.width / 2;
      const dy = e.clientY - rect.top - rect.height / 2;
      const radius = rect.width * 0.32;
      const distance = Math.max(radius, Math.hypot(dx, dy));
      x = dx / distance;
      y = -dy / distance;
      pad.style.setProperty("--x", x * radius + "px");
      pad.style.setProperty("--y", -y * radius + "px");
      sync();
    }

    function hold(e: PointerEvent) {
      if (!pad || thumb !== undefined || e.button !== 0) return;
      e.preventDefault();
      view.focus({ preventScroll: true });
      thumb = e.pointerId;
      pad.setPointerCapture(thumb);
      steer(e);
    }

    function release(e?: PointerEvent) {
      if (e && e.pointerId !== thumb) return;
      thumb = undefined;
      x = y = 0;
      pad?.style.removeProperty("--x");
      pad?.style.removeProperty("--y");
      sync();
    }

    function reset() {
      keys.clear();
      if (drag && view.hasPointerCapture(drag.id)) view.releasePointerCapture(drag.id);
      if (thumb !== undefined && pad?.hasPointerCapture(thumb)) pad.releasePointerCapture(thumb);
      drag = undefined;
      input.lookX = input.lookY = 0;
      release();
    }

    const controller = new AbortController();
    const options = { signal: controller.signal };
    view.addEventListener("keydown", keyDown, options);
    view.addEventListener("keyup", keyUp, options);
    view.addEventListener("blur", reset, options);
    window.addEventListener("blur", reset, options);
    document.addEventListener("visibilitychange", reset, options);
    view.addEventListener("pointerdown", begin, options);
    view.addEventListener("pointermove", move, options);
    pad?.addEventListener("pointerdown", hold, options);
    pad?.addEventListener("pointermove", steer, options);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      view.addEventListener(type, end, options);
      pad?.addEventListener(type, release, options);
    }
    return () => {
      controller.abort();
      reset();
    };
  }, [canvas, input, active, riding]);

  return (
    <div className={s.controls} style={viewing ? { display: "none" } : undefined}>
      {!riding && <div className={s.stick} ref={stick} aria-hidden="true" />}
      {pending && <span className={s.status} role="status">{action}</span>}
      {canAct && (
        <button type="button" className={s.action} disabled={!active}
          aria-keyshortcuts="E Enter" onClick={() => {
            canvas.current?.focus({ preventScroll: true });
            onAction();
          }}>
          <kbd aria-hidden="true">E</kbd>{action}
        </button>
      )}
    </div>
  );
}
