import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MacAlertDialog } from "../UIKit/MacAlertDialog";
import { MOTION_DURATION_MS, type MotionCard } from "./filmstrip/motionRecorder";
import s from "./FinderHeights.module.scss";

export function MotionCardCounter({ progress, onCancel }: { progress: number; onCancel: () => void }) {
  const remaining = ((1 - progress) * MOTION_DURATION_MS / 1000).toFixed(1);
  return (
    <button className={s.recording} type="button" onClick={onCancel} aria-keyshortcuts="Escape"
      title="Cancel recording (Esc)" aria-label="Cancel recording">
      <span className={s.counter} aria-hidden="true"><span><span className={s.recLabel}>REC </span>{remaining} s</span></span>
      <span className={s.cut} aria-hidden="true">Cancel</span>
    </button>
  );
}

export function MotionCardPreview({ card, caption, onClose }: {
  card: MotionCard; caption: string; onClose: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener("change", reduce);
    return () => preference.removeEventListener("change", reduce);
  }, []);

  useLayoutEffect(() => {
    const target = image.current!;
    const url = URL.createObjectURL(playing ? card.gif : card.still);
    let timer: number | undefined;
    const loaded = () => { timer = window.setTimeout(() => setPlaying(false), MOTION_DURATION_MS); };
    if (playing) target.addEventListener("load", loaded, { once: true });
    target.src = url;
    return () => {
      window.clearTimeout(timer);
      target.removeEventListener("load", loaded);
      URL.revokeObjectURL(url);
    };
  }, [card, playing]);

  function save() {
    const link = document.createElement("a");
    const url = URL.createObjectURL(card.gif);
    link.href = url;
    link.download = "Finder Heights - " + caption.replaceAll(" / ", " - ") + ".gif";
    try {
      link.click();
      onClose();
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }

  return (
    <MacAlertDialog title="Moving postcard" leadingLabel={playing ? "Stop" : "Play"}
      onLeading={() => setPlaying(!playing)} confirmLabel="Save GIF" onConfirm={save}
      cancelLabel="Discard" onCancel={onClose}>
      <figure className={s.motionPreview}>
        <img ref={image} alt={caption + " moving postcard"} />
        <figcaption>{caption}<span>{MOTION_DURATION_MS / 1000} s</span></figcaption>
      </figure>
    </MacAlertDialog>
  );
}
