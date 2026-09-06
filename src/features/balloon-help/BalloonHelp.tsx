import { memo, useLayoutEffect, useMemo, useState } from "react";

import { getTopbarHeight } from "../../constants/windowLayout";
import { Z_INDEX } from "../../constants/zIndex";
import { useFileSystem } from "../../store/useFileSystem";
import { getBalloonCopy } from "./balloonCopy";
import { useBalloonHelp } from "./useBalloonHelp";
import s from "./BalloonHelp.module.scss";

const BALLOON_WIDTH = 180;
const BALLOON_GAP = 8;

export const BalloonHelp = memo(function BalloonHelp() {
  const enabled = useBalloonHelp((state) => state.enabled);
  const hoveredItemId = useBalloonHelp((state) => state.hoveredItemId);
  const activeItemId = useFileSystem((state) => state.activeItemId);
  const items = useFileSystem((state) => state.items);
  const [frame, setFrame] = useState<{
    id: string;
    left: number;
    top: number;
    tail: "up" | "down";
  } | null>(null);

  const targetId = hoveredItemId ?? activeItemId;

  const copy = useMemo(() => {
    if (!targetId) return "";
    const item = items[targetId];
    return getBalloonCopy(targetId, item?.name ?? targetId);
  }, [items, targetId]);

  useLayoutEffect(() => {
    if (!enabled || !targetId || !copy) {
      setFrame(null);
      return;
    }

    const node = document.querySelector<HTMLElement>(
      `[data-finder-item-id="${CSS.escape(targetId)}"]`,
    );
    if (!node) {
      setFrame(null);
      return;
    }

    const rect = node.getBoundingClientRect();
    const width = BALLOON_WIDTH;
    const estimatedHeight = 64;
    const topbar = getTopbarHeight();
    const centeredLeft = rect.left + rect.width / 2 - width / 2;
    const left = Math.min(
      window.innerWidth - width - 8,
      Math.max(8, centeredLeft),
    );
    const aboveTop = rect.top - estimatedHeight - BALLOON_GAP;
    const placeBelow = aboveTop < topbar + 4;
    const top = placeBelow
      ? rect.bottom + BALLOON_GAP
      : Math.max(topbar + 4, aboveTop);

    setFrame({
      id: targetId,
      left,
      top,
      tail: placeBelow ? "up" : "down",
    });
  }, [copy, enabled, targetId]);

  if (!enabled || !frame || !copy) return null;

  return (
    <div
      className={s.balloon}
      data-tail={frame.tail}
      style={{
        left: frame.left,
        top: frame.top,
        zIndex: Z_INDEX.balloonHelp,
      }}
      role="tooltip"
    >
      {copy}
    </div>
  );
});
