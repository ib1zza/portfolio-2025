import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useScrapbook, type ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { saveTray } from "../../features/scrapbook/selection";
import { downloadContactSheet } from "./contactSheet";
import { PictureDisk } from "./PictureDisk";
import { DiskIcon } from "./DiskIcon";
import { AlbumIcon } from "./AlbumIcon";
import { MacButton } from "../UIKit/MacButton";
import s from "./LightTable.module.scss";

interface Props {
  diskOpen: boolean;
  onDisk: (open: boolean) => void;
  clips: ScrapbookClip[];
  selected: ScrapbookClip[];
  playing: boolean;
  active: boolean;
  onClose: () => void;
  onPlay: () => void;
  hidden?: boolean;
  onNight?: (source: "disk" | "tray") => void;
}

export function LightTable({
  clips,
  selected,
  playing,
  active,
  onClose,
  onPlay,
  onNight,
  hidden,
  diskOpen,
  onDisk,
}: Props) {
  const table = useRef<HTMLDivElement>(null);
  const returnTrigger = useRef<HTMLButtonElement | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const [incomingId, setIncomingId] = useState<string>();
  const incoming = clips.find((clip) => clip.id === incomingId);
  const [unsaved, setUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const order = selected.map((clip) => clip.id);
  const remaining = clips.filter((clip) => !order.includes(clip.id));
  const change = (ids: string[] | null, focus: string | null = null) => {
    pendingFocus.current = focus;
    setUnsaved(!saveTray(ids));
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
  useEffect(() => {
    if (active) return;
    return useScrapbook.subscribe(({ clips, index }, previous) => {
      const added = clips[index];
      if (
        added &&
        index === clips.length - 1 &&
        !previous.clips.some((clip) => clip.id === added.id)
      ) {
        setIncomingId(added.id);
      }
    });
  }, [active]);
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    const buttons = table.current?.querySelectorAll<HTMLButtonElement>("[data-focus]");
    const target = Array.from(buttons ?? []).find(
      (button) => button.dataset.focus === pendingFocus.current,
    );
    pendingFocus.current = null;
    target?.focus();
    target?.scrollIntoView?.({ block: "nearest" });
  }, [selected]);
  useEffect(() => {
    if (!active || playing || !table.current) return;
    if (incoming) {
      table.current
        .querySelector<HTMLButtonElement>("[data-return]")
        ?.focus({ preventScroll: true });
      return;
    }
    if (diskOpen) return;
    const trigger = returnTrigger.current;
    returnTrigger.current = null;
    if (!trigger && table.current.contains(document.activeElement)) return;
    const target =
      trigger && !trigger.disabled
        ? trigger
        : table.current.querySelector<HTMLButtonElement>("[data-open-disk]");
    target?.focus({ preventScroll: true });
  }, [active, playing, diskOpen, incoming]);
  return (
    <div
      ref={table}
      role="region"
      className={s.table}
      style={hidden ? { display: "none" } : undefined}
      aria-label={incoming ? "Added to Scrapbook" : diskOpen ? "Picture Disk" : "Light Table"}
      inert={!active || playing}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key !== "Escape" || playing) return;
        event.preventDefault();
        if (incoming) setIncomingId(undefined);
        else if (diskOpen) onDisk(false);
        else onClose();
      }}
    >
      {incoming && (
        <>
          <header>
            <strong role="status">Added to Scrapbook</strong>
            <MacButton data-return onClick={() => setIncomingId(undefined)}>
              {diskOpen ? "Back to Disk" : "Back to Table"}
            </MacButton>
          </header>
          <section className={s.incoming}>
            <img src={incoming.dataUrl} alt={incoming.name} width={512} height={512} />
            <span>{incoming.name}</span>
          </section>
        </>
      )}
      {diskOpen && (
        <div className={s.tray} hidden={!!incoming}>
          <PictureDisk
            selected={selected}
            active={active && !incoming}
            onNight={onNight ? () => onNight("disk") : undefined}
            onClose={() => onDisk(false)}
          />
        </div>
      )}
      <div className={s.tray} hidden={diskOpen || !!incoming}>
        <header>
          <strong>Light Table</strong>
          {onNight && <MacButton onClick={event => {
            returnTrigger.current = event.currentTarget;
            onNight("tray");
          }}>Night Line…</MacButton>}
          <MacButton
            data-open-disk
            onClick={(event) => {
              returnTrigger.current = event.currentTarget;
              onDisk(true);
            }}
          >
            <DiskIcon size={22} /> Disk…
          </MacButton>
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
                  iconOnly
                  data-focus={`earlier:${clip.id}`}
                  onClick={() => move(i, i - 1)}
                  aria-label={"Move earlier: " + clip.name}
                  disabled={!i}
                >
                  <AlbumIcon name="up" />
                </MacButton>
                <MacButton
                  iconOnly
                  data-focus={`later:${clip.id}`}
                  onClick={() => move(i, i + 1)}
                  aria-label={"Move later: " + clip.name}
                  disabled={i === selected.length - 1}
                >
                  <AlbumIcon name="down" />
                </MacButton>
                <MacButton
                  iconOnly
                  data-focus={`remove:${clip.id}`}
                  onClick={() =>
                    change(
                      order.filter((id) => id !== clip.id),
                      `add:${clip.id}`,
                    )
                  }
                  aria-label={"Remove from tray: " + clip.name}
                >
                  <AlbumIcon name="remove" />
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
                      iconOnly
                      data-focus={`add:${clip.id}`}
                      onClick={() => change([...order, clip.id], `remove:${clip.id}`)}
                      aria-label={"Add to tray: " + clip.name}
                    >
                      <AlbumIcon name="add" />
                    </MacButton>
                  </li>
                ))}
              </ul>
            </>
          )}
          {!clips.length && <p>Copy a picture from Dither Studio to the Scrapbook first.</p>}
        </section>
        {unsaved && <p role="alert">This order lasts until you reload the page.</p>}
        {error && <p role="alert">Could not print the sheet. Try another picture.</p>}
        <footer>
          <MacButton disabled={!clips.length} onClick={() => change(null)}>
            Use all
          </MacButton>
          <MacButton
            disabled={!selected.length}
            aria-disabled={saving || undefined}
            onClick={exportSheet}
          >
            {saving ? "Saving…" : "Contact Sheet PNG"}
          </MacButton>
          <MacButton
            variant="default"
            disabled={!selected.length}
            onClick={(event) => {
              returnTrigger.current = event.currentTarget;
              onPlay();
            }}
          >
            Play tray
          </MacButton>
        </footer>
      </div>
    </div>
  );
}
