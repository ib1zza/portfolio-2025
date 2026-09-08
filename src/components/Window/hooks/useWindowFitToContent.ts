import { useCallback } from "react";
import type { MouseEvent as ReactMouseEvent, RefObject } from "react";

import type { WindowInstance } from "../../../store/useWindowManager";
import {
  areSizesEqual,
} from "../windowGeometry";
import {
  getTopbarHeight,
  getWindowMinSize,
} from "../../../constants/windowLayout";
import { getStageSize } from "../../../utils/stageViewport";

interface UseWindowFitToContentParams {
  contentRef: RefObject<HTMLDivElement | null>;
  id: string;
  position: WindowInstance["position"];
  size: WindowInstance["size"];
  setWindowDimensions: React.Dispatch<React.SetStateAction<WindowInstance["size"]>>;
  updateWindowBounds: (
    id: string,
    bounds: Pick<WindowInstance, "position" | "size">
  ) => void;
}

import { getContentSize } from "./windowContentSize";

export const useWindowFitToContent = ({
  contentRef,
  id,
  position,
  size,
  setWindowDimensions,
  updateWindowBounds,
}: UseWindowFitToContentParams) => {
  const commitWindowDimensions = useCallback(
    (nextSize: WindowInstance["size"]) => {
      setWindowDimensions((currentSize) =>
        areSizesEqual(currentSize, nextSize) ? currentSize : nextSize
      );
    },
    [setWindowDimensions]
  );

  const handleZoomToFit = useCallback(
    (event: ReactMouseEvent) => {
      event.stopPropagation();
      const node = contentRef.current;
      if (!node) return;

      node.scrollTop = 0;
      node.scrollLeft = 0;

      const contentSize = getContentSize(node);
      const chromeWidth = size.width - node.clientWidth;
      const chromeHeight = size.height - node.clientHeight;
      const minSize = getWindowMinSize();
      const topbarHeight = getTopbarHeight();
      const { width: stageWidth, height: stageHeight } = getStageSize();
      const maxWidth = stageWidth;
      const maxHeight = stageHeight - topbarHeight;
      const nextWidth = Math.min(
        maxWidth,
        Math.max(minSize.width, contentSize.width + chromeWidth)
      );
      const nextHeight = Math.min(
        maxHeight,
        Math.max(minSize.height, contentSize.height + chromeHeight)
      );
      const nextPosition = {
        x: Math.min(position.x, Math.max(0, stageWidth - nextWidth)),
        y: Math.min(
          Math.max(topbarHeight, position.y),
          Math.max(topbarHeight, stageHeight - nextHeight)
        ),
      };

      commitWindowDimensions({ width: nextWidth, height: nextHeight });
      updateWindowBounds(id, {
        position: nextPosition,
        size: { width: nextWidth, height: nextHeight },
      });
    },
    [
      commitWindowDimensions,
      contentRef,
      id,
      position,
      size,
      updateWindowBounds,
    ]
  );

  return {
    commitWindowDimensions,
    handleZoomToFit,
  };
};
