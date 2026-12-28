import { MacButton } from "../../components/UIKit/MacButton";
import s from "./TourOverlay.module.scss";

interface TourOverlayProps {
  index: number;
  title: string;
  caption: string;
  target: { x: number; y: number } | null;
  bounds: { left: number; top: number; width: number; height: number };
  paused: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onPause: () => void;
  onExplore: () => void;
}

const hand = "M1 6h1V5h10V4h-2V3H9V2h1V1h4v1h2v1h2v1h2v1h4v10h-6v1h-8v-1H9v-2H8v-2H7V8H2V7H1Z";
const corners = "M-12 -6v-6h6 M6 -12h6v6 M12 6v6H6 M-6 12h-6V6";

export default function TourOverlay({
  index,
  title,
  caption,
  target,
  bounds,
  paused,
  onPrevious,
  onNext,
  onPause,
  onExplore,
}: TourOverlayProps) {
  const x = Math.round(target ? target.x - bounds.left : bounds.width / 2);
  const y = Math.round(target ? target.y - bounds.top : bounds.height - 100);
  const dockAbove = target !== null && y > bounds.height / 2 && bounds.height - y < 190;

  return (
    <div className={s.overlay} style={bounds}>
      <div
        className={s.pointer}
        aria-hidden="true"
        style={{
          transform: `translate(${x}px, ${y}px)`,
          visibility: target ? "visible" : "hidden",
        }}
      >
        <svg width="30" height="30" viewBox="-15 -15 30 30" fill="none">
          <path d={corners} stroke="white" strokeWidth="4" />
          <path d={corners} stroke="black" strokeWidth="2" />
        </svg>
        <svg
          className={s.hand}
          data-flipped={x > bounds.width - 72}
          width="52"
          height="36"
          viewBox="0 0 26 18"
          fill="white"
        >
          <path d={hand} stroke="white" strokeWidth="3" />
          <path d={hand} stroke="black" />
          <path d="M7 8h5m-4 3h4m-3 2h3M20 5v10" stroke="black" />
        </svg>
      </div>
      <section
        data-tour-controls=""
        className={s.dock}
        data-above={dockAbove}
        aria-label="Desktop tour"
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div aria-live="polite" aria-atomic="true">
          <div className={s.heading}>
            <span>{title}</span>
            <span>{index + 1} of 3</span>
          </div>
          <p className={s.caption}>{caption}</p>
        </div>
        <div className={s.buttons}>
          <MacButton disabled={index === 0} onClick={onPrevious}>
            Previous
          </MacButton>
          <MacButton onClick={onPause}>{paused ? "Play" : "Pause"}</MacButton>
          <MacButton disabled={index === 2} onClick={onNext}>
            Next
          </MacButton>
          <MacButton
            variant="default"
            onClick={onExplore}
            title="End the tour and explore this work"
          >
            Explore
          </MacButton>
        </div>
      </section>
    </div>
  );
}
