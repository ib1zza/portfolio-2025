import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DiskError, downloadPictures } from "../../features/scrapbook/disk";
import { MacButton } from "../UIKit/MacButton";
import type { usePrintArrangement } from "./usePrintArrangement";
import s from "./Arrange.module.scss";

type Props = {
  arrangement: ReturnType<typeof usePrintArrangement>;
  index: number;
  focusOnOpen: boolean;
  tram: ReactNode;
  onFirst: () => void;
  onNightLine: () => void;
};

export function Arrange({ arrangement, index, focusOnOpen, tram, onFirst, onNightLine }: Props) {
  const { prints, busy, incomplete, locked, changed, saved, swap, reset, apply } = arrangement;
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const reel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (focusOnOpen) panel.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  useLayoutEffect(() => {
    const strip = reel.current!;
    const slot = strip.children[index] as HTMLElement;
    if (!slot) return;
    const { offsetLeft, offsetWidth } = slot;
    if (offsetLeft < strip.scrollLeft) strip.scrollLeft = offsetLeft;
    else if (offsetLeft + offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = offsetLeft + offsetWidth - strip.clientWidth;
    }
  }, [index]);

  function save() {
    try {
      downloadPictures(arrangement.pictures, "Finder Heights.macdisk");
      setError("");
    } catch (reason) {
      setError(reason instanceof DiskError ? reason.message : "Could not save this disk.");
    }
  }

  const hint = busy ? "Updating windows…"
    : incomplete ? "Some prints could not load. Rearranging and saving are unavailable."
    : error || (saved === false ? "Light Table keeps this order until you reload."
      : saved ? "Order applied to Light Table."
      : prints.length === 1 ? "The first print rides on the tram."
      : "Choose another print to swap with " + (index + 1) + ".");

  return (
    <div className={s.arrange} ref={panel} tabIndex={-1} role="group" aria-label="Arrange prints"
      aria-busy={busy} onClickCapture={(event) => {
        if (!event.detail) event.currentTarget.focus({ preventScroll: true });
      }}>
      <div className={s.reel} ref={reel}>
        {prints.map((item, i) => {
          const current = i === index;
          return (
            <button type="button" key={i} aria-current={current || undefined} disabled={current || locked}
              title={item.name + (i === 0 ? " · Print Lab and tram" : "")}
              aria-label={(current ? "Current print " : "Swap with print ") + (i + 1) + ", " + item.name}
              onClick={() => { setError(""); swap(index, i); }}>
              <span>{i === 0 && tram}{String(i + 1).padStart(2, "0")}</span>
              <img src={item.dataUrl} alt="" draggable={false} width="40" height="40" />
            </button>
          );
        })}
      </div>
      <div className={s.commands}>
        <MacButton disabled={locked || index === 0} onClick={() => {
          setError("");
          swap(index, 0);
          onFirst();
        }}>Make first</MacButton>
        <MacButton disabled={locked || !changed} onClick={() => { setError(""); reset(); }}>Reset</MacButton>
        <MacButton disabled={locked} onClick={save}>Save a copy</MacButton>
        <MacButton disabled={locked} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          onNightLine();
        }}>Night Line…</MacButton>
        {apply && <MacButton disabled={locked || !changed} onClick={() => { setError(""); apply(); }}>
          Apply to Light Table
        </MacButton>}
      </div>
      <p className={s.hint} role="status">{hint}</p>
    </div>
  );
}
