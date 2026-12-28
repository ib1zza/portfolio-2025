import clsx from "clsx";
import { motion } from "motion/react";
import { memo, useCallback, useState, useRef, useEffect, useLayoutEffect } from "react";
import type {
  MouseEventHandler,
  DragEvent as ReactDragEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { useShallow } from "zustand/react/shallow";
import s from "./Window.module.scss";
import {
  useWindowManager,
  type WindowInstance,
} from "../../store/useWindowManager";
import { getChildItems, useFileSystem } from "../../store/useFileSystem";
import { useDesktopDrop } from "../../store/useDesktopDrop";
import { getWindowDropAccept } from "../../utils/finderDrop";
import { Z_INDEX } from "../../constants/zIndex";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { useWindowFitToContent } from "./hooks/useWindowFitToContent";
import { useWindowScrollbars } from "./hooks/useWindowScrollbars";
import { WindowAppContent } from "./WindowAppContent";
import { WindowDocumentContent } from "./WindowDocumentContent";
import { WindowDragLayer } from "./WindowDragLayer";
import { WindowFinderData } from "./WindowFinderData";
import { WindowFolderContent } from "./WindowFolderContent";
import { WindowResizeLayer } from "./WindowResizeLayer";
import { WindowScrollbars } from "./WindowScrollbars";
import { WindowTitleBar } from "./WindowTitleBar";
import { suspendWindowTabOrder } from "./windowTabOrder";
import {
  getAppWindowSize,
  fitWindowToViewport,
} from "../../constants/windowLayout";
import type { WindowAppId } from "../../constants/windowLayout";
import { useHaptics } from "../../hooks/useHaptics";

interface WindowProps {
  data: WindowInstance;
}

export const Window = memo(function Window({ data }: WindowProps) {
  const {
    id,
    position,
    title,
    zIndex,
    fileId,
    size,
    resizable = true,
    windowVariant = "default",
  } = data;
  const focusWindow = useWindowManager((state) => state.focusWindow);
  const updateWindowBounds = useWindowManager(
    (state) => state.updateWindowBounds,
  );
  const { closeWindowAnimated } = useWindowOpenAnimation();
  const isFocused = useWindowManager((state) => state.focusedWindowId === id);
  const isDropHover = useDesktopDrop((state) => state.hoverWindowId === id);
  const removeActive = useFileSystem((state) => state.removeActive);
  const currentItem = useFileSystem((state) =>
    fileId ? state.items[fileId] : undefined,
  );
  const childItems = useFileSystem(
    useShallow((state) => (fileId ? getChildItems(state.items, fileId) : [])),
  );

  const windowRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastControl = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const root = windowRef.current;
    if (!root) return;
    const origin = document.activeElement;
    if (!isFocused) {
      if (origin instanceof HTMLElement && root.contains(origin) && !useWindowManager.getState().focusedWindowId) {
        origin.blur();
      }
      return suspendWindowTabOrder(root);
    }
    if (root.contains(origin)) return;
    const restore = () => {
      const control = lastControl.current;
      const target = control && root.contains(control) && !control.matches(":disabled") &&
        !control.closest("[inert]") && control.getClientRects().length
        ? control
        : root;
      target.focus({ preventScroll: true });
    };
    if (origin?.closest("[data-window-id]")) {
      restore();
    } else if (origin === document.body && lastControl.current) {
      // Let a dialog or tour restore its own focus after the menu unmounts.
      const frame = requestAnimationFrame(() => {
        if (document.activeElement === document.body) restore();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isFocused]);
  const verticalTrackRef = useRef<HTMLDivElement>(null);
  const horizontalTrackRef = useRef<HTMLDivElement>(null);

  const [windowDimensions, setWindowDimensions] = useState({
    width: size.width,
    height: size.height,
  });

  const isFile = currentItem?.type === "file" || currentItem?.type === "app";
  const dropAccept = currentItem ? getWindowDropAccept(currentItem) : null;
  const showFinderData = !isFile && windowVariant === "default";

  const { fileOpen, fileClose } = useHaptics();

  const { commitWindowDimensions, handleZoomToFit } = useWindowFitToContent({
    contentRef,
    id,
    position,
    setWindowDimensions,
    size: windowDimensions,
    updateWindowBounds,
  });

  const {
    getThumbStyle,
    hasHorizontalScroll,
    hasVerticalScroll,
    scrollContent,
    startThumbDrag,
    updateScrollMetrics,
  } = useWindowScrollbars({
    contentRef,
    fileId,
    height: windowDimensions.height,
    horizontalTrackRef,
    verticalTrackRef,
    width: windowDimensions.width,
  });

  const handleWindowPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!event.isPrimary || !(target instanceof Element) || !event.currentTarget.contains(target)) return;
    if (!isFocused) focusWindow(id);
    if (!target.closest("[data-finder-item-id]")) {
      removeActive();
    }
  };

  const preventNativeDrag = (event: ReactDragEvent) => {
    event.preventDefault();
  };

  const handleCloseWindow = useCallback(() => {
    closeWindowAnimated(id);
    fileClose();
  }, [closeWindowAnimated, fileClose, id]);

  const handleFitWindow = useCallback<MouseEventHandler<HTMLButtonElement>>(
    (e) => {
      fileOpen();
      const itemAppId: WindowAppId | undefined =
        currentItem?.type === "app"
          ? currentItem.app
          : currentItem?.type === "file" && currentItem.openWithApp
            ? currentItem.openWithApp
            : undefined;

      if (itemAppId) {
        const { x, y, width, height } = fitWindowToViewport(position, getAppWindowSize(itemAppId));
        const targetSize = { width, height };
        const nextPosition = { x, y };
        commitWindowDimensions(targetSize);
        updateWindowBounds(id, { position: nextPosition, size: targetSize });
        return;
      }

      handleZoomToFit(e);
    },
    [fileOpen, handleZoomToFit, currentItem, commitWindowDimensions, updateWindowBounds, id, position],
  );

  useEffect(() => {
    commitWindowDimensions(size);
  }, [commitWindowDimensions, size]);

  const renderChildren = () => {
    if (!fileId || !currentItem) return null;

    if (currentItem.type === "app") {
      return (
        <WindowAppContent
          app={currentItem.app}
          isActive={isFocused}
          savedIconId={currentItem.savedIconId}
          title={currentItem.name}
          windowId={id}
        />
      );
    }

    if (currentItem.type === "file") {
      if (currentItem.openWithApp) {
        return (
          <WindowAppContent
            app={currentItem.openWithApp}
            isActive={isFocused}
            title={currentItem.name}
            windowId={id}
            fileUrl={currentItem.fileUrl}
            fileId={currentItem.id}
          />
        );
      }

      return (
        <WindowDocumentContent
          content={currentItem.content}
          documentStyle={currentItem.documentStyle}
          isActive={isFocused}
          onImageLoad={updateScrollMetrics}
        />
      );
    }

    return (
      <WindowFolderContent
        childItems={childItems}
        parentWindowId={id}
        constraintRef={contentRef}
      />
    );
  };

  return (
    <>
      <motion.div
        ref={windowRef}
        data-window-id={id}
        data-file-id={fileId}
        data-drop-accept={dropAccept ?? undefined}
        role="dialog"
        tabIndex={-1}
        onFocusCapture={(event) => {
          if (event.target !== event.currentTarget && event.currentTarget.contains(event.target)) {
            lastControl.current = event.target;
          }
        }}
        aria-label={title}
        className={clsx(
          s.window,
          windowVariant === "hypercard" && s.hypercardWindow,
          windowVariant === "note" && s.noteWindow,
          { [s.inactive]: !isFocused, [s.dropHover]: isDropHover },
        )}
        style={{
          zIndex: isFocused ? Z_INDEX.windowFocused : zIndex,
          position: "absolute",
          left: position.x,
          top: position.y,
          width: windowDimensions.width || "auto",
          height: windowDimensions.height || "auto",
        }}
        onPointerDownCapture={handleWindowPointerDown}
        draggable={false}
        onDragStartCapture={preventNativeDrag}
      >
        <WindowTitleBar
          onClose={handleCloseWindow}
          onZoomToFit={handleFitWindow}
          showZoomToFit={resizable}
          title={title}
          variant={windowVariant}
        />

        {showFinderData && (
          <WindowFinderData
            folderId={fileId}
            files={fileId ? childItems.length : 0}
            variant={fileId === "trash" ? "trash" : "default"}
          />
        )}

        <WindowScrollbars
          contentRef={contentRef}
          getThumbStyle={getThumbStyle}
          hasHorizontalScroll={hasHorizontalScroll}
          hasVerticalScroll={hasVerticalScroll}
          horizontalTrackRef={horizontalTrackRef}
          scrollContent={scrollContent}
          showControls={windowVariant === "default"}
          startThumbDrag={startThumbDrag}
          updateScrollMetrics={updateScrollMetrics}
          verticalTrackRef={verticalTrackRef}
        >
          {renderChildren()}
        </WindowScrollbars>
      </motion.div>

      <WindowDragLayer
        id={id}
        position={position}
        size={windowDimensions}
        zIndex={zIndex}
        isFocused={isFocused}
      />
      {resizable && (
        <WindowResizeLayer
          id={id}
          position={position}
          size={windowDimensions}
          zIndex={zIndex}
          isFocused={isFocused}
        />
      )}
    </>
  );
});
