import { memo, useId, useMemo, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { Appearance } from "./types";
import { faceArt } from "./art";
import { faces } from "./net";
import { pose } from "./pose";
import s from "./PaperModel.module.scss";

export const defaultAngle = -.55;
const degrees = Math.PI / 180;
const quarter = Math.PI / 2;

type Props = {
  progress: number;
  yaw: number;
  appearance: Appearance;
  setYaw: (yaw: number) => void;
  setProgress: (progress: number) => void;
  toggle: () => void;
};

const Illustration = memo(function Illustration({ art }: { art: string }) {
  // The drawing paths are local constants. faceArt accepts only a bounded inline PNG for the screen.
  return <g dangerouslySetInnerHTML={{ __html: art }} />;
});

export function ModelStage({ progress, yaw, appearance, setProgress, setYaw, toggle }: Props) {
  const pattern = useId();
  const grab = useRef<{ id: number; x: number; y: number; angle: number; folded: number; action?: "turn" | "fold" } | null>(null);
  const fraction = progress / 100;
  const smooth = fraction * fraction * (3 - 2 * fraction);
  const { placements, box } = useMemo(() => pose(fraction, yaw * smooth, -.32 * smooth), [fraction, yaw, smooth]);
  const drawings = useMemo(() => new Map(faces.map(part => [part.id, faceArt(part.id, appearance)])), [appearance]);
  const [x, y, w, h] = box;
  const margin = Math.max(w, h) * .075;

  function begin(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || !e.isPrimary || grab.current) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    setProgress(progress);
    grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: yaw, folded: progress };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const start = grab.current;
    if (start?.id !== e.pointerId) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.action && Math.max(Math.abs(dx), Math.abs(dy)) > 3) {
      start.action = Math.abs(dx) > Math.abs(dy) ? "turn" : "fold";
    }
    const bounds = e.currentTarget.getBoundingClientRect();
    if (start.action === "turn" && start.folded > 0) setYaw(start.angle + dx * Math.PI * 2 / bounds.width);
    if (start.action === "fold") setProgress(start.folded - dy * 145 / bounds.height);
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    if (grab.current?.id !== e.pointerId) return;
    const click = !grab.current.action;
    grab.current = null;
    if (click && e.type === "pointerup") toggle();
  }
  function keyboard(e: KeyboardEvent<SVGSVGElement>) {
    switch (e.key) {
      case "ArrowLeft": setYaw(yaw - (e.shiftKey ? quarter : 10 * degrees)); break;
      case "ArrowRight": setYaw(yaw + (e.shiftKey ? quarter : 10 * degrees)); break;
      case "ArrowDown": setProgress(progress - 5); break;
      case "ArrowUp": setProgress(progress + 5); break;
      case "Home": setProgress(0); break;
      case "End": setProgress(100); break;
      case " ":
      case "Enter": if (!e.repeat) toggle(); break;
      default: return;
    }
    e.preventDefault();
  }
  return (
    <svg role="button" aria-label="Fold the model. Drag across to turn, up or down to fold. Use arrows or Space."
      className={s.model} viewBox={[x - margin, y - margin, w + 2 * margin, h + 2 * margin].join(" ")}
      onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={end} onKeyDown={keyboard} tabIndex={0}>
      <defs>
        <pattern id={pattern} width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="2.4" height="2.4" fill="white" />
          <path d="M0 2.4L2.4 0M-.2 .2L.2 -.2M2.2 2.6L2.6 2.2" fill="none" stroke="#777" strokeWidth=".28" />
        </pattern>
      </defs>
      {placements.map(({ part, plane, area }) => {
        const { u, v, origin } = plane;
        const transform = "matrix(" + [u[0], u[1], v[0], v[1], origin[0], origin[1]].join(" ") + ")";
        const path = part.points.map(p => p.join(",")).join(" ");
        const tab = "label" in part;
        return (
          <g key={part.id} transform={transform}>
            <polygon points={path} fill={tab || area < 0 ? "url(#" + pattern + ")" : "white"}
              stroke="black" strokeWidth=".62" strokeLinejoin="round" />
            {area > 0 && (tab ? (
              <g transform={"translate(" + part.width / 2 + "," + part.height / 2 + ")"}>
                <circle r="2.6" fill="white" />
                <text y="1.5" textAnchor="middle" fontFamily="Arial" fontSize="4.3" fontWeight="bold">{part.label}</text>
              </g>
            ) : <Illustration art={drawings.get(part.id)!} />)}
          </g>
        );
      })}
    </svg>
  );
}
