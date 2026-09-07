import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";

import { isMobilePointerMode } from "../../constants/responsive";
import { getTopbarHeight } from "../../constants/windowLayout";
import { Z_INDEX } from "../../constants/zIndex";
import { useFileSystem } from "../../store/useFileSystem";
import { getStageViewport } from "../../utils/stageViewport";
import { getUiScale, scaleUiValue } from "../../utils/uiScale";
import { Balloon } from "./Balloon";
import { getBalloonCopy } from "./balloonCopy";
import { BALLOON_GAP, BALLOON_MARGIN, type BeakId } from "./balloonMetrics";
import { placeBalloon } from "./placeBalloon";
import { useBalloonHelp } from "./useBalloonHelp";
import { useSettledHoverId } from "./useSettledHoverId";
import s from "./BalloonHelp.module.scss";

interface BalloonFrame {
  id: string;
  left: number;
  top: number;
  beak: BeakId;
}

export const BalloonHelp = memo(function BalloonHelp() {
  const enabled = useBalloonHelp((state) => state.enabled);
  const hoveredItemId = useBalloonHelp((state) => state.hoveredItemId);
  const items = useFileSystem((state) => state.items);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<BalloonFrame | null>(null);
  const targetId = useSettledHoverId(hoveredItemId);

  const copy = useMemo(() => {
    if (!targetId) return "";
    const item = items[targetId];
    return getBalloonCopy(targetId, item?.name ?? targetId);
  }, [items, targetId]);

  useLayoutEffect(() => {
    if (isMobilePointerMode() || !enabled || !targetId || !copy) {
      setFrame(null);
      return;
    }

    const update = () => {
      const node = document.querySelector<HTMLElement>(
        `[data-finder-item-id="${CSS.escape(targetId)}"]`,
      );
      const body = bodyRef.current;
      if (!node || !body) {
        setFrame(null);
        return;
      }

      const stage = getStageViewport();
      const placed = placeBalloon({
        target: node.getBoundingClientRect(),
        body: { width: body.offsetWidth, height: body.offsetHeight },
        viewport: {
          left: stage.left,
          top: stage.top,
          width: stage.width,
          height: stage.height,
          minTop: stage.top + getTopbarHeight() + 4,
          margin: scaleUiValue(BALLOON_MARGIN),
        },
        gap: scaleUiValue(BALLOON_GAP),
        scale: getUiScale(),
      });

      setFrame((previous) => {
        if (
          previous &&
          previous.id === targetId &&
          previous.left === placed.left &&
          previous.top === placed.top &&
          previous.beak === placed.beak
        ) {
          return previous;
        }
        return { id: targetId, ...placed };
      });
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [copy, enabled, targetId]);

  if (isMobilePointerMode() || !enabled || !copy) return null;

  const placed = frame?.id === targetId ? frame : null;

  return (
    <div
      className={s.host}
      data-beak={placed?.beak ?? "bottomLeft"}
      style={{
        left: placed?.left ?? -9999,
        top: placed?.top ?? -9999,
        visibility: placed ? "visible" : "hidden",
        zIndex: Z_INDEX.balloonHelp,
      }}
      role="tooltip"
    >
      <Balloon ref={bodyRef} beak={placed?.beak ?? "bottomLeft"}>
        {copy}
      </Balloon>
    </div>
  );
});
