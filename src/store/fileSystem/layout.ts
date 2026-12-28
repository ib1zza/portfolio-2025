import { scaleUiValue } from "../../utils/uiScale";
import { getStageSize } from "../../utils/stageViewport";
import { isMobilePointerMode } from "../../constants/responsive";
import { getTopbarHeight } from "../../constants/windowLayout";
import type { FileSystemItem, Position } from "./types";
import { studioApps } from "./studioApps";
import { getChildItems } from "./types";

// ─── Constants ────────────────────────────────────────────────────────────────

export const MOBILE_LAYOUT_BREAKPOINT = 768;
const FALLBACK_VIEWPORT_WIDTH = 1280;
const FALLBACK_VIEWPORT_HEIGHT = 800;
const MIN_VIEWPORT_WIDTH = 320;
const MIN_VIEWPORT_HEIGHT = 480;

export const DESKTOP_LARGE_SCREEN_WIDTH = 1920;
export const DESKTOP_LAPTOP_SCREEN_WIDTH = 1440;
export const DESKTOP_START_Y_LARGE = 200;
export const DESKTOP_START_Y_LAPTOP = 55;

export const getDesktopStartY = (
  width: number = typeof window !== "undefined"
    ? window.innerWidth
    : getViewportMetrics().width,
): number => {
  if (width >= DESKTOP_LARGE_SCREEN_WIDTH) {
    return DESKTOP_START_Y_LARGE;
  }
  if (width <= DESKTOP_LAPTOP_SCREEN_WIDTH) {
    return DESKTOP_START_Y_LAPTOP;
  }
  const factor =
    (width - DESKTOP_LAPTOP_SCREEN_WIDTH) /
    (DESKTOP_LARGE_SCREEN_WIDTH - DESKTOP_LAPTOP_SCREEN_WIDTH);
  return Math.round(
    DESKTOP_START_Y_LAPTOP +
      factor * (DESKTOP_START_Y_LARGE - DESKTOP_START_Y_LAPTOP),
  );
};

const DESKTOP_GRID = {
  startX: 32,
  startY: DESKTOP_START_Y_LARGE,
  stepX: 104,
  stepY: 70,
} as const;

const DESKTOP_TRASH = {
  right: 32,
  bottom: 42,
  width: 72,
  height: 64,
} as const;

export const MOBILE_GRID = {
  startX: 12,
  startY: 36,
  itemWidth: 64,
  stepY: 58,
  columns: 4,
} as const;

const MOBILE_TRASH = {
  right: 12,
  bottom: 16,
  width: 64,
  height: 58,
} as const;

export const WINDOW_GRID = {
  columns: 3,
  startX: 16,
  startY: 14,
  stepX: 112,
  stepY: 58,
} as const;

export const ROOT_FOLDER_ITEM_IDS: readonly string[] = [
  "about",
  "projects",
  "education",
  "contact",
  "applications",
  "systemFolder",
];

export const APPLICATION_ITEM_IDS: readonly string[] = [
  "finderHeights",
  "iconPainter",
  ...studioApps.map((app) => app.id),
  "ditherStudio",
  "modelViewer",
  "badgeGenerator",
  "audioPlayer",
  "videoPlayer",
  "spaceInvaders",
  "portfolioAssistant",
  "terminal",
  "ditherCamera",
  "macWeb",
  "resEdit",
  "puzzle",
  "scrapbook",
];

/** @deprecated Apps live in Applications. Kept as an alias of APPLICATION_ITEM_IDS. */
export const ROOT_APP_ITEM_IDS = APPLICATION_ITEM_IDS;

export const ROOT_ALIAS_ITEM_IDS: readonly string[] = [
  "alias-ditherStudio",
  "alias-assistant",
  "alias-cv",
];

export const ROOT_FILE_ITEM_IDS: readonly string[] = ["credits"];
export const ROOT_SYSTEM_ITEM_IDS: readonly string[] = [
  "mediaHd",
];

export const ROOT_LAYOUT_ITEM_IDS = new Set<string>([
  ...ROOT_FOLDER_ITEM_IDS,
  ...ROOT_ALIAS_ITEM_IDS,
  ...ROOT_FILE_ITEM_IDS,
  ...ROOT_SYSTEM_ITEM_IDS,
  "trash",
]);

const ROOT_DYNAMIC_LAYOUT_EXCLUDED_IDS = new Set<string>([
  ...ROOT_FOLDER_ITEM_IDS,
  ...ROOT_ALIAS_ITEM_IDS,
  ...ROOT_SYSTEM_ITEM_IDS,
  "trash",
]);

// ─── Viewport ─────────────────────────────────────────────────────────────────

export const getViewportMetrics = () => {
  const stage =
    typeof window === "undefined"
      ? { width: FALLBACK_VIEWPORT_WIDTH, height: FALLBACK_VIEWPORT_HEIGHT }
      : getStageSize();
  const width = Math.max(MIN_VIEWPORT_WIDTH, stage.width);
  const height = Math.max(MIN_VIEWPORT_HEIGHT, stage.height);

  const isMobile =
    typeof window !== "undefined"
      ? isMobilePointerMode() || window.innerWidth < MOBILE_LAYOUT_BREAKPOINT
      : width < MOBILE_LAYOUT_BREAKPOINT;

  return {
    width,
    height,
    isMobile,
  };
};

// ─── ID helpers ───────────────────────────────────────────────────────────────

export const isAutoLayoutRootItemId = (id: string) =>
  ROOT_LAYOUT_ITEM_IDS.has(id) || id.startsWith("saved-icon-") || id === "timeMachineHd";

// ─── Desktop grid ─────────────────────────────────────────────────────────────

const getDesktopGridPosition = (index: number) => {
  const { width } = getViewportMetrics();
  const startX = scaleUiValue(DESKTOP_GRID.startX);
  const startY = scaleUiValue(getDesktopStartY(width));
  const stepX = scaleUiValue(DESKTOP_GRID.stepX);
  const stepY = scaleUiValue(DESKTOP_GRID.stepY);
  const right = scaleUiValue(DESKTOP_TRASH.right);
  const iconWidth = scaleUiValue(DESKTOP_TRASH.width);

  const trash = getTrashPosition();
  const maxY = Math.max(startY, trash.y - stepY);
  const availableHeight = Math.max(stepY, maxY - startY);
  const disksPerColumn = Math.max(1, Math.floor(availableHeight / stepY) + 1);
  const diskColumns = disksPerColumn < 2 ? 2 : 1;

  // Reserve space on the right for disk columns, right margin, and safe clearance for label overhangs
  const reservedRight =
    right +
    iconWidth +
    (diskColumns - 1) * stepX +
    scaleUiValue(16);

  const columns = Math.max(1, Math.floor((width - startX - reservedRight) / stepX));

  return {
    x: startX + (index % columns) * stepX,
    y: startY + Math.floor(index / columns) * stepY,
  };
};

// ─── Mobile grid ──────────────────────────────────────────────────────────────

const getMobileColumnX = (columnIndex: number, columnCount: number) => {
  const { width } = getViewportMetrics();
  const safeColumnCount = Math.max(1, columnCount);
  const availableWidth = Math.max(
    0,
    width - MOBILE_GRID.startX * 2 - MOBILE_GRID.itemWidth,
  );

  if (safeColumnCount === 1) {
    return Math.round(MOBILE_GRID.startX + availableWidth / 2);
  }

  return Math.round(
    MOBILE_GRID.startX + (availableWidth * columnIndex) / (safeColumnCount - 1),
  );
};

const getMobileRowPosition = (
  rowIndex: number,
  columnIndex: number,
  columnCount: number = MOBILE_GRID.columns,
) => ({
  x: getMobileColumnX(columnIndex, columnCount),
  y: MOBILE_GRID.startY + rowIndex * MOBILE_GRID.stepY,
});

const getMobileSequentialPosition = (index: number) =>
  getMobileRowPosition(
    Math.floor(index / MOBILE_GRID.columns),
    index % MOBILE_GRID.columns,
  );

// ─── Per-category positions ───────────────────────────────────────────────────

const getFolderPosition = (index: number) =>
  getViewportMetrics().isMobile
    ? getMobileSequentialPosition(index)
    : getDesktopGridPosition(index);

const getAliasPosition = (index: number) => {
  const sequentialIndex = ROOT_FOLDER_ITEM_IDS.length + index;

  return getViewportMetrics().isMobile
    ? getMobileSequentialPosition(sequentialIndex)
    : getDesktopGridPosition(sequentialIndex);
};

const getGeneratedFilePosition = (index: number) => {
  const sequentialIndex =
    ROOT_FOLDER_ITEM_IDS.length + ROOT_ALIAS_ITEM_IDS.length + index;

  return getViewportMetrics().isMobile
    ? getMobileSequentialPosition(sequentialIndex)
    : getDesktopGridPosition(sequentialIndex);
};

const getSystemDiskPosition = (index: number) => {
  const { width, isMobile } = getViewportMetrics();

  if (isMobile) {
    const sequentialIndex =
      ROOT_FOLDER_ITEM_IDS.length +
      ROOT_ALIAS_ITEM_IDS.length +
      ROOT_FILE_ITEM_IDS.length +
      index;

    return getMobileSequentialPosition(sequentialIndex);
  }

  const iconWidth = scaleUiValue(DESKTOP_TRASH.width);
  const right = scaleUiValue(DESKTOP_TRASH.right);
  const startY = scaleUiValue(getDesktopStartY(width));
  const stepX = scaleUiValue(DESKTOP_GRID.stepX);
  const stepY = scaleUiValue(DESKTOP_GRID.stepY);
  const trash = getTrashPosition();
  const maxY = Math.max(startY, trash.y - stepY);

  const availableHeight = Math.max(stepY, maxY - startY);
  const disksPerColumn = Math.max(1, Math.floor(availableHeight / stepY) + 1);
  const col = Math.floor(index / disksPerColumn);
  const row = index % disksPerColumn;

  return {
    x: Math.max(0, Math.round(width - right - iconWidth - col * stepX)),
    y: Math.min(startY + row * stepY, maxY),
  };
};

export const getTrashPosition = () => {
  const { width, height, isMobile } = getViewportMetrics();
  const trash = isMobile ? MOBILE_TRASH : DESKTOP_TRASH;
  const iconWidth = isMobile ? trash.width : scaleUiValue(trash.width);
  const iconHeight = isMobile ? trash.height : scaleUiValue(trash.height);
  const right = isMobile ? trash.right : scaleUiValue(trash.right);
  const bottom = isMobile ? trash.bottom : scaleUiValue(trash.bottom);

  return {
    x: Math.max(0, Math.round(width - right - iconWidth)),
    y: Math.max(0, Math.round(height - bottom - iconHeight)),
  };
};

// ─── Root position resolver ───────────────────────────────────────────────────

export const getCleanRootPosition = (
  item: FileSystemItem,
  siblings: FileSystemItem[],
): Position => {
  if (item.id === "trash") return getTrashPosition();

  const folderIndex = ROOT_FOLDER_ITEM_IDS.indexOf(item.id);
  if (folderIndex >= 0) return getFolderPosition(folderIndex);

  const aliasIndex = ROOT_ALIAS_ITEM_IDS.indexOf(item.id);
  if (aliasIndex >= 0) return getAliasPosition(aliasIndex);

  if (item.type === "system") {
    const systemSiblings = siblings.filter((s) => s.type === "system");
    const systemIndex = systemSiblings.findIndex((s) => s.id === item.id);
    return getSystemDiskPosition(systemIndex >= 0 ? systemIndex : 0);
  }

  // credits, extra items, saved icons, generated media
  const otherSiblings = siblings.filter(
    (s) => !ROOT_DYNAMIC_LAYOUT_EXCLUDED_IDS.has(s.id) && s.type !== "system",
  );
  const otherIndex = otherSiblings.findIndex((s) => s.id === item.id);

  return otherIndex >= 0 ? getGeneratedFilePosition(otherIndex) : { x: 0, y: 0 };
};

// ─── Window (folder interior) position ───────────────────────────────────────

export const getCleanWindowPosition = (index: number): Position => ({
  x:
    scaleUiValue(WINDOW_GRID.startX) +
    (index % WINDOW_GRID.columns) * scaleUiValue(WINDOW_GRID.stepX),
  y:
    scaleUiValue(WINDOW_GRID.startY) +
    Math.floor(index / WINDOW_GRID.columns) * scaleUiValue(WINDOW_GRID.stepY),
});

export const getCleanPosition = (
  parentId: string | null,
  item: FileSystemItem,
  index: number,
  siblings: FileSystemItem[],
): Position =>
  parentId === "root"
    ? getCleanRootPosition(item, siblings)
    : getCleanWindowPosition(index);

// ─── Bulk recalculation ───────────────────────────────────────────────────────

export const recalculateRootPositions = (
  items: Record<string, FileSystemItem>,
  itemPositions: Record<string, Position>,
): Record<string, FileSystemItem> => {
  const root = items.root;
  if (!root || root.type !== "folder") return items;

  const siblings = getChildItems(items, "root");
  const nextItems = { ...items };
  const { width: stageWidth, height: stageHeight } = getStageSize();
  const topbarHeight = getTopbarHeight();
  const iconWidth = scaleUiValue(DESKTOP_TRASH.width);
  const iconHeight = scaleUiValue(DESKTOP_TRASH.height);

  for (const child of siblings) {
    if (child.parentId === "root") {
      const isAutoLayout = isAutoLayoutRootItemId(child.id);
      const position = getCleanRootPosition(child, siblings);

      let finalPosition = position;
      if (!isAutoLayout && itemPositions[child.id]) {
        const custom = itemPositions[child.id];
        finalPosition = {
          x: Math.max(0, Math.min(custom.x, Math.max(0, stageWidth - iconWidth))),
          y: Math.max(
            topbarHeight,
            Math.min(custom.y, Math.max(topbarHeight, stageHeight - iconHeight)),
          ),
        };
      }

      nextItems[child.id] = {
        ...child,
        position: finalPosition,
      };
    }
  }

  return nextItems;
};
