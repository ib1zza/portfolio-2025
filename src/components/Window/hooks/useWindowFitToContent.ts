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

const getNumericStyleValue = (style: CSSStyleDeclaration, property: string) =>
  parseFloat(style.getPropertyValue(property)) || 0;

interface ElementBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const measureElementBounds = (
  element: HTMLElement,
  relativeTo: DOMRect,
  scrollLeft: number,
  scrollTop: number,
): ElementBounds => {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);

  // display: contents generates no box — measure its children instead
  if (
    rect.width === 0 &&
    rect.height === 0 &&
    element.children.length > 0 &&
    style.display === "contents"
  ) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = 0;
    let maxY = 0;

    Array.from(element.children).forEach((child) => {
      const childBounds = measureElementBounds(
        child as HTMLElement,
        relativeTo,
        scrollLeft,
        scrollTop,
      );
      minX = Math.min(minX, childBounds.minX);
      minY = Math.min(minY, childBounds.minY);
      maxX = Math.max(maxX, childBounds.maxX);
      maxY = Math.max(maxY, childBounds.maxY);
    });

    return {
      minX: minX === Infinity ? 0 : minX,
      minY: minY === Infinity ? 0 : minY,
      maxX,
      maxY,
    };
  }

  if (rect.width === 0 && rect.height === 0) {
    return { minX: Infinity, minY: Infinity, maxX: 0, maxY: 0 };
  }

  const marginLeft = getNumericStyleValue(style, "margin-left");
  const marginTop = getNumericStyleValue(style, "margin-top");
  const marginRight = getNumericStyleValue(style, "margin-right");
  const marginBottom = getNumericStyleValue(style, "margin-bottom");

  return {
    minX: Math.max(0, rect.left - relativeTo.left + scrollLeft - marginLeft),
    minY: Math.max(0, rect.top - relativeTo.top + scrollTop - marginTop),
    maxX: Math.max(0, rect.right - relativeTo.left + scrollLeft + marginRight),
    maxY: Math.max(0, rect.bottom - relativeTo.top + scrollTop + marginBottom),
  };
};

const getArticleContentSize = (article: HTMLElement) => {
  const articleRect = article.getBoundingClientRect();
  const articleStyle = window.getComputedStyle(article);
  const paddingTop = getNumericStyleValue(articleStyle, "padding-top");
  const paddingRight = getNumericStyleValue(articleStyle, "padding-right");
  const paddingBottom = getNumericStyleValue(articleStyle, "padding-bottom");
  let width = 0;
  let height = 0;

  Array.from(article.children).forEach((child) => {
    const element = child as HTMLElement;
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    const marginRight = getNumericStyleValue(style, "margin-right");
    const marginBottom = getNumericStyleValue(style, "margin-bottom");

    width = Math.max(
      width,
      rect.right - articleRect.left + marginRight + paddingRight
    );
    height = Math.max(
      height,
      rect.bottom - articleRect.top + marginBottom + Math.max(paddingBottom, paddingTop)
    );
  });

  return {
    width: Math.ceil(width || article.scrollWidth),
    height: Math.ceil(height || article.scrollHeight),
  };
};

const getContentSize = (node: HTMLElement) => {
  const children = Array.from(node.children) as HTMLElement[];

  if (!children.length) {
    return { width: node.scrollWidth, height: node.scrollHeight };
  }

  if (children.length === 1 && children[0].tagName === "ARTICLE") {
    return getArticleContentSize(children[0]);
  }

  const nodeRect = node.getBoundingClientRect();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = 0;
  let maxY = 0;

  children.forEach((child) => {
    const bounds = measureElementBounds(
      child,
      nodeRect,
      node.scrollLeft,
      node.scrollTop,
    );
    minX = Math.min(minX, bounds.minX);
    minY = Math.min(minY, bounds.minY);
    maxX = Math.max(maxX, bounds.maxX);
    maxY = Math.max(maxY, bounds.maxY);
  });

  const topOffset = minY === Infinity ? 0 : minY;
  const bottomOffset = topOffset > 0 ? topOffset : 0;
  const leftOffset = minX === Infinity ? 0 : minX;
  const rightOffset = leftOffset > 0 ? leftOffset : 0;

  const contentWidth = maxX > 0 ? maxX + rightOffset : 0;
  const contentHeight = maxY > 0 ? maxY + bottomOffset : 0;

  return {
    width: Math.ceil(contentWidth || node.scrollWidth),
    height: Math.ceil(contentHeight || node.scrollHeight),
  };
};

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
