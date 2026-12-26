import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { downloadContactSheet } from "./contactSheet";
import { STORAGE } from "./tray";
import { MacButton } from "../UIKit/MacButton";
import s from "./LightTable.module.scss";

interface Props {
  clips: ScrapbookClip[];
  order: string[];
  playing: boolean;
  active: boolean;
  onOrder: (ids: string[] | null) => void;
  onClose: () => void;
  onPlay: () => void;
}

export function LightTable({ clips, order, playing, active, onOrder, onClose, onPlay }: Props) {
  const table = useRef<HTMLDivElement>(null);
  const playTrigger = useRef<HTMLButtonElement | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const selected = order.flatMap((id) => clips.filter((c) => c.id === id));
  const remaining = clips.filter((clip) => !order.includes(clip.id));
  const change = (ids: string[] | null, focus: string | null = null) => {
    pendingFocus.current = focus;
    onOrder(ids);
    try {
      if (ids === null) localStorage.removeItem(STORAGE);
      else localStorage.setItem(STORAGE, JSON.stringify(ids));
      setUnsaved(false);
    } catch {
      setUnsaved(true);
    }
  };
  const move = (from: number, to: number) => {
    const ids = [...order];
    const [item] = ids.splice(from, 1);
    ids.splice(to, 0, item);
    const earlier = to === ids.length - 1 || (to < from && to > 0);
    change(ids, earlier ? `earlier:${item}` : `later:${item}`);
  };
  const exportSheet = async () => {
    if (saving || !selected.length) return;
    setSaving(true);
    setError(false);
    try {
      await downloadContactSheet(selected);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    const buttons = table.current?.querySelectorAll<HTMLButtonElement>("[data-focus]");
    const target = Array.from(buttons ?? []).find(
      (button) => button.dataset.focus === pendingFocus.current,
    );
    pendingFocus.current = null;
    target?.focus();
    target?.scrollIntoView?.({ block: "nearest" });
  }, [order]);
  useEffect(() => {
    if (!active || playing || !table.current) return;
    const trigger = playTrigger.current;
    playTrigger.current = null;
    if (!trigger && table.current.contains(document.activeElement)) return;
    const target = trigger && !trigger.disabled ? trigger : table.current.querySelector("button");
    target?.focus({ preventScroll: true });
  }, [active, playing]);
  return (
    <div
      ref={table}
      role="region"
      className={s.table}
      aria-label="Light Table"
      inert={!active || playing}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== "Escape" || playing) return;
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <strong>Light Table</strong>
        <MacButton onClick={onClose}>Back</MacButton>
      </header>
      <section>
        <h2>
          Slide tray · {selected.length} of {clips.length}
        </h2>
        {selected.length === 0 && remaining.length > 0 && (
          <p>Add a picture from the shelf to start a show.</p>
        )}
        <ol>
          {selected.map((clip, i) => (
            <li key={clip.id}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <img src={clip.dataUrl} width={58} height={58} alt="" />
              <span title={clip.name}>{clip.name}</span>
              <MacButton
                data-focus={`earlier:${clip.id}`}
                onClick={() => move(i, i - 1)}
                aria-label={"Move earlier: " + clip.name}
                disabled={!i}
              >
                ↑
              </MacButton>
              <MacButton
                data-focus={`later:${clip.id}`}
                onClick={() => move(i, i + 1)}
                aria-label={"Move later: " + clip.name}
                disabled={i === selected.length - 1}
              >
                ↓
              </MacButton>
              <MacButton
                data-focus={`remove:${clip.id}`}
                onClick={() =>
                  change(order.filter((id) => id !== clip.id), `add:${clip.id}`)
                }
                aria-label={"Remove from tray: " + clip.name}
              >
                −
              </MacButton>
            </li>
          ))}
        </ol>
        {remaining.length > 0 && (
          <>
            <h2>On the shelf</h2>
            <ul>
              {remaining.map((clip) => (
                <li key={clip.id}>
                  <span />
                  <img src={clip.dataUrl} width={58} height={58} alt="" />
                  <span title={clip.name}>{clip.name}</span>
                  <MacButton
                    data-focus={`add:${clip.id}`}
                    onClick={() => change([...order, clip.id], `remove:${clip.id}`)}
                    aria-label={"Add to tray: " + clip.name}
                  >
                    +
                  </MacButton>
                </li>
              ))}
            </ul>
          </>
        )}
        {!clips.length && (
          <p>Copy a picture from Dither Studio to the Scrapbook first.</p>
        )}
      </section>
      {unsaved && (
        <p role="alert">
          This order is available until you close the Scrapbook.
        </p>
      )}
      {error && (
        <p role="alert">Could not print the sheet. Try another picture.</p>
      )}
      <footer>
        <MacButton disabled={!clips.length} onClick={() => change(null)}>
          Use all
        </MacButton>
        <MacButton disabled={!selected.length} aria-disabled={saving || undefined} onClick={exportSheet}>
          {saving ? "Saving…" : "Contact Sheet PNG"}
        </MacButton>
        <MacButton
          variant="default"
          disabled={!selected.length}
          onClick={(event) => {
            playTrigger.current = event.currentTarget;
            onPlay();
          }}
        >
          Play tray
        </MacButton>
      </footer>
    </div>
  );
}
