import { memo, useCallback, useEffect, useRef, useState } from "react";

import { MacButton, MacPromptDialog, PopupSelect } from "../UIKit";
import { drawDitheredImage } from "./ditherCanvas";
import { downloadText, getSvgFromCanvas } from "./ditherExport";
import { getAssetPath } from "../../utils/assets";
import { copyToScrapbook, useScrapbook } from "../../features/scrapbook/useScrapbook";
import { MAX_SCRAPBOOK_CLIPS } from "../../features/scrapbook/scrapbookImage";
import {
  formatPhotoDitherCatalogSnippet,
  photoDitherKeys,
  resolvePhotoDitherSettings,
  savePhotoDitherOverride,
} from "../../features/dither/photoDitherSettings";
import { useFinderMediaDrop } from "../../hooks/useFinderMediaDrop";
import { saveIconToDesktop } from "../IconPainter/iconPainterDesktop";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import { DitherSettingsControls } from "./DitherSettingsControls";
import {
  DEFAULT_PHOTO_DITHER_SETTINGS,
  EXPORT_FORMATS,
  type ExportFormat,
  type PhotoDitherSettings,
} from "./ditherTypes";
import s from "./DitherStudio.module.scss";

export const DitherStudio = memo(function DitherStudio({
  windowId,
}: {
  windowId?: string;
}) {
  const upsertSavedIconItem = useFileSystem(
    (state) => state.upsertSavedIconItem,
  );
  const isFocused = useWindowManager(
    (state) => state.focusedWindowId === windowId,
  );
  const setAppMenu = useMenuStore((state) => state.setAppMenu);
  const clearAppMenu = useMenuStore((state) => state.clearAppMenu);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("No image");
  const [settingsKey, setSettingsKey] = useState("");
  const [settings, setSettings] = useState<PhotoDitherSettings>(
    DEFAULT_PHOTO_DITHER_SETTINGS,
  );
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [isSaveIconDialogOpen, setIsSaveIconDialogOpen] = useState(false);
  const [status, setStatus] = useState<string | { error: string }>("");
  const [importError, setImportError] = useState("");
  const scrapbook = useFileSystem((state) => state.items.scrapbook);
  const setActive = useFileSystem((state) => state.setActive);
  const openWindow = useWindowManager((state) => state.openWindow);
  const [copying, setCopying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingImage = useRef<HTMLImageElement | null>(null);

  const { mode, threshold, contrast, invert, outputSize } = settings;

  useEffect(() => {
    drawDitheredImage(
      canvasRef.current,
      image,
      mode,
      threshold,
      contrast,
      invert,
      Number(outputSize),
    );
  }, [contrast, image, invert, mode, outputSize, threshold]);

  const loadImage = useCallback((source: string | File, name: string) => {
    const url = typeof source === "string" ? source : undefined;
    const src = typeof source === "string" ? getAssetPath(source) : URL.createObjectURL(source);
    const nextImage = new Image();
    pendingImage.current = nextImage;
    setImportError("");
    setStatus("Opening image…");
    const finish = (loaded: boolean) => {
      if (typeof source !== "string") URL.revokeObjectURL(src);
      if (pendingImage.current !== nextImage) return;
      pendingImage.current = null;
      if (!loaded) {
        setStatus("");
        setImportError("Could not open this image. Choose another file.");
        return;
      }
      setImage(nextImage);
      setFileName(name);
      setSettingsKey(url || name);
      setSettings(resolvePhotoDitherSettings(photoDitherKeys(url, name)));
      setStatus("");
    };
    nextImage.onload = () => finish(true);
    nextImage.onerror = () => finish(false);
    nextImage.src = src;
  }, []);

  const loadFile = useCallback((file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImportError("Choose an image file.");
      return;
    }
    loadImage(file, file.name);
  }, [loadImage]);

  useFinderMediaDrop(windowId, ["image"], loadImage);

  const exportPng = useCallback(() => {
    const link = document.createElement("a");

    link.href = canvasRef.current?.toDataURL("image/png") ?? "";
    link.download = "dither-studio.png";
    link.click();
  }, []);

  const exportSvg = useCallback(() => {
    const svg = getSvgFromCanvas(canvasRef.current);
    if (!svg) return;

    downloadText(svg, "dither-studio.svg", "image/svg+xml");
  }, []);

  const exportCurrent = useCallback(() => {
    if (exportFormat === "png") {
      exportPng();
      return;
    }

    exportSvg();
  }, [exportFormat, exportPng, exportSvg]);

  const copyCurrent = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      if (exportFormat === "svg") {
        await navigator.clipboard.writeText(getSvgFromCanvas(canvas));
      } else {
        const png = new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png");
        });
        await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      }
      setStatus(`Copied ${exportFormat.toUpperCase()}.`);
    } catch {
      setStatus({ error: "Could not copy the image. Use Export to save it." });
    }
  }, [exportFormat]);

  const copyToScrapbookCurrent = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image || copying) return;
    if (!scrapbook) {
      setStatus({ error: "Scrapbook is unavailable." });
      return;
    }
    if (useScrapbook.getState().clips.length >= MAX_SCRAPBOOK_CLIPS) {
      setStatus({ error: "Scrapbook is full. Remove a clip or export the image." });
      return;
    }
    const baseName =
      fileName && fileName !== "No image"
        ? fileName.replace(/\.[^/.]+$/, "")
        : "dither-studio";
    setCopying(true);
    try {
      await copyToScrapbook(canvas, `${baseName}.png`, { requireSave: true });
    } catch {
      setStatus({ error: "Could not copy the image. Try again." });
      return;
    } finally {
      setCopying(false);
    }
    setStatus("");
    if (windowId && useWindowManager.getState().focusedWindowId !== windowId) return;
    const { preferredSize, windowOptions } = getItemWindowOpenConfig(scrapbook);
    openWindow(
      scrapbook.id,
      scrapbook.name,
      scrapbook.id,
      undefined,
      preferredSize,
      windowId,
      windowOptions,
    );
    setActive(scrapbook.id);
  }, [copying, fileName, image, openWindow, scrapbook, setActive, windowId]);

  const saveIcon = useCallback(
    (name: string) => {
      if (!image) return;

      if (!name?.trim()) return;

      const iconCanvas = document.createElement("canvas");
      drawDitheredImage(
        iconCanvas,
        image,
        mode,
        threshold,
        contrast,
        invert,
        32,
      );

      const context = iconCanvas.getContext("2d");
      if (!context) return;

      const { data } = context.getImageData(0, 0, 32, 32);
      const pixels = Array.from({ length: 32 * 32 }, (_, index) => {
        const dataIndex = index * 4;

        return data[dataIndex] < 128;
      });
      setIsSaveIconDialogOpen(false);
      try {
        upsertSavedIconItem(saveIconToDesktop({ name, pixels }));
        setStatus("Saved icon to the desktop.");
      } catch {
        setStatus({ error: "Could not save the icon. Check browser storage." });
      }
    },
    [contrast, image, invert, mode, threshold, upsertSavedIconItem],
  );

  const clearImage = useCallback(() => {
    pendingImage.current = null;
    setImportError("");
    setImage(null);
    setFileName("No image");
    setSettingsKey("");
    setSettings(DEFAULT_PHOTO_DITHER_SETTINGS);
    setStatus("");
  }, []);

  const persistSettings = useCallback(() => {
    const key = settingsKey || fileName;
    if (!key || key === "No image") return;

    savePhotoDitherOverride(key, settings);
    setStatus("Saved settings.");
  }, [fileName, settings, settingsKey]);

  const copySettings = useCallback(async () => {
    const key = settingsKey || fileName;
    if (!key || key === "No image") return;
    try {
      await navigator.clipboard.writeText(formatPhotoDitherCatalogSnippet(key, settings));
      setStatus("Copied settings.");
    } catch {
      setStatus({ error: "Allow clipboard access to copy settings." });
    }
  }, [fileName, settings, settingsKey]);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      loadFile(event.dataTransfer.files[0]);
    },
    [loadFile],
  );

  useEffect(() => {
    if (!isFocused) return;

    setAppMenu(
      [
        {
          title: "Adjust",
          submenu: [
            {
              title: "Invert",
              action: () =>
                setSettings((current) => ({
                  ...current,
                  invert: !current.invert,
                })),
              checked: invert,
            },
          ],
        },
      ],
      [
        {
          title: "Save as Icon...",
          action: () => setIsSaveIconDialogOpen(true),
          disabled: !image,
        },
        { title: "Export PNG", action: exportPng, disabled: !image },
        { title: "Export SVG", action: exportSvg, disabled: !image },
        { title: "Copy", action: copyCurrent, disabled: !image },
        {
          title: "Copy Settings",
          action: copySettings,
          disabled: !image,
        },
        {
          title: "Save Settings",
          action: persistSettings,
          disabled: !image,
        },
        {
          title: "Copy to Scrapbook",
          action: copyToScrapbookCurrent,
          disabled: !image || copying,
        },
      ],
      [{ title: "Clear Image", action: clearImage, disabled: !image }],
    );

    return () => clearAppMenu();
  }, [
    isFocused,
    invert,
    image,
    setIsSaveIconDialogOpen,
    exportPng,
    exportSvg,
    copyCurrent,
    copySettings,
    persistSettings,
    copyToScrapbookCurrent,
    copying,
    clearImage,
    setAppMenu,
    clearAppMenu,
  ]);

  return (
    <div
      className={s.ditherStudio}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLButtonElement) {
          event.stopPropagation();
        }
      }}
    >
      <section className={s.importPanel}>
        <div className={s.previewPanel}>
          <div
            className={s.dropTarget}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          />
          <canvas
            ref={canvasRef}
            aria-label={image ? `Dithered preview of ${fileName}` : "Empty preview"}
            className={s.preview}
            width={Number(outputSize)}
            height={Number(outputSize)}
          />
        </div>

        <div className={s.importControls}>
          <input
            ref={inputRef}
            className={s.fileInput}
            type="file"
            accept="image/*"
            onChange={(event) => {
              loadFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <MacButton onClick={() => inputRef.current?.click()}>open</MacButton>
          <MacButton onClick={clearImage} disabled={!image}>
            clear
          </MacButton>
        </div>
        {importError ? (
          <div role="alert" className={s.meta}>{importError}</div>
        ) : (
          <p className={s.meta}>{image ? fileName : "Open an image or drop it here."}</p>
        )}
      </section>

      <section className={s.controlPanel}>
        <DitherSettingsControls settings={settings} onChange={setSettings} />

        <div className={s.exportSection}>
          <div className={s.separator} />
          <div className={s.exportTitle}>Export</div>
          <div className={s.exportRow}>
            <PopupSelect
              label="Format:"
              value={exportFormat}
              options={EXPORT_FORMATS}
              onChange={setExportFormat}
            />
            <MacButton
              className={s.exportButton}
              variant="default"
              onClick={exportCurrent}
              disabled={!image}
            >
              export
            </MacButton>
            <MacButton onClick={copyCurrent} disabled={!image}>
              copy
            </MacButton>
            <MacButton
              onClick={() => setIsSaveIconDialogOpen(true)}
              disabled={!image}
            >
              save as icon
            </MacButton>
          </div>
          <div className={s.exportRow}>
            <MacButton onClick={persistSettings} disabled={!image}>
              save settings
            </MacButton>
            <MacButton onClick={copySettings} disabled={!image}>
              copy settings
            </MacButton>
            <MacButton
              onClick={copyToScrapbookCurrent}
              disabled={!image} aria-disabled={copying || undefined}
            >
              {copying ? "Copying…" : "Copy to Scrapbook"}
            </MacButton>
          </div>
          {status && (
            <div className={s.meta} role={typeof status === "string" ? "status" : "alert"}>
              {typeof status === "string" ? status : status.error}
            </div>
          )}
        </div>
      </section>

      {isSaveIconDialogOpen && (
        <MacPromptDialog
          title="New"
          label="Label"
          initialValue="Dither Icon"
          onCancel={() => setIsSaveIconDialogOpen(false)}
          onConfirm={saveIcon}
        />
      )}
    </div>
  );
});
