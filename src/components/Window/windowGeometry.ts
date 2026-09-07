import type { WindowInstance } from "../../store/useWindowManager";
import {
  getTopbarHeight,
  getWindowMinSize,
} from "../../constants/windowLayout";
import { getStageSize } from "../../utils/stageViewport";

export const areSizesEqual = (
  a: { width: number; height: number },
  b: { width: number; height: number },
) => a.width === b.width && a.height === b.height;

export const arePositionsEqual = (
  a: { x: number; y: number },
  b: { x: number; y: number },
) => a.x === b.x && a.y === b.y;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const getContainedPosition = (
  position: WindowInstance["position"],
  size: WindowInstance["size"],
) => {
  const topbarHeight = getTopbarHeight();
  const { width: stageWidth, height: stageHeight } = getStageSize();

  return {
    x: clamp(position.x, 0, Math.max(0, stageWidth - size.width)),
    y: clamp(
      position.y,
      topbarHeight,
      Math.max(topbarHeight, stageHeight - size.height),
    ),
  };
};

export const getResizableSize = (
  position: WindowInstance["position"],
  size: WindowInstance["size"],
) => {
  const minSize = getWindowMinSize();
  const { width: stageWidth, height: stageHeight } = getStageSize();

  return {
    width: clamp(
      size.width,
      minSize.width,
      Math.max(minSize.width, stageWidth - position.x),
    ),
    height: clamp(
      size.height,
      minSize.height,
      Math.max(minSize.height, stageHeight - position.y),
    ),
  };
};
