import { useEffect, useRef, useState } from "react";

import {
  DiskError,
  downloadDisk,
  downloadPictures,
  readDisk,
} from "../../features/scrapbook/disk";
import { MAX_SCRAPBOOK_CLIPS } from "../../features/scrapbook/scrapbookImage";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook, type ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useFileSystem } from "../../store/useFileSystem";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { MacButton } from "../UIKit/MacButton";
import { DiskIcon } from "./DiskIcon";
import { AlbumIcon } from "./AlbumIcon";
import s from "./PictureDisk.module.scss";

interface Props {
  selected: ScrapbookClip[];
  active: boolean;
  onClose: () => void;
  onNight?: () => void;
}

export function PictureDisk({ selected, active, onClose, onNight }: Props) {
  const drive = useRef<HTMLDivElement>(null);
  const nightButton = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLImageElement>(null);
  const { pictures, insert, eject, exhibit } = usePictureDisk();
  const { openWindowAnimated } = useWindowOpenAnimation();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clips = useScrapbook((state) => state.clips);
  const picture = pictures[index] ?? pictures[0];
  const inBook =
    picture &&
    clips.some((clip) => clip.name === picture.name && clip.dataUrl === picture.dataUrl);
  const full = clips.length >= MAX_SCRAPBOOK_CLIPS;
  const loaded = pictures.length > 0;

  useEffect(() => {
    if (!active) return;
    const focus = loaded && nightButton.current ? "[data-night-focus]" : "[data-drive-focus]";
    drive.current?.querySelector<HTMLButtonElement>(focus)?.focus();
    nightButton.current = false;
  }, [active, loaded]);

  const open = async (file: File) => {
    setError("");
    setBusy(true);
    try {
      const disk = await readDisk(file);
      if (!input.current) return;
      setIndex(0);
      insert(disk);
    } catch (reason) {
      setError(
        reason instanceof DiskError
          ? reason.message
          : "Cannot read this disk. Choose another .macdisk file.",
      );
    } finally {
      setBusy(false);
    }
  };
  const showInCity = () => {
    const { items, setActive } = useFileSystem.getState();
    const city = items.finderHeights;
    if (!city) {
      setError("Cannot find Finder Heights in Applications.");
      return;
    }
    setError("");
    exhibit();
    openWindowAnimated({
      id: city.id,
      title: city.name,
      parentId: city.id,
      openerWindowId: "scrapbook",
      sourceRect: () => preview.current?.getBoundingClientRect() ?? null,
      ...getItemWindowOpenConfig(city),
    });
    setActive(city.id);
  };
  const save = () => {
    setError("");
    try {
      if (loaded) downloadPictures(pictures);
      else downloadDisk(selected);
    } catch (reason) {
      setError(
        reason instanceof DiskError
          ? reason.message
          : "Cannot save the disk. Check your download settings.",
      );
    }
  };
  const move = (offset: number) => {
    if (busy || pictures.length < 2) return;
    setError("");
    setIndex((index + offset + pictures.length) % pictures.length);
  };
  const copy = async () => {
    if (busy || inBook || full) return;
    setError("");
    setBusy(true);
    try {
      const append = () =>
        useScrapbook.getState().addClip(picture, { requireSave: true, skipDuplicate: true });
      if (navigator.locks) await navigator.locks.request("portfolio-2025-scrapbook", append);
      else append();
    } catch {
      setError("Cannot copy this picture. Check browser storage or free space in Scrapbook.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      ref={drive}
      className={s.drive}
      onKeyDown={(event) => {
        if (!loaded || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <header>
        <strong>
          {loaded && (
            <span className={s.slot}>
              <DiskIcon size={28} />
            </span>
          )}
          <span className={loaded ? s.loadedTitle : undefined}>Picture Disk</span>
        </strong>
        {loaded ? (
          <>
            <MacButton data-drive-focus onClick={showInCity}>
              Show in City
            </MacButton>
            <MacButton onClick={save}>Save Disk</MacButton>
            <MacButton
              onClick={() => {
                eject();
                setError("");
              }}
            >
              Eject
            </MacButton>
          </>
        ) : (
          <MacButton onClick={onClose}>Back</MacButton>
        )}
      </header>
      {loaded ? (
        <section className={s.preview} aria-live="polite">
          <img
            ref={preview}
            src={picture.dataUrl}
            width={512}
            height={512}
            alt={picture.name}
            draggable={false}
          />
          <div className={s.caption}>
            <span>
              {index + 1} / {pictures.length}
            </span>
            <span title={picture.name}>{picture.name}</span>
            {onNight && <MacButton
              data-night-focus
              disabled={busy}
              onClick={() => { nightButton.current = true; onNight(); }}
            >Night Line…</MacButton>}
          </div>
          {full && !inBook && <p>Scrapbook is full. Free a space before copying.</p>}
        </section>
      ) : (
        <section className={s.intro}>
          <DiskIcon size={96} />
          <strong>
            {selected.length
              ? selected.length +
                (selected.length === 1 ? " picture" : " pictures") +
                " in tray"
              : "Empty tray"}
          </strong>
          {selected.length > 0 && (
            <div className={s.strip} role="list" aria-label="Pictures in disk order">
              {selected.map((clip) => (
                <span key={clip.id} role="listitem">
                  <img
                    src={clip.dataUrl}
                    alt={clip.name}
                    width={64}
                    height={64}
                    draggable={false}
                  />
                </span>
              ))}
            </div>
          )}
          <p>
            {selected.length
              ? "Save the tray as a .macdisk file."
              : "Add pictures to the tray to save a disk."}
            <br />
            Open a disk to preview it before copying.
          </p>
          <input
            ref={input}
            hidden
            type="file"
            accept=".macdisk"
            aria-label="Choose a picture disk"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void open(file);
            }}
          />
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      {loaded ? (
        <footer>
          <MacButton
            iconOnly
            disabled={pictures.length < 2 || busy}
            onClick={() => move(-1)}
            aria-label="Previous picture"
          >
            <AlbumIcon name="left" />
          </MacButton>
          <MacButton aria-disabled={inBook || full || busy} onClick={copy}>
            {busy ? "Copying…" : inBook ? "In Scrapbook" : "Copy to Scrapbook"}
          </MacButton>
          <MacButton
            iconOnly
            disabled={pictures.length < 2 || busy}
            onClick={() => move(1)}
            aria-label="Next picture"
          >
            <AlbumIcon name="right" />
          </MacButton>
        </footer>
      ) : (
        <footer>
          <MacButton
            data-drive-focus
            aria-disabled={busy}
            onClick={() => !busy && input.current?.click()}
          >
            {busy ? "Reading…" : "Open Disk…"}
          </MacButton>
          <MacButton disabled={!selected.length || busy} onClick={save}>
            Save Disk
          </MacButton>
        </footer>
      )}
    </div>
  );
}
