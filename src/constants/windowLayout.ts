import type { WindowInstance } from "../store/useWindowManager";
import { isMobilePointerMode } from "./responsive";
import { scaleUiSize, scaleUiValue } from "../utils/uiScale";
import { getStageSize } from "../utils/stageViewport";

export type WindowAppId =
  | "icon-painter"
  | "dither-studio"
  | "print-lab"
  | "clockwork"
  | "badge"
  | "haptics-tester"
  | "finder-heights"
  | "model-viewer"
  | "badge-generator"
  | "audio-player"
  | "video-player"
  | "space-invaders"
  | "portfolio-assistant"
  | "hypercard-stack"
  | "image-viewer"
  | "video-viewer"
  | "terminal"
  | "dither-camera"
  | "chooser"
  | "puzzle"
  | "scrapbook"
  | "sound"
  | "macweb"
  | "resedit";

// ─── Base sizes (plain numbers, unscaled) ────────────────────────────────

const SIZE = {
  topbarHeight: 21,
  titlebarHeight: 17,
  resizeHandleSize: 15,
  titlebarButtonSafeArea: 30,
  openStartWidth: 28,

  defaultPosition: { x: 200, y: 100 },
  cascadeOffset: 22,
  cascadeMinVisible: 80,
  defaultSize: { width: 400, height: 300 },
  minSize: { width: 300, height: 132 },
  viewportPadding: 10,

  // Per-app window sizes
  appSize: { width: 580, height: 380 },
  printLabSize: { width: 495, height: 330 },
  clockworkSize: { width: 520, height: 340 },
  finderHeightsSize: { width: 490, height: 340 },
  ditherStudioSize: { width: 580, height: 350 },
  modelViewerSize: { width: 680, height: 390 },
  audioPlayerSize: { width: 600, height: 450 },
  badgeGeneratorSize: { width: 710, height: 390 },
  largeAppSize: { width: 580, height: 420 },
  imageViewerSize: { width: 680, height: 420 },
  videoPlayerSize: { width: 600, height: 450 },
  portfolioAssistantSize: { width: 580, height: 440 },
  hyperCardSize: { width: 360, height: 270 },
  gameSize: { width: 540, height: 520 },
  projectModelSize: { width: 900, height: 440 },
  documentNoteSize: { width: 360, height: 260 },
  terminalSize: { width: 560, height: 360 },
  chooserSize: { width: 360, height: 280 },
  puzzleSize: { width: 360, height: 400 },
  scrapbookSize: { width: 384, height: 351 },
  soundSize: { width: 320, height: 240 },
  macwebSize: { width: 640, height: 420 },
  reseditSize: { width: 580, height: 380 },
  aboutMacSize: { width: 360, height: 320 },
  welcomeSize: { width: 440, height: 255 },
} as const;

// ─── App → window size map ──────────────────────────────────────────────

const APP_WINDOW_SIZES: Record<WindowAppId, { width: number; height: number }> =
  {
    "icon-painter": SIZE.appSize,
    "dither-studio": SIZE.ditherStudioSize,
    "print-lab": SIZE.printLabSize,
    clockwork: SIZE.clockworkSize,
    badge: { width: 364, height: 282 },
    "haptics-tester": { width: 410, height: 310 },
    "finder-heights": SIZE.finderHeightsSize,
    "model-viewer": SIZE.modelViewerSize,
    "badge-generator": SIZE.badgeGeneratorSize,
    "audio-player": SIZE.audioPlayerSize,
    "video-player": SIZE.videoPlayerSize,
    "space-invaders": SIZE.gameSize,
    "portfolio-assistant": SIZE.portfolioAssistantSize,
    "hypercard-stack": SIZE.hyperCardSize,
    "image-viewer": SIZE.imageViewerSize,
    "video-viewer": SIZE.videoPlayerSize,
    "terminal": SIZE.terminalSize,
    "dither-camera": SIZE.videoPlayerSize,
    chooser: SIZE.chooserSize,
    puzzle: SIZE.puzzleSize,
    scrapbook: SIZE.scrapbookSize,
    sound: SIZE.soundSize,
    macweb: SIZE.macwebSize,
    resedit: SIZE.reseditSize,
  };

// ─── Mobile ──────────────────────────────────────────────────────────────

const readMobileWindowBoundsFromCss = () => {
  const probe = document.createElement("div");

  probe.style.position = "fixed";
  probe.style.top = "var(--mobile-window-top)";
  probe.style.left = "var(--mobile-window-inset)";
  probe.style.width = "calc(100vw - (var(--mobile-window-inset) * 2))";
  probe.style.height =
    "calc(100dvh - var(--mobile-window-top) - var(--mobile-window-bottom))";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";

  document.body.appendChild(probe);
  const rect = probe.getBoundingClientRect();
  probe.remove();

  return {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
  };
};

// ─── Getters ─────────────────────────────────────────────────────────────

export const isMobileWindowMode = () => isMobilePointerMode();

export const getTopbarHeight = () => scaleUiValue(SIZE.topbarHeight);

export const getWindowTitlebarHeight = () => scaleUiValue(SIZE.titlebarHeight);

export const getDefaultWindowPosition = () => ({
  x: scaleUiValue(SIZE.defaultPosition.x),
  y: scaleUiValue(SIZE.defaultPosition.y),
});

export const getWindowCascadeOffset = () => scaleUiValue(SIZE.cascadeOffset);

export const getCascadedWindowPosition = (
  referencePosition?: { x: number; y: number } | null,
) => {
  const origin = getDefaultWindowPosition();
  if (!referencePosition) return origin;

  const offset = getWindowCascadeOffset();
  const next = {
    x: referencePosition.x + offset,
    y: referencePosition.y + offset,
  };

  if (typeof window === "undefined") return next;

  const minVisible = scaleUiValue(SIZE.cascadeMinVisible);
  const { width: stageWidth, height: stageHeight } = getStageSize();
  if (
    next.x > stageWidth - minVisible ||
    next.y > stageHeight - minVisible
  ) {
    return origin;
  }

  return next;
};

export const getDefaultWindowSize = () => scaleUiSize(SIZE.defaultSize);

export const getWindowMinSize = () => scaleUiSize(SIZE.minSize);

export const getWindowViewportPadding = () =>
  scaleUiValue(SIZE.viewportPadding);

export const getWindowResizeHandleSize = () =>
  scaleUiValue(SIZE.resizeHandleSize);

export const getWindowTitlebarButtonSafeArea = () =>
  scaleUiValue(SIZE.titlebarButtonSafeArea);

export const getWindowOpenStartWidth = () => scaleUiValue(SIZE.openStartWidth);

export const getAppWindowSize = (app: WindowAppId) =>
  scaleUiSize(APP_WINDOW_SIZES[app] ?? SIZE.appSize);

export const getVideoPlayerWindowSize = () => scaleUiSize(SIZE.videoPlayerSize);

export const getDocumentNoteWindowSize = () =>
  scaleUiSize(SIZE.documentNoteSize);

export const getAboutMacWindowSize = () =>
  scaleUiSize(SIZE.aboutMacSize);

export const getWelcomeWindowSize = () =>
  scaleUiSize(SIZE.welcomeSize);

export const getProjectModelWindowSize = () => ({
  width: Math.min(scaleUiValue(SIZE.projectModelSize.width), getStageSize().width),
  height: scaleUiValue(SIZE.projectModelSize.height),
});

export const getMobileWindowBounds = () => readMobileWindowBoundsFromCss();

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const fitWindowToViewport = (
  position: WindowInstance["position"],
  size: WindowInstance["size"],
) => {
  if (typeof window === "undefined") {
    return { ...position, ...size };
  }

  const topbarHeight = getTopbarHeight();
  const { width: stageWidth, height: stageHeight } = getStageSize();
  const minSize = getWindowMinSize();
  const padding = getWindowViewportPadding();

  // If there's enough room for padding on both sides, reserve it
  const maxAvailablePaddingX = Math.max(
    0,
    Math.floor((stageWidth - Math.min(minSize.width, stageWidth)) / 2),
  );
  const paddingX = Math.min(padding, maxAvailablePaddingX);

  const availableHeight = Math.max(0, stageHeight - topbarHeight);
  const maxAvailablePaddingY = Math.max(
    0,
    Math.floor((availableHeight - Math.min(minSize.height, availableHeight)) / 2),
  );
  const paddingY = Math.min(padding, maxAvailablePaddingY);

  const maxWidth = Math.max(0, stageWidth - paddingX * 2);
  const maxHeight = Math.max(0, availableHeight - paddingY * 2);

  const width = Math.min(size.width, maxWidth);
  const height = Math.min(size.height, maxHeight);

  const effectiveWidth = Math.max(width, Math.min(minSize.width, stageWidth));
  const effectiveHeight = Math.max(
    height,
    Math.min(minSize.height, availableHeight),
  );

  const minX = Math.min(paddingX, Math.max(0, stageWidth - effectiveWidth));
  const maxX = Math.max(minX, stageWidth - effectiveWidth - paddingX);

  const minY = Math.min(
    topbarHeight + paddingY,
    Math.max(topbarHeight, stageHeight - effectiveHeight),
  );
  const maxY = Math.max(
    minY,
    stageHeight - effectiveHeight - paddingY,
  );

  return {
    x: clamp(position.x, minX, maxX),
    y: clamp(position.y, minY, maxY),
    width,
    height,
  };
};

export const getWindowTargetBounds = (
  position: WindowInstance["position"],
  size: WindowInstance["size"],
) =>
  isMobileWindowMode() ? getMobileWindowBounds() : fitWindowToViewport(position, size);
