import { useCallback, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "motion/react";

import s from "./WindowOpenAnimation.module.scss";
import {
  WindowOpenAnimationContext,
  type OpenWindowAnimatedParams,
} from "./WindowOpenAnimationContext";
import { Z_INDEX } from "../../constants/zIndex";
import { WINDOW_OPEN_ANIMATION_DURATION_MS } from "../../constants/windowAnimation";
import {
  useWindowManager,
  type WindowInstance,
} from "../../store/useWindowManager";
import { useCursor } from "../../contexts/cursor";
import {
  getCascadedWindowPosition,
  getDefaultWindowSize,
  getWindowOpenStartWidth,
  getWindowTargetBounds,
} from "../../constants/windowLayout";
import { getStageViewport } from "../../utils/stageViewport";

interface AnimationFrame {
  key: string;
  from: WindowInstance["position"] & WindowInstance["size"];
  to: WindowInstance["position"] & WindowInstance["size"];
}

const rectToBounds = (rect: DOMRect) => {
  const stage = getStageViewport();
  return {
    x: rect.left - stage.left,
    y: rect.top - stage.top,
    width: rect.width,
    height: rect.height,
  };
};

const getStartBounds = (
  sourceRect: DOMRect | null | undefined,
  targetSize: WindowInstance["size"]
) => {
  const aspectRatio = targetSize.width / targetSize.height;
  const startWidth = getWindowOpenStartWidth();
  const startHeight = Math.max(10, startWidth / aspectRatio);
  const stage = getStageViewport();
  const localSource = sourceRect ? rectToBounds(sourceRect) : null;
  const centerX = localSource
    ? localSource.x + localSource.width / 2
    : stage.width / 2;
  const centerY = localSource
    ? localSource.y + localSource.height / 2
    : stage.height / 2;

  return {
    x: centerX - startWidth / 2,
    y: centerY - startHeight / 2,
    width: startWidth,
    height: startHeight,
  };
};

export function WindowOpenAnimationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const openWindow = useWindowManager((state) => state.openWindow);
  const closeWindow = useWindowManager((state) => state.closeWindow);
  const { startCursorOverride } = useCursor();
  const [animations, setAnimations] = useState<AnimationFrame[]>([]);
  const pendingOpenPositionsRef = useRef<WindowInstance["position"][]>([]);

  const openWindowAnimated = useCallback(
    ({
      id,
      title,
      parentId = null,
      sourceRect,
      position,
      preferredSize,
      openerWindowId,
      windowOptions,
    }: OpenWindowAnimatedParams) => {
      const windowManager = useWindowManager.getState();
      if (windowManager.windows[id] || windowManager.openFileIds[id]) {
        windowManager.focusWindow(id);
        return;
      }

      const windowHistory = windowManager.windowHistory[id];
      const lastOpenId =
        windowManager.windowIds[windowManager.windowIds.length - 1];
      const requestedPosition =
        windowHistory?.position ??
        position ??
        getCascadedWindowPosition(
          pendingOpenPositionsRef.current.at(-1) ??
            (lastOpenId
              ? windowManager.windows[lastOpenId]?.position
              : undefined),
        );
      const requestedSize =
        windowHistory?.size ?? preferredSize ?? getDefaultWindowSize();
      const targetBounds = getWindowTargetBounds(
        requestedPosition,
        requestedSize,
      );
      const targetPosition = { x: targetBounds.x, y: targetBounds.y };
      const targetSize = {
        width: targetBounds.width,
        height: targetBounds.height,
      };
      pendingOpenPositionsRef.current = [
        ...pendingOpenPositionsRef.current,
        targetPosition,
      ];
      const animationKey = `${id}-${Date.now()}`;
      const releaseCursor = startCursorOverride("watch");

      setAnimations((currentAnimations) => [
        ...currentAnimations,
        {
          key: animationKey,
          from: getStartBounds(sourceRect, targetBounds),
          to: targetBounds,
        },
      ]);

      window.setTimeout(() => {
        releaseCursor();
        pendingOpenPositionsRef.current =
          pendingOpenPositionsRef.current.filter(
            (pendingPosition) => pendingPosition !== targetPosition,
          );
        setAnimations((currentAnimations) =>
          currentAnimations.filter((animation) => animation.key !== animationKey)
        );
        openWindow(
          id,
          title,
          parentId,
          targetPosition,
          targetSize,
          openerWindowId,
          windowOptions
        );
      }, WINDOW_OPEN_ANIMATION_DURATION_MS);
    },
    [openWindow, startCursorOverride]
  );

  const closeWindowAnimated = useCallback(
    (id: string) => {
      const windowToClose = useWindowManager.getState().windows[id];
      if (!windowToClose) return;

      const renderedWindow = document.querySelector<HTMLElement>(
        `[data-window-id="${CSS.escape(id)}"]`
      );
      const renderedRect = renderedWindow?.getBoundingClientRect();
      const destinationElement = document.querySelector<HTMLElement>(
        `[data-finder-item-id="${windowToClose.fileId ?? id}"]`
      );
      const targetBounds = getStartBounds(
        destinationElement?.getBoundingClientRect(),
        renderedRect ? rectToBounds(renderedRect) : windowToClose.size
      );
      const animationKey = `${id}-close-${Date.now()}`;

      setAnimations((currentAnimations) => [
        ...currentAnimations,
        {
          key: animationKey,
          from: renderedRect
            ? rectToBounds(renderedRect)
            : { ...windowToClose.position, ...windowToClose.size },
          to: targetBounds,
        },
      ]);
      closeWindow(id);

      window.setTimeout(() => {
        setAnimations((currentAnimations) =>
          currentAnimations.filter((animation) => animation.key !== animationKey)
        );
      }, WINDOW_OPEN_ANIMATION_DURATION_MS);
    },
    [closeWindow]
  );

  const value = useMemo(
    () => ({ openWindowAnimated, closeWindowAnimated }),
    [closeWindowAnimated, openWindowAnimated]
  );

  return (
    <WindowOpenAnimationContext.Provider value={value}>
      {children}
      {animations.map((animation) => (
        <motion.div
          key={animation.key}
          className={s.openWindowProxy}
          initial={{
            x: animation.from.x,
            y: animation.from.y,
            width: animation.from.width,
            height: animation.from.height,
          }}
          animate={{
            x: animation.to.x,
            y: animation.to.y,
            width: animation.to.width,
            height: animation.to.height,
          }}
          transition={{
            duration: WINDOW_OPEN_ANIMATION_DURATION_MS / 1000,
            ease: "linear",
          }}
          style={{ zIndex: Z_INDEX.windowProxy }}
        />
      ))}
    </WindowOpenAnimationContext.Provider>
  );
}
