import { SHIELD_HEIGHT, SHIELD_SCALE, SHIELD_SPRITE, SHIELD_WIDTH } from "./constants";

export const createShieldPixels = (): boolean[][] => {
  const sourceHeight = SHIELD_SPRITE.length;
  const sourceWidth = SHIELD_SPRITE[0]?.length ?? 0;
  const pixels: boolean[][] = [];

  for (let row = 0; row < sourceHeight * SHIELD_SCALE; row += 1) {
    const sourceRow = SHIELD_SPRITE[Math.floor(row / SHIELD_SCALE)] ?? "";
    pixels[row] = [];
    for (let col = 0; col < sourceWidth * SHIELD_SCALE; col += 1) {
      pixels[row][col] = sourceRow[Math.floor(col / SHIELD_SCALE)] === "#";
    }
  }

  return pixels;
};

export const damageShield = (
  pixels: boolean[][],
  canvas: HTMLCanvasElement | undefined,
  originX: number,
  originY: number,
  radius: number,
) => {
  const ctx = canvas?.getContext("2d") ?? null;
  const centerX = Math.floor(originX);
  const centerY = Math.floor(originY);
  const radiusSquared = radius * radius;
  let hit = false;

  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      if (dx * dx + dy * dy > radiusSquared) continue;

      const px = centerX + dx;
      const py = centerY + dy;
      if (py < 0 || py >= SHIELD_HEIGHT || px < 0 || px >= SHIELD_WIDTH) continue;
      if (!pixels[py]?.[px]) continue;

      pixels[py][px] = false;
      ctx?.clearRect(px, py, 1, 1);
      hit = true;
    }
  }

  return hit;
};

export const findShieldHit = (
  pixels: boolean[][],
  localLeft: number,
  localTop: number,
  width: number,
  height: number,
) => {
  const left = Math.floor(localLeft);
  const top = Math.floor(localTop);

  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      if (y < 0 || y >= SHIELD_HEIGHT || x < 0 || x >= SHIELD_WIDTH) continue;
      if (pixels[y]?.[x]) return { x, y };
    }
  }

  return null;
};
