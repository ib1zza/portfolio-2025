import { forwardRef, memo } from "react";

import { BalloonBeak } from "./BalloonBeak";
import { BalloonCorners } from "./BalloonCorners";
import type { BeakId } from "./balloonMetrics";
import s from "./Balloon.module.scss";

const CORNER_CLASS: Record<
  "topLeft" | "topRight" | "bottomLeft" | "bottomRight",
  string
> = {
  topLeft: `${s.corner} ${s.cornerTopLeft}`,
  topRight: `${s.corner} ${s.cornerTopRight}`,
  bottomLeft: `${s.corner} ${s.cornerBottomLeft}`,
  bottomRight: `${s.corner} ${s.cornerBottomRight}`,
};

interface BalloonProps {
  beak: BeakId;
  children: string;
}

export const Balloon = memo(
  forwardRef<HTMLDivElement, BalloonProps>(function Balloon(
    { beak, children },
    ref,
  ) {
    return (
      <div className={s.wrap} data-beak={beak}>
        <div className={s.body} ref={ref}>
          <BalloonCorners className={(name) => CORNER_CLASS[name]} />
          <div className={s.edgeTop} />
          <div className={s.edgeRight} />
          <div className={s.edgeBottom} />
          <div className={s.edgeLeft} />
          <div className={s.fill} />
          <div className={s.content}>{children}</div>
          <BalloonBeak position={beak} className={s.beak} />
        </div>
      </div>
    );
  }),
);
