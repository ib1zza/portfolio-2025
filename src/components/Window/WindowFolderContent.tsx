import { memo } from "react";
import type { RefObject } from "react";

import type { FileSystemItem } from "../../store/useFileSystem";
import { useFileSystem } from "../../store/useFileSystem";
import { scaleUiValue } from "../../utils/uiScale";
import Folder from "../Folder";
import s from "./Window.module.scss";
import { getFinderIconType } from "../Folder/getFinderIconType";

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

  return (
    <div className={s.folderContent}>
      {childItems.map((child, index) => {
        const itemPosition =
          parentWindowId === "trash" ||
          !child.position ||
          (child.position.x === 0 && child.position.y === 0)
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
    </div>
  );
});
