import { BEAK_METRICS, type BeakId } from "./balloonMetrics";

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Viewport {
  width: number;
  height: number;
  minTop: number;
  margin: number;
  /** Client-space origin of the stage (0 for full-window). */
  left?: number;
  top?: number;
}

export interface PlaceBalloonInput {
  target: Rect;
  body: Size;
  viewport: Viewport;
  gap: number;
  scale: number;
}

export interface PlaceBalloonResult {
  left: number;
  top: number;
  beak: BeakId;
}

type Side = "above" | "below" | "right" | "left";

const wrapSize = (body: Size, beak: BeakId, scale: number) => {
  const metrics = BEAK_METRICS[beak];
  return {
    width: body.width + (metrics.padLeft + metrics.padRight) * scale,
    height: body.height + (metrics.padTop + metrics.padBottom) * scale,
  };
};

const tipOffset = (body: Size, beak: BeakId, scale: number) => {
  const wrap = wrapSize(body, beak, scale);
  switch (beak) {
    case "topLeft":
    case "leftTop":
      return { x: 0, y: 0 };
    case "topRight":
    case "rightTop":
      return { x: wrap.width, y: 0 };
    case "bottomLeft":
    case "leftBottom":
      return { x: 0, y: wrap.height };
    case "rightBottom":
    case "bottomRight":
      return { x: wrap.width, y: wrap.height };
  }
};

const overflowAmount = (
  left: number,
  top: number,
  size: Size,
  viewport: Viewport,
) => {
  const originLeft = viewport.left ?? 0;
  const originTop = viewport.top ?? 0;
  const overflowLeft = Math.max(0, originLeft + viewport.margin - left);
  const overflowTop = Math.max(0, viewport.minTop - top);
  const overflowRight = Math.max(
    0,
    left + size.width - (originLeft + viewport.width - viewport.margin),
  );
  const overflowBottom = Math.max(
    0,
    top + size.height - (originTop + viewport.height - viewport.margin),
  );
  return overflowLeft + overflowTop + overflowRight + overflowBottom;
};

const clampPlacement = (
  left: number,
  top: number,
  size: Size,
  viewport: Viewport,
) => {
  const originLeft = viewport.left ?? 0;
  const originTop = viewport.top ?? 0;

  return {
    left: Math.min(
      Math.max(originLeft + viewport.margin, left),
      Math.max(
        originLeft + viewport.margin,
        originLeft + viewport.width - viewport.margin - size.width,
      ),
    ),
    top: Math.min(
      Math.max(viewport.minTop, top),
      Math.max(
        viewport.minTop,
        originTop + viewport.height - viewport.margin - size.height,
      ),
    ),
  };
};

const candidateOrigin = (
  beak: BeakId,
  target: Rect,
  body: Size,
  gap: number,
  scale: number,
) => {
  const size = wrapSize(body, beak, scale);
  const tip = tipOffset(body, beak, scale);
  const centerX = target.left + target.width / 2;
  const centerY = target.top + target.height / 2;

  const targetRight = target.left + target.width;
  const targetBottom = target.top + target.height;

  if (beak === "topLeft" || beak === "topRight") {
    return { left: centerX - tip.x, top: targetBottom + gap, size };
  }
  if (beak === "bottomLeft" || beak === "bottomRight") {
    return {
      left: centerX - tip.x,
      top: target.top - gap - size.height,
      size,
    };
  }
  if (beak === "leftTop" || beak === "leftBottom") {
    return { left: targetRight + gap, top: centerY - tip.y, size };
  }
  return {
    left: target.left - gap - size.width,
    top: centerY - tip.y,
    size,
  };
};

const beaksForSide = (
  side: Side,
  preferStart: boolean,
): [BeakId, BeakId] => {
  if (side === "above") {
    return preferStart
      ? ["bottomLeft", "bottomRight"]
      : ["bottomRight", "bottomLeft"];
  }
  if (side === "below") {
    return preferStart ? ["topLeft", "topRight"] : ["topRight", "topLeft"];
  }
  if (side === "right") {
    return preferStart ? ["leftTop", "leftBottom"] : ["leftBottom", "leftTop"];
  }
  return preferStart ? ["rightTop", "rightBottom"] : ["rightBottom", "rightTop"];
};

const pickSide = (
  rooms: Record<Side, number>,
): Side => {
  if (rooms.above >= 0) return "above";
  if (rooms.below >= 0) return "below";
  if (rooms.right >= 0) return "right";
  if (rooms.left >= 0) return "left";

  return (Object.entries(rooms) as [Side, number][]).reduce((best, next) =>
    next[1] > best[1] ? next : best,
  )[0];
};

const betterBeak = (
  first: BeakId,
  second: BeakId,
  target: Rect,
  body: Size,
  viewport: Viewport,
  gap: number,
  scale: number,
) => {
  const a = candidateOrigin(first, target, body, gap, scale);
  const b = candidateOrigin(second, target, body, gap, scale);
  const overflowA = overflowAmount(a.left, a.top, a.size, viewport);
  const overflowB = overflowAmount(b.left, b.top, b.size, viewport);
  return overflowB < overflowA ? second : first;
};

export const placeBalloon = ({
  target,
  body,
  viewport,
  gap,
  scale,
}: PlaceBalloonInput): PlaceBalloonResult => {
  const originLeft = viewport.left ?? 0;
  const originTop = viewport.top ?? 0;
  const targetRight = target.left + target.width;
  const targetBottom = target.top + target.height;
  const rooms: Record<Side, number> = {
    above:
      target.top -
      viewport.minTop -
      wrapSize(body, "bottomLeft", scale).height -
      gap,
    below:
      originTop +
      viewport.height -
      viewport.margin -
      targetBottom -
      gap -
      wrapSize(body, "topLeft", scale).height,
    right:
      originLeft +
      viewport.width -
      viewport.margin -
      targetRight -
      gap -
      wrapSize(body, "leftTop", scale).width,
    left:
      target.left -
      gap -
      (originLeft + viewport.margin) -
      wrapSize(body, "rightTop", scale).width,
  };

  const side = pickSide(rooms);
  const centerX = target.left + target.width / 2;
  const centerY = target.top + target.height / 2;
  const preferStart =
    side === "above" || side === "below"
      ? centerX <= originLeft + viewport.width / 2
      : centerY <= originTop + viewport.height / 2;
  const [primary, secondary] = beaksForSide(side, preferStart);
  const beak = betterBeak(
    primary,
    secondary,
    target,
    body,
    viewport,
    gap,
    scale,
  );

  const candidate = candidateOrigin(beak, target, body, gap, scale);
  const clamped = clampPlacement(
    candidate.left,
    candidate.top,
    candidate.size,
    viewport,
  );
  return { left: clamped.left, top: clamped.top, beak };
};
