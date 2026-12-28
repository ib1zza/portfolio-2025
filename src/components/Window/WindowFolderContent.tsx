import { memo, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { FileSystemItem } from "../../store/useFileSystem";
import { useFileSystem } from "../../store/useFileSystem";
import { scaleUiValue } from "../../utils/uiScale";
import Folder from "../Folder";
import s from "./Window.module.scss";
import { getFinderIconType } from "../Folder/getFinderIconType";
import { getContentSize } from "./hooks/windowContentSize";

interface WindowFolderContentProps {
  childItems: FileSystemItem[];
  parentWindowId: string;
  constraintRef: RefObject<HTMLDivElement | null>;
}

const DEFAULT_GRID = {
  columns: 3,
  startX: 16,
  startY: 14,
  stepX: 112,
  stepY: 58,
} as const;

const getDefaultPosition = (index: number) => ({
  x:
    scaleUiValue(DEFAULT_GRID.startX) +
    (index % DEFAULT_GRID.columns) * scaleUiValue(DEFAULT_GRID.stepX),
  y:
    scaleUiValue(DEFAULT_GRID.startY) +
    Math.floor(index / DEFAULT_GRID.columns) * scaleUiValue(DEFAULT_GRID.stepY),
});

export const WindowFolderContent = memo(function WindowFolderContent({
  childItems,
  parentWindowId,
  constraintRef,
}: WindowFolderContentProps) {
  const items = useFileSystem((state) => state.items);
  const folderContentRef = useRef<HTMLDivElement>(null);
  const [contentSize, setContentSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useLayoutEffect(() => {
    const container =
      constraintRef.current?.contains(folderContentRef.current)
        ? constraintRef.current
        : folderContentRef.current?.parentElement || folderContentRef.current;
    if (!container) return;

    const updateSize = () => {
      const size = getContentSize(container);
      if (size.height > 0) {
        setContentSize((prev) => {
          if (prev && prev.width === size.width && prev.height === size.height) {
            return prev;
          }
          return { width: size.width, height: size.height };
        });
      }
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(container);
      const elements = container.querySelectorAll<HTMLElement>(
        "[data-finder-item-id], [data-testid='folder-item']",
      );
      elements.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    }
  }, [childItems, constraintRef]);

  return (
    <div ref={folderContentRef} className={s.folderContent}>
      {childItems.map((child, index) => {
        const itemPosition =
          parentWindowId === "trash" ||
          !child.position ||
          (parentWindowId !== "applications" && child.position.x === 0 && child.position.y === 0)
            ? getDefaultPosition(index)
            : child.position;
        const icon = getFinderIconType(child, items);

        return (
          <Folder
            key={child.id}
            id={child.id}
            name={child.name}
            position={itemPosition}
            parentWindowId={parentWindowId}
            constraintRef={constraintRef}
            icon={icon}
            savedIconId={child.type === "app" ? child.savedIconId : undefined}
            isAlias={child.type === "alias"}
          />
        );
      })}

      {contentSize && contentSize.height > 0 ? (
        <div
          aria-hidden="true"
          data-scroll-spacer="true"
          className={s.folderScrollSpacer}
          style={{
            position: "absolute",
            top: contentSize.height - 1,
            left: contentSize.width - 1,
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </div>
  );
});
