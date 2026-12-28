import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  finishDoorTransition?: () => void;
}

interface PendingOpen {
  id: string;
  key: string;
  position: WindowInstance["position"];
  cancel: () => void;
}

interface LiveSource {
  openerWindowId: string;
  measure: () => DOMRect | null;
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const pendingOpens = useRef<PendingOpen[]>([]);
  const sources = useRef(new Map<string, LiveSource>());

  const cancelPendingOpens = useCallback(() => {
    const pending = pendingOpens.current;
    if (!pending.length) return;
    pendingOpens.current = [];
    for (const item of pending) item.cancel();
    setAnimations((frames) => frames.filter((frame) => !pending.some((item) => item.key === frame.key)));
  }, []);

  useEffect(() => {
    window.addEventListener("popstate", cancelPendingOpens, true);
    return () => {
      window.removeEventListener("popstate", cancelPendingOpens, true);
      cancelPendingOpens();
    };
  }, [cancelPendingOpens]);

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
      const measure = typeof sourceRect === "function" ? sourceRect : undefined;
      const source = measure && openerWindowId ? { openerWindowId, measure } : undefined;
      if (windowManager.windows[id] || windowManager.openFileIds[id]) {
        if (source) {
          sources.current.set(id, source);
          windowManager.focusWindow(id, source.openerWindowId);
        } else {
          windowManager.focusWindow(id);
        }
        return;
      }
      if (source && pendingOpens.current.some((item) => item.id === id)) return;

      const windowHistory = windowManager.windowHistory[id];
      const lastOpenId =
        windowManager.windowIds[windowManager.windowIds.length - 1];
      const requestedPosition =
        windowHistory?.position ??
        position ??
        getCascadedWindowPosition(
          pendingOpens.current.at(-1)?.position ??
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
      const open = () => {
        if (source) sources.current.set(id, source);
        else sources.current.delete(id);
        openWindow(id, title, parentId, targetPosition, targetSize, openerWindowId, windowOptions);
      };
      if (reduceMotion()) {
        open();
        return;
      }
      const animationKey = `${id}-${Date.now()}`;
      const releaseCursor = startCursorOverride("watch");
      const door = measure?.();
      const icon = typeof sourceRect === "function" ? null : sourceRect;
      const complete = () => {
        if (!pendingOpens.current.some((item) => item.key === animationKey)) return;
        releaseCursor();
        pendingOpens.current = pendingOpens.current.filter((item) => item.key !== animationKey);
        setAnimations((frames) => frames.filter((frame) => frame.key !== animationKey));
        open();
      };

      setAnimations((currentAnimations) => [
        ...currentAnimations,
        {
          key: animationKey,
          from: door ? rectToBounds(door) : getStartBounds(icon, targetBounds),
          to: targetBounds,
          finishDoorTransition: door ? complete : undefined,
        },
      ]);

      const timer = door ? undefined : window.setTimeout(complete, WINDOW_OPEN_ANIMATION_DURATION_MS);
      pendingOpens.current.push({
        id,
        key: animationKey,
        position: targetPosition,
        cancel: () => {
          window.clearTimeout(timer);
          releaseCursor();
        },
      });
    },
    [openWindow, startCursorOverride]
  );

  const closeWindowAnimated = useCallback(
    (id: string) => {
      const { windows } = useWindowManager.getState();
      const windowToClose = windows[id];
      if (!windowToClose) return;
      const source = sources.current.get(id);
      sources.current.delete(id);
      if (reduceMotion()) {
        closeWindow(id);
        return;
      }

      const renderedWindow = document.querySelector<HTMLElement>(
        `[data-window-id="${CSS.escape(id)}"]`
      );
      const renderedRect = renderedWindow?.getBoundingClientRect();
      const door = source && windows[source.openerWindowId] && source.openerWindowId === windowToClose.openerWindowId
        ? source.measure() : null;
      const targetBounds = door ? rectToBounds(door) : getStartBounds(
        document.querySelector<HTMLElement>(
          `[data-finder-item-id="${windowToClose.fileId ?? id}"]`
        )?.getBoundingClientRect(),
        renderedRect ? rectToBounds(renderedRect) : windowToClose.size
      );
      const animationKey = `${id}-close-${Date.now()}`;
      const complete = () => setAnimations((frames) => frames.filter((frame) => frame.key !== animationKey));

      setAnimations((currentAnimations) => [
        ...currentAnimations,
        {
          key: animationKey,
          from: renderedRect
            ? rectToBounds(renderedRect)
            : { ...windowToClose.position, ...windowToClose.size },
          to: targetBounds,
          finishDoorTransition: door ? complete : undefined,
        },
      ]);
      closeWindow(id);

      if (!door) window.setTimeout(complete, WINDOW_OPEN_ANIMATION_DURATION_MS);
    },
    [closeWindow]
  );

  const value = useMemo(
    () => ({ openWindowAnimated, closeWindowAnimated, cancelPendingOpens }),
    [closeWindowAnimated, openWindowAnimated, cancelPendingOpens]
  );

  return (
    <WindowOpenAnimationContext.Provider value={value}>
      {children}
      {animations.map((animation) => (
        <motion.div
          key={animation.key}
          className={animation.finishDoorTransition ? `${s.openWindowProxy} ${s.doorFrame}` : s.openWindowProxy}
          onAnimationComplete={animation.finishDoorTransition}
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
