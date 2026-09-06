import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useFinderMediaDrop } from "../../hooks/useFinderMediaDrop";

import { getAssetPath } from "../../utils/assets";
import {
  clearPhotoDitherOverride,
  formatPhotoDitherCatalogSnippet,
  formatPhotoDitherSummary,
  photoDitherKeys,
  resolvePhotoDitherSettings,
  savePhotoDitherOverride,
} from "../../features/dither/photoDitherSettings";
import { MacButton } from "../UIKit";
import { drawDitheredImage } from "../DitherStudio/ditherCanvas";
import { DitherSettingsControls } from "../DitherStudio/DitherSettingsControls";
import {
  DEFAULT_PHOTO_DITHER_SETTINGS,
  type PhotoDitherSettings,
} from "../DitherStudio/ditherTypes";
import s from "./ImageViewer.module.scss";

const isDevEditor = import.meta.env.DEV;

interface ImageViewerProps {
  windowId: string;
  fileUrl?: string;
  fileId?: string;
}

export const ImageViewer = memo(function ImageViewer({
  windowId,
  fileUrl,
  fileId,
}: ImageViewerProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [loadedUrl, setLoadedUrl] = useState(fileUrl ?? "");
  const [status, setStatus] = useState("loading");
  const [copyStatus, setCopyStatus] = useState("");
  const [settings, setSettings] = useState<PhotoDitherSettings>(
    DEFAULT_PHOTO_DITHER_SETTINGS,
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsKeys = useMemo(
    () => photoDitherKeys(loadedUrl, fileUrl, fileId, fileName),
    [fileId, fileName, fileUrl, loadedUrl],
  );
  const persistKey = settingsKeys[0] ?? "";

  const applyResolvedSettings = useCallback(() => {
    setSettings(resolvePhotoDitherSettings(settingsKeys));
  }, [settingsKeys]);

  const viewMenu = useMemo(
    () => [
      {
        title: "View",
        submenu: [
          {
            title: "Invert",
            action: () =>
              setSettings((current) => ({
                ...current,
                invert: !current.invert,
              })),
            checked: settings.invert,
          },
        ],
      },
    ],
    [settings.invert],
  );

  useFocusedAppMenu(windowId, viewMenu);

  const loadFromUrl = useCallback((url: string, name: string) => {
    const img = new Image();

    img.onload = () => {
      setImage(img);
      setFileName(name);
      setLoadedUrl(url);
      setStatus("loaded");
    };

    img.onerror = () => {
      setStatus("error");
    };

    img.src = getAssetPath(url);
  }, []);

  useFinderMediaDrop(windowId, ["image"], loadFromUrl);

  useEffect(() => {
    if (!fileUrl) return;
    loadFromUrl(fileUrl, fileUrl.split("/").pop() ?? "image");
  }, [fileUrl, loadFromUrl]);

  useEffect(() => {
    applyResolvedSettings();
  }, [applyResolvedSettings]);

  useEffect(() => {
    if (!image) return;
    drawDitheredImage(
      canvasRef.current,
      image,
      settings.mode,
      settings.threshold,
      settings.contrast,
      settings.invert,
      Number(settings.outputSize),
    );
  }, [image, settings]);

  const persistSettings = useCallback(() => {
    if (!persistKey) return;
    savePhotoDitherOverride(persistKey, settings);
    setCopyStatus("saved");
  }, [persistKey, settings]);

  const copySettings = useCallback(async () => {
    if (!persistKey || !navigator.clipboard) return;

    await navigator.clipboard.writeText(
      formatPhotoDitherCatalogSnippet(persistKey, settings),
    );
    setCopyStatus("copied");
  }, [persistKey, settings]);

  const resetSettings = useCallback(() => {
    if (persistKey) clearPhotoDitherOverride(persistKey);
    setSettings(resolvePhotoDitherSettings(settingsKeys));
    setCopyStatus("");
  }, [persistKey, settingsKeys]);

  if (status === "loading") {
    return (
      <div className={s.imageViewer}>
        <div className={s.statusWrap}>
          <span className={s.statusText}>Loading...</span>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={s.imageViewer}>
        <div className={s.statusWrap}>
          <span className={s.statusText}>Failed to load image</span>
        </div>
      </div>
    );
  }

  return (
    <div className={isDevEditor ? `${s.imageViewer} ${s.withDevEditor}` : s.imageViewer}>
      <div className={s.previewPanel}>
        <canvas
          ref={canvasRef}
          className={s.preview}
        />
      </div>
      <div className={s.meta}>
        <span>{fileName}</span>
        <span>{formatPhotoDitherSummary(settings)}</span>
        {image && (
          <span>
            {image.naturalWidth} x {image.naturalHeight} px
          </span>
        )}
      </div>
      {isDevEditor && (
        <div className={s.devEditor}>
          <DitherSettingsControls settings={settings} onChange={setSettings} />
          <div className={s.devActions}>
            <MacButton onClick={persistSettings} disabled={!persistKey}>
              save settings
            </MacButton>
            <MacButton onClick={copySettings} disabled={!persistKey}>
              copy settings
            </MacButton>
            <MacButton onClick={resetSettings} disabled={!persistKey}>
              reset
            </MacButton>
            {copyStatus && <span className={s.devStatus}>{copyStatus}</span>}
          </div>
        </div>
      )}
    </div>
  );
});
