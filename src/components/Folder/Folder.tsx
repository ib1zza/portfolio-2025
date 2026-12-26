import clsx from "clsx";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { MouseEventHandler, PointerEventHandler, RefObject } from "react";
import { createPortal } from "react-dom";

import { isCoarsePointerMode } from "../../constants/responsive";
import { Z_INDEX } from "../../constants/zIndex";
import s from "./Folder.module.scss";
import { useWindowManager } from "../../store/useWindowManager";
import { canTrashItem, useFileSystem } from "../../store/useFileSystem";
import { useDesktopDrop } from "../../store/useDesktopDrop";
import { openFinderLink } from "../../store/fileSystem/studioApps";
import {
  getItemWindowOpenConfig,
  resolveFileSystemItem,
} from "../../store/fileSystem/resolveItem";
import {
  findDropTargetWindowId,
  getMediaDropKindForItem,
} from "../../utils/finderDrop";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { FinderIcon, type FinderIconType } from "./FinderIcon";
import { FinderItem } from "./FinderItem";
import { FinderLabel } from "./FinderLabel";
import { AliasBadge } from "./FinderIcons/AliasBadge";
import { getTopbarHeight } from "../../constants/windowLayout";
import { useHaptics } from "../../hooks/useHaptics";
import { useEasterEggs } from "../../features/easter-eggs/EasterEggContext";
import { useBalloonHelp } from "../../features/balloon-help/useBalloonHelp";

interface FolderProps {
  id: string;
  name: string;
  position: { x: number; y: number };
  parentWindowId?: string;
  constraintRef?: RefObject<HTMLElement | null>;
  icon?: FinderIconType;
  savedIconId?: string;
  isAlias?: boolean;
}

interface DragState {
  pointerId: number;
  containerRect: DOMRect;
  grabOffset: { x: number; y: number };
  startPosition: { x: number; y: number };
}

const DRAG_CLICK_THRESHOLD = 3;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const isPointOverTrashIcon = (clientX: number, clientY: number) => {
  const trashElement = document.querySelector<HTMLElement>(
    '[data-finder-item-id="trash"]',
  );
  const trashRect = trashElement?.getBoundingClientRect();
  if (!trashRect) return false;

  return (
    clientX >= trashRect.left &&
    clientX <= trashRect.right &&
    clientY >= trashRect.top &&
    clientY <= trashRect.bottom
  );
};

const isPointOverTrashWindow = (clientX: number, clientY: number) =>
  document
    .elementsFromPoint(clientX, clientY)
    .some(
      (node) =>
        node instanceof Element && node.closest('[data-file-id="trash"]'),
    );

const getDesktopDropPosition = (
  clientX: number,
  clientY: number,
  grabOffset: { x: number; y: number },
  size: { width: number; height: number },
) => {
  const desktop = document.querySelector<HTMLElement>("[data-desktop]");
  const rect = desktop?.getBoundingClientRect();
  const minY = getTopbarHeight();
  const maxX = Math.max(0, (rect?.width ?? window.innerWidth) - size.width);
  const maxY = Math.max(
    minY,
    (rect?.height ?? window.innerHeight) - size.height,
  );

  return {
    x: clamp(clientX - (rect?.left ?? 0) - grabOffset.x, 0, maxX),
    y: clamp(clientY - (rect?.top ?? 0) - grabOffset.y, minY, maxY),
  };
};

export const Folder = memo(function Folder({
  id,
  name,
  position,
  parentWindowId,
  constraintRef,
  icon = "folder",
  savedIconId,
  isAlias = false,
}: FolderProps) {
  const { openWindowAnimated } = useWindowOpenAnimation();
  const focusWindow = useWindowManager((state) => state.focusWindow);
  const unfocusAll = useWindowManager((state) => state.unfocusAll);
  const item = useFileSystem((state) => state.items[id]);
  const resolvedId =
    item?.type === "alias" ? (item.targetId ?? id) : id;
  const isOpened = useWindowManager((state) =>
    Boolean(state.openFileIds[resolvedId]),
  );
  const focusedWindowId = useWindowManager((state) => state.focusedWindowId);
  const setActive = useFileSystem((state) => state.setActive);
  const isActive =
    useFileSystem((state) => state.activeItemId === id) ||
    focusedWindowId === id ||
    focusedWindowId === resolvedId;
  const moveItem = useFileSystem((state) => state.moveItem);
  const moveToTrash = useFileSystem((state) => state.moveToTrash);
  const restoreFromTrash = useFileSystem((state) => state.restoreFromTrash);
  const getItemById = useFileSystem((state) => state.getItemById);
  const setHoverWindowId = useDesktopDrop((state) => state.setHoverWindowId);
  const publishDrop = useDesktopDrop((state) => state.publishDrop);
  const folderRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const didDragRef = useRef(false);
  const pointerCleanupRef = useRef<(() => void) | null>(null);
  const safePosition = position ?? { x: 0, y: 0 };
  const [draftPosition, setDraftPosition] = useState(safePosition);
  const [isDragging, setIsDragging] = useState(false);
  const [overlayPoint, setOverlayPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const { recordItemOpenRequest, recordTrashClick } = useEasterEggs();
  const setHoveredItemId = useBalloonHelp((state) => state.setHoveredItemId);

  const { fileOpen } = useHaptics();

  useEffect(() => {
    setDraftPosition(position ?? { x: 0, y: 0 });
  }, [position]);

  const getBounds = useCallback(() => {
    const container = constraintRef?.current;
    const folder = folderRef.current;
    const desktopMinY = parentWindowId ? 0 : getTopbarHeight();

    if (!container || !folder) {
      return { minX: 0, minY: desktopMinY, maxX: Infinity, maxY: Infinity };
    }

    const scrollLeft = parentWindowId ? container.scrollLeft : 0;
    const scrollTop = parentWindowId ? container.scrollTop : 0;
    const minX = scrollLeft;
    const minY = parentWindowId ? scrollTop : desktopMinY;
    const maxX = Math.max(
      minX,
      scrollLeft + container.clientWidth - folder.offsetWidth,
    );
    const maxY = Math.max(
      minY,
      scrollTop + container.clientHeight - folder.offsetHeight,
    );

    return { minX, minY, maxX, maxY };
  }, [constraintRef, parentWindowId]);

  const getClampedPosition = useCallback(
    (nextPosition: { x: number; y: number }) => {
      const bounds = getBounds();

      return {
        x: clamp(nextPosition.x, bounds.minX, bounds.maxX),
        y: clamp(nextPosition.y, bounds.minY, bounds.maxY),
      };
    },
    [getBounds],
  );

  const getPositionFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const state = dragStateRef.current;
      const container = constraintRef?.current;

      if (!state || !container) return draftPosition;

      const scrollLeft = parentWindowId ? container.scrollLeft : 0;
      const scrollTop = parentWindowId ? container.scrollTop : 0;

      return getClampedPosition({
        x: clientX - state.containerRect.left + scrollLeft - state.grabOffset.x,
        y: clientY - state.containerRect.top + scrollTop - state.grabOffset.y,
      });
    },
    [constraintRef, draftPosition, getClampedPosition, parentWindowId],
  );

  const usesOverlayDrag =
    item?.parentId === "trash" ||
    (Boolean(parentWindowId) && canTrashItem(item));

  const openItem = useCallback(() => {
    const sourceItem = getItemById(id);
    const items = useFileSystem.getState().items;
    const resolved = sourceItem
      ? resolveFileSystemItem(items, sourceItem)
      : undefined;

    if (isOpened && resolved) {
      setActive(id);
      focusWindow(resolved.id);
      return;
    }

    fileOpen();
    if (resolved?.type === "link") {
      setActive(id);
      openFinderLink(resolved);
      return;
    }

    if (!resolved || resolved.type === "alias") return;

    const { preferredSize, windowOptions } = getItemWindowOpenConfig(resolved);

    setActive(id);
    recordItemOpenRequest(id);
    openWindowAnimated({
      id: resolved.id,
      title: resolved.name,
      parentId: resolved.id,
      sourceRect: folderRef.current?.getBoundingClientRect(),
      preferredSize,
      openerWindowId: parentWindowId,
      windowOptions,
    });
  }, [
    fileOpen,
    focusWindow,
    getItemById,
    id,
    isOpened,
    openWindowAnimated,
    parentWindowId,
    recordItemOpenRequest,
    setActive,
  ]);

  const handleDoubleClick = () => {
    if (didDragRef.current) return;

    openItem();
  };

  const handleClick: MouseEventHandler<HTMLDivElement> = (e) => {
    e.stopPropagation();

    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }

    setActive(id);

    if (id === "trash") {
      recordTrashClick(folderRef.current?.getBoundingClientRect());
      if (isOpened) {
        focusWindow(resolvedId);
      } else if (isCoarsePointerMode()) {
        openItem();
      } else {
        unfocusAll();
      }
      return;
    }

    if (isOpened) {
      focusWindow(resolvedId);
    } else if (parentWindowId) {
      focusWindow(parentWindowId);
    } else {
      unfocusAll();
    }

    if (isCoarsePointerMode()) openItem();
  };

  const handlePointerDown: PointerEventHandler<HTMLDivElement> = (e) => {
    if (e.button !== 0) return;
    if (isCoarsePointerMode()) return;

    const container = constraintRef?.current;
    const folder = folderRef.current;
    if (!container || !folder) return;

    const folderRect = folder.getBoundingClientRect();

    folder.setPointerCapture(e.pointerId);
    didDragRef.current = false;
    dragStateRef.current = {
      pointerId: e.pointerId,
      containerRect: container.getBoundingClientRect(),
      grabOffset: {
        x: e.clientX - folderRect.left,
        y: e.clientY - folderRect.top,
      },
      startPosition: draftPosition,
    };

    setActive(id);
    if (parentWindowId) focusWindow(parentWindowId);

    pointerCleanupRef.current?.();

    const handleDocumentPointerMove = (event: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state || event.pointerId !== state.pointerId) return;

      const nextPosition = getPositionFromPointer(event.clientX, event.clientY);
      const distanceX = Math.abs(nextPosition.x - state.startPosition.x);
      const distanceY = Math.abs(nextPosition.y - state.startPosition.y);

      if (
        distanceX > DRAG_CLICK_THRESHOLD ||
        distanceY > DRAG_CLICK_THRESHOLD
      ) {
        didDragRef.current = true;
        setIsDragging(true);
        setHoveredItemId(null);
      }

      if (didDragRef.current) {
        const dragged = getItemById(id);
        const kind = dragged ? getMediaDropKindForItem(dragged) : null;
        const hoverId = kind
          ? findDropTargetWindowId(event.clientX, event.clientY, kind, id)
          : null;
        setHoverWindowId(hoverId);

        if (usesOverlayDrag) {
          setOverlayPoint({
            x: event.clientX - state.grabOffset.x,
            y: event.clientY - state.grabOffset.y,
          });
        }
      }

      setDraftPosition(nextPosition);
    };

    const stopPointerTracking = () => {
      document.removeEventListener("pointermove", handleDocumentPointerMove);
      document.removeEventListener("pointerup", handleDocumentPointerUp);
      document.removeEventListener("pointercancel", handleDocumentPointerUp);
      pointerCleanupRef.current = null;
    };

    const handleDocumentPointerUp = (event: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state || event.pointerId !== state.pointerId) return;

      const nextPosition = getPositionFromPointer(event.clientX, event.clientY);
      const dragged = getItemById(id);
      const isOverTrashIcon = isPointOverTrashIcon(event.clientX, event.clientY);
      const isOverTrashWindow = isPointOverTrashWindow(
        event.clientX,
        event.clientY,
      );
      const isInTrash = dragged?.parentId === "trash";
      const folderSize = {
        width: folderRef.current?.offsetWidth ?? 0,
        height: folderRef.current?.offsetHeight ?? 0,
      };

      const dropKind = dragged ? getMediaDropKindForItem(dragged) : null;
      const dropWindowId =
        didDragRef.current && dropKind && dragged?.type === "file" && dragged.fileUrl
          ? findDropTargetWindowId(event.clientX, event.clientY, dropKind, id)
          : null;

      dragStateRef.current = null;
      stopPointerTracking();
      setIsDragging(false);
      setOverlayPoint(null);
      setHoverWindowId(null);

      if (
        didDragRef.current &&
        (isOverTrashIcon || isOverTrashWindow) &&
        canTrashItem(dragged) &&
        !isInTrash
      ) {
        moveToTrash(id);
        return;
      }

      if (didDragRef.current && isInTrash && !isOverTrashWindow) {
        restoreFromTrash(
          id,
          getDesktopDropPosition(
            event.clientX,
            event.clientY,
            state.grabOffset,
            folderSize,
          ),
        );
        return;
      }

      if (dropWindowId && dragged?.type === "file" && dragged.fileUrl && dropKind) {
        publishDrop({
          windowId: dropWindowId,
          fileId: dragged.id,
          fileUrl: dragged.fileUrl,
          name: dragged.name,
          kind: dropKind,
        });
        setDraftPosition(state.startPosition);
        return;
      }

      setDraftPosition(nextPosition);
      moveItem(id, nextPosition);
    };

    document.addEventListener("pointermove", handleDocumentPointerMove);
    document.addEventListener("pointerup", handleDocumentPointerUp);
    document.addEventListener("pointercancel", handleDocumentPointerUp);
    pointerCleanupRef.current = stopPointerTracking;
  };

  useEffect(
    () => () => {
      pointerCleanupRef.current?.();
    },
    [],
  );

  const iconBody = (
    <>
      <div className={s.folderIcon}>
        <FinderIcon id={id} type={icon} savedIconId={savedIconId} />
        {isAlias ? <span className={s.aliasBadge}><AliasBadge /></span> : null}
      </div>
      <FinderLabel>{name}</FinderLabel>
    </>
  );

  return (
    <>
      <FinderItem
        itemRef={folderRef}
        id={id}
        isActive={isActive}
        isOpened={isOpened}
        position={draftPosition}
        onDoubleClick={handleDoubleClick}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onMouseEnter={() => setHoveredItemId(id)}
        onMouseLeave={() => setHoveredItemId(null)}
        style={
          overlayPoint
            ? { visibility: "hidden" }
            : isDragging
              ? { zIndex: Z_INDEX.finderDragging }
              : undefined
        }
      >
        {iconBody}
      </FinderItem>
      {overlayPoint
        ? createPortal(
            <div
              className={clsx(s.folder, s[id], s.active)}
              style={{
                position: "fixed",
                top: overlayPoint.y,
                left: overlayPoint.x,
                zIndex: Z_INDEX.finderDragging,
                pointerEvents: "none",
              }}
            >
              {iconBody}
            </div>,
            document.body,
          )
        : null}
    </>
  );
});
