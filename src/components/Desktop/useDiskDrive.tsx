import { useCallback, useContext, useEffect, useRef, useState, type DragEvent } from "react";

import { CursorContext } from "../../contexts/cursor";
import type { DiskPicture } from "../../features/scrapbook/disk";
import { DiskError } from "../../features/scrapbook/diskError";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useFileSystem } from "../../store/useFileSystem";
import { useSystemDialogs } from "../../store/useSystemDialogs";
import { useWindowManager } from "../../store/useWindowManager";
import { MacAlertDialog } from "../UIKit/MacAlertDialog";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";

const isDisk = (file: File) => /\.macdisk$/i.test(file.name);
const isImage = (file: File) =>
  file.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.name);

function blocked() {
  const { dialog, isShutDown } = useSystemDialogs.getState();
  return (
    dialog ||
    isShutDown ||
    Array.from(
      document.querySelectorAll('[aria-modal="true"], dialog[open], [data-boot-loader]'),
    ).some((element) => !element.querySelector("[data-photo-progress]"))
  );
}

function desktopTarget(event: DragEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return false;
  return !event.target.closest(
    'input,textarea,select,[contenteditable="true"],[data-window-id]:not([data-window-id="scrapbook"])',
  );
}

export function useDiskDrive() {
  const input = useRef<HTMLInputElement>(null);
  const photos = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState("");
  const cursor = useContext(CursorContext);
  const { openWindowAnimated } = useWindowOpenAnimation();
  const [dialog, setDialog] = useState<DiskPicture[] | string | null>(null);
  const dismiss = useCallback(() => setDialog(null), []);
  const pickDisk = useCallback((source?: "photos") => {
    if (!request.current && !blocked())
      (source === "photos" ? photos : input).current?.click();
  }, []);
  const cancel = useCallback(() => {
    if (!request.current) return;
    request.current.abort();
    setProgress("Stopping…");
  }, []);
  useEffect(() => () => request.current?.abort(), []);

  function present(pictures: DiskPicture[]) {
    const { items, setActive } = useFileSystem.getState();
    const book = items.scrapbook;
    if (!book) {
      setDialog("Cannot find Scrapbook.");
      return;
    }
    dismiss();
    usePictureDisk.getState().insert(pictures, true);
    const opener = useWindowManager.getState().focusedWindowId;
    openWindowAnimated({
      id: book.id,
      title: book.name,
      parentId: book.id,
      openerWindowId: opener === book.id ? undefined : opener,
      ...getItemWindowOpenConfig(book),
    });
    setActive(book.id);
  }

  async function load(files: File[], asPhotos = false) {
    if (request.current || blocked()) return;
    if (!asPhotos && (files.length !== 1 || !isDisk(files[0]))) {
      setDialog("Choose one .macdisk file at a time.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    if (asPhotos) setProgress("Preparing photos…");
    const release = cursor?.startCursorOverride("watch");
    const stopped = () => controller.signal.aborted || blocked();
    const finish = () => {
      if (request.current !== controller) return;
      window.removeEventListener("popstate", cancelRead, true);
      request.current = null;
      setProgress("");
      release?.();
    };
    function cancelRead() {
      controller.abort();
      // File.text() may remain pending. Allow another insertion immediately.
      if (!asPhotos) finish();
    }
    window.addEventListener("popstate", cancelRead, { capture: true, signal: controller.signal });
    try {
      let pictures: DiskPicture[];
      if (asPhotos) {
        const { importPhotos } = await import("../../features/scrapbook/photoImport");
        pictures = await importPhotos(files, controller.signal, (n) => {
          setProgress("Photo " + n + " of " + files.length + "…");
        });
      } else {
        const { readDisk } = await import("../../features/scrapbook/disk");
        pictures = await readDisk(files[0], controller.signal);
      }
      if (stopped()) return;
      if (usePictureDisk.getState().pictures.length) setDialog(pictures);
      else present(pictures);
    } catch (error) {
      if (stopped()) return;
      if (!asPhotos)
        setDialog("Cannot read this disk. Choose a valid .macdisk file up to 6 MB.");
      else
        setDialog(
          error instanceof DiskError
            ? error.message
            : "Cannot import these photos. Choose still JPEG, PNG or WebP files.",
        );
    } finally {
      finish();
    }
  }

  function onDragOver(event: DragEvent) {
    if (!desktopTarget(event) || !event.dataTransfer.types.includes("Files")) return;
    // The browser hides filenames until drop.
    event.preventDefault();
    event.dataTransfer.dropEffect = request.current || blocked() ? "none" : "copy";
  }

  function onDrop(event: DragEvent) {
    if (!desktopTarget(event)) return;
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    // A file drag accepted above must not fall through to browser navigation.
    event.preventDefault();
    const asPhotos = !files.some(isDisk);
    if (asPhotos && (event.target !== event.currentTarget || !files.some(isImage))) return;
    void load(files, asPhotos);
  }

  const controls = (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept=".macdisk"
        aria-label="Insert a picture disk"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) void load(files);
        }}
      />
      <input
        ref={photos}
        type="file"
        multiple
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label="Import photos"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length) void load(files, true);
        }}
      />
      {progress && (
        <MacAlertDialog
          title="Import Photos"
          hideCancel
          confirmLabel="Cancel"
          onCancel={cancel}
          onConfirm={cancel}
        >
          <p role="status" data-photo-progress>
            {progress}
          </p>
        </MacAlertDialog>
      )}
      {dialog && (
        <MacAlertDialog
          title="Picture Disk"
          hideCancel={typeof dialog === "string"}
          confirmLabel={typeof dialog === "string" ? "OK" : "Replace"}
          onCancel={dismiss}
          onConfirm={() => (typeof dialog === "string" ? dismiss() : present(dialog))}
        >
          {typeof dialog === "string" ? (
            dialog
          ) : (
            <p>
              Replace the current disk? Any exhibition from it will end. Your Scrapbook stays
              unchanged.
            </p>
          )}
        </MacAlertDialog>
      )}
    </>
  );
  return { pickDisk, controls, onDragOver, onDrop };
}
