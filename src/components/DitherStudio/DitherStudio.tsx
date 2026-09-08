import { memo, useCallback, useEffect, useRef, useState } from "react";

import { MacButton, MacPromptDialog, PopupSelect } from "../UIKit";
import { drawDitheredImage } from "./ditherCanvas";
import { downloadText, getSvgFromCanvas } from "./ditherExport";
import { getAssetPath } from "../../utils/assets";
import { copyToScrapbook } from "../../features/scrapbook/useScrapbook";
import {
  formatPhotoDitherCatalogSnippet,
  photoDitherKeys,
  resolvePhotoDitherSettings,
  savePhotoDitherOverride,
} from "../../features/dither/photoDitherSettings";
import { useFinderMediaDrop } from "../../hooks/useFinderMediaDrop";
import { saveIconToDesktop } from "../IconPainter/iconPainterDesktop";
import { useFileSystem } from "../../store/useFileSystem";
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
  const [status, setStatus] = useState("ready");
  void status;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { mode, threshold, contrast, invert, outputSize } = settings;

  const applySettingsForSource = useCallback((url?: string, name?: string) => {
    const keys = photoDitherKeys(url, name);
    setSettingsKey(url || name || "");
    setSettings(resolvePhotoDitherSettings(keys));
  }, []);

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

  const loadFile = useCallback((file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;

    const url = URL.createObjectURL(file);
    const nextImage = new Image();

    nextImage.onload = () => {
      setImage(nextImage);
      setFileName(file.name);
      applySettingsForSource(undefined, file.name);
      setStatus("image loaded");
      URL.revokeObjectURL(url);
    };
    nextImage.src = url;
  }, [applySettingsForSource]);

  const loadFromUrl = useCallback((url: string, name: string) => {
    const nextImage = new Image();

    nextImage.onload = () => {
      setImage(nextImage);
      setFileName(name);
      applySettingsForSource(url, name);
      setStatus("image loaded");
    };
    nextImage.src = getAssetPath(url);
  }, [applySettingsForSource]);

  useFinderMediaDrop(windowId, ["image"], loadFromUrl);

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
    if (!canvas || !navigator.clipboard) return;

    if (exportFormat === "svg") {
      const svg = getSvgFromCanvas(canvas);
      if (!svg) return;

      await navigator.clipboard.writeText(svg);
      setStatus("copied svg");
      return;
    }

    if (!window.ClipboardItem) return;

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/png");
    });

    if (!blob) return;

    await navigator.clipboard.write([
      new ClipboardItem({
        [blob.type]: blob,
      }),
    ]);
    setStatus("copied png");
  }, [exportFormat]);

  const copyToScrapbookCurrent = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const baseName =
      fileName && fileName !== "No image"
        ? fileName.replace(/\.[^/.]+$/, "")
        : "dither-studio";
    void copyToScrapbook(canvas, `${baseName}.png`);
  }, [fileName, image]);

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
      const savedIcon = saveIconToDesktop({ name, pixels });

      upsertSavedIconItem(savedIcon);
      setIsSaveIconDialogOpen(false);
      setStatus("saved 32 px icon");
    },
    [contrast, image, invert, mode, threshold, upsertSavedIconItem],
  );

  const clearImage = useCallback(() => {
    setImage(null);
    setFileName("No image");
    setSettingsKey("");
    setSettings(DEFAULT_PHOTO_DITHER_SETTINGS);
    setStatus("ready");
  }, []);

  const persistSettings = useCallback(() => {
    const key = settingsKey || fileName;
    if (!key || key === "No image") return;

    savePhotoDitherOverride(key, settings);
    setStatus("saved dither settings");
  }, [fileName, settings, settingsKey]);

  const copySettings = useCallback(async () => {
    const key = settingsKey || fileName;
    if (!key || key === "No image" || !navigator.clipboard) return;

    await navigator.clipboard.writeText(
      formatPhotoDitherCatalogSnippet(key, settings),
    );
    setStatus("copied dither settings");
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
          disabled: !image,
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
    clearImage,
    setAppMenu,
    clearAppMenu,
  ]);

  return (
    <div className={s.ditherStudio}>
      <section className={s.importPanel}>
        <div className={s.previewPanel}>
          <div
            className={s.dropTarget}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
          />
          <canvas
            ref={canvasRef}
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
            onChange={(event) => loadFile(event.target.files?.[0])}
          />
          <MacButton onClick={() => inputRef.current?.click()}>open</MacButton>
          <MacButton onClick={clearImage} disabled={!image}>
            clear
          </MacButton>
        </div>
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
          </div>
        </div>

        {/* <div className={s.meta}>
          <span>{fileName}</span>
          <span>1-bit black / white</span>
          <span>{mode} mode</span>
          <span>
            {outputSize} x {outputSize} pixels
          </span>
          <span>{status}</span>
        </div> */}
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
