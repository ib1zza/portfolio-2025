export type BeakId =
  | "topLeft"
  | "topRight"
  | "bottomLeft"
  | "bottomRight"
  | "leftTop"
  | "leftBottom"
  | "rightTop"
  | "rightBottom";

export const BEAK_IDS: BeakId[] = [
  "bottomLeft",
  "bottomRight",
  "topLeft",
  "topRight",
  "leftTop",
  "leftBottom",
  "rightTop",
  "rightBottom",
];

/**
 * Figma 191:9091. Pads are how far the sprite sits outside the body.
 * Overlap is only the chrome edge (1px top/left, 2px bottom/right shadow),
 * so the beak outline does not cut into the white interior.
 */
export const BEAK_METRICS: Record<
  BeakId,
  {
    width: number;
    height: number;
    padTop: number;
    padRight: number;
    padBottom: number;
    padLeft: number;
  }
> = {
  topLeft: { width: 17, height: 18, padTop: 17, padRight: 0, padBottom: 0, padLeft: 0 },
  topRight: { width: 16, height: 17, padTop: 16, padRight: 0, padBottom: 0, padLeft: 0 },
  bottomLeft: { width: 18, height: 20, padTop: 0, padRight: 0, padBottom: 18, padLeft: 0 },
  bottomRight: { width: 17, height: 18, padTop: 0, padRight: 0, padBottom: 16, padLeft: 0 },
  leftTop: { width: 17, height: 16, padTop: 0, padRight: 0, padBottom: 0, padLeft: 16 },
  leftBottom: { width: 18, height: 17, padTop: 0, padRight: 0, padBottom: 0, padLeft: 17 },
  rightTop: { width: 19, height: 17, padTop: 0, padRight: 17, padBottom: 0, padLeft: 0 },
  rightBottom: { width: 20, height: 19, padTop: 0, padRight: 18, padBottom: 0, padLeft: 0 },
};

export const BALLOON_CORNER = 7;
export const BALLOON_MAX_WIDTH = 200;
export const BALLOON_GAP = 8;
export const BALLOON_MARGIN = 8;
