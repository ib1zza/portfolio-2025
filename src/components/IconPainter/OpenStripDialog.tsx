import { useLayoutEffect, useRef, useState } from "react";
import { MacAlertDialog } from "../UIKit";
import { readFlipbookStrip } from "./flipbookImport";
import { MAX_FRAMES } from "./flipbookModel";

interface OpenStripProps {
  onOpen: (frames: boolean[][]) => void;
  onCancel: () => void;
}

export function OpenStripDialog({ onOpen, onCancel }: OpenStripProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const active = useRef(false);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function open(file: File) {
    setBusy(true);
    setError(false);
    try {
      const frames = await readFlipbookStrip(file);
      if (active.current) onOpen(frames);
    } catch {
      if (!active.current) return;
      setError(true);
      setBusy(false);
    }
  }

  return (
    <MacAlertDialog
      title="Open PNG Strip"
      confirmLabel={busy ? "Reading…" : "Choose PNG…"}
      confirmDisabled={busy}
      onConfirm={() => input.current?.click()}
      onCancel={onCancel}
    >
      <input
        ref={input}
        type="file"
        hidden
        aria-label="PNG strip file"
        accept="image/png,.png"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void open(file);
        }}
      />
      <p>Use an opaque black-and-white PNG up to 1 MB. Place 1–{MAX_FRAMES} frames of 32 × 32 px in one row. Eight frames make a 256 × 32 px strip.</p>
      <p>Undo restores your previous flipbook.</p>
      {error && <p role="alert">Cannot read this strip. Check the format and try again. Your frames are unchanged.</p>}
    </MacAlertDialog>
  );
}
