import { toCanvas } from "html-to-image";
import { DESKTOP_FONTS_EMBED_CSS } from "./fontEmbedCss";

const CAPTURE_IGNORE_ATTRIBUTE = "data-exit-capture-ignore";
const MAX_PIXEL_RATIO = 1.5;
const FALLBACK_GRID_SIZE_PX = 2;
const FALLBACK_PIXEL_COLOR = "#ffffff";
const FALLBACK_BACKGROUND_COLOR = "#000000";

// The desktop halftone depends on CSS custom properties. html-to-image clones
// the node into an SVG foreignObject where those variables do not resolve, so
// the pattern is rebuilt from computed values and painted under the capture.
const measureGridSize = (desktop: HTMLElement) => {
  const styles = getComputedStyle(desktop);
  const raw = styles.getPropertyValue("--grid-size").trim();
  const parsed = parseFloat(raw);
  return !isNaN(parsed) && parsed > 0 ? parsed : FALLBACK_GRID_SIZE_PX;
};

const createHalftoneTile = (desktop: HTMLElement, pixelRatio: number) => {
  const styles = getComputedStyle(desktop);
  const pixelColor =
    styles.getPropertyValue("--pixel-color").trim() || FALLBACK_PIXEL_COLOR;
  const backgroundColor =
    styles.getPropertyValue("--bg-color").trim() || FALLBACK_BACKGROUND_COLOR;
  const cell = Math.max(1, Math.round(measureGridSize(desktop) * pixelRatio));

  const tile = document.createElement("canvas");
  tile.width = cell * 2;
  tile.height = cell * 2;

  const context = tile.getContext("2d");
  if (!context) return null;

  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, tile.width, tile.height);
  context.fillStyle = pixelColor;
  context.fillRect(0, 0, cell, cell);
  context.fillRect(cell, cell, cell, cell);

  return { tile, backgroundColor };
};

export const captureDesktopSnapshot = async (desktop: HTMLElement) => {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const halftone = createHalftoneTile(desktop, pixelRatio);

  // Never mutate the live desktop: html-to-image styles the clone only.
  // Leaving backgroundColor unset avoids the white fill html-to-image paints
  // when CSS variables fail inside the SVG foreignObject.
  // fontEmbedCSS pre-embeds our retro fonts as base64 data URIs so that the
  // sandboxed SVG image renders with the correct custom pixel fonts without
  // making any network requests or crawling stylesheets.
  const capture = await toCanvas(desktop, {
    cacheBust: false,
    fontEmbedCSS: DESKTOP_FONTS_EMBED_CSS,
    pixelRatio,
    width: desktop.clientWidth,
    height: desktop.clientHeight,
    style: {
      backgroundColor: "transparent",
      backgroundImage: "none",
    },
    filter: (node) =>
      !(node instanceof HTMLElement) ||
      !node.hasAttribute(CAPTURE_IGNORE_ATTRIBUTE),
  });

  const context = capture.getContext("2d");
  if (!context) return capture;

  context.globalCompositeOperation = "destination-over";

  if (halftone) {
    const pattern = context.createPattern(halftone.tile, "repeat");
    if (pattern) {
      context.fillStyle = pattern;
      context.fillRect(0, 0, capture.width, capture.height);
    } else {
      context.fillStyle = halftone.backgroundColor;
      context.fillRect(0, 0, capture.width, capture.height);
    }
  } else {
    context.fillStyle = FALLBACK_BACKGROUND_COLOR;
    context.fillRect(0, 0, capture.width, capture.height);
  }

  context.globalCompositeOperation = "source-over";
  return capture;
};
