import clsx from "clsx";
import { memo } from "react";
import type {
  CSSProperties,
  MouseEventHandler,
  PointerEventHandler,
  ReactNode,
  RefObject,
} from "react";

import s from "./Folder.module.scss";

interface FinderItemProps {
  children: ReactNode;
  id: string;
  isActive: boolean;
  isOpened: boolean;
  itemRef: RefObject<HTMLDivElement | null>;
  onClick: MouseEventHandler<HTMLDivElement>;
  onDoubleClick: () => void;
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onMouseEnter?: MouseEventHandler<HTMLDivElement>;
  onMouseLeave?: MouseEventHandler<HTMLDivElement>;
  position: { x: number; y: number };
  style?: CSSProperties;
}

export const FinderItem = memo(function FinderItem({
  children,
  id,
  isActive,
  isOpened,
  itemRef,
  onClick,
  onDoubleClick,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  position,
  style,
}: FinderItemProps) {
  return (
    <div
      ref={itemRef}
      data-finder-item-id={id}
      className={clsx(s.folder, s[id], {
        [s.active]: isActive,
        [s.opened]: isOpened,
      })}
      style={{
        top: position?.y ?? 0,
        left: position?.x ?? 0,
        position: "absolute",
        ...style,
      }}
      onDoubleClick={onDoubleClick}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  );
});
