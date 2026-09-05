import {
  ALIEN_COLS,
  ALIEN_HEIGHT,
  ALIEN_ROWS,
  ALIEN_WIDTH,
  CANVAS_WIDTH,
} from "./constants";
import type { Alien } from "./types";

export const TICK_MS = 1000 / 60;
export const ALIEN_STEP = 4;
export const ALIEN_DROP = 8;
export const MAX_BOMBS = 3;
export const PLAYER_FIRE_COOLDOWN = 14;
export const EDGE_PADDING = 4;

export const getAlienStepDelay = (aliveCount: number, level: number) => {
  const total = ALIEN_COLS * ALIEN_ROWS;
  const t = Math.max(0, (aliveCount - 1) / Math.max(1, total - 1));
  const levelBias = Math.floor(Math.max(0, level - 1) / 2);

  return Math.max(1, Math.round(1 + t) - levelBias);
};

export const getMarchSteps = (aliveCount: number, level: number) => {
  if (aliveCount <= 0) return 0;

  const total = ALIEN_COLS * ALIEN_ROWS;
  const t = Math.max(0, (aliveCount - 1) / Math.max(1, total - 1));
  const cycleFrames = Math.max(
    10,
    Math.round(14 + t * 8) - Math.floor(Math.max(0, level - 1) / 2),
  );

  return Math.max(1, Math.round(aliveCount / cycleFrames));
};

export const wouldHitEdge = (alien: Alien, direction: number) =>
  (direction === 1 && alien.x + ALIEN_WIDTH >= CANVAS_WIDTH - EDGE_PADDING) ||
  (direction === -1 && alien.x <= EDGE_PADDING);

export const isBottomAlien = (alien: Alien, aliens: Alien[]) =>
  !aliens.some(
    (other) =>
      other.alive && other.col === alien.col && other.row > alien.row,
  );

export const nextAliveAlienIndex = (aliens: Alien[], startIndex: number) => {
  if (aliens.length === 0) return -1;

  for (let offset = 0; offset < aliens.length; offset += 1) {
    const index = (startIndex + offset) % aliens.length;
    if (aliens[index]?.alive) return index;
  }

  return -1;
};

export const countAliveAliens = (aliens: Alien[]) =>
  aliens.reduce((count, alien) => count + (alien.alive ? 1 : 0), 0);

export const dropAliens = (aliens: Alien[], playerY: number) => {
  let reachedBottom = false;

  for (const alien of aliens) {
    if (!alien.alive) continue;
    alien.y += ALIEN_DROP;
    if (alien.y + ALIEN_HEIGHT >= playerY) {
      reachedBottom = true;
    }
  }

  return reachedBottom;
};
