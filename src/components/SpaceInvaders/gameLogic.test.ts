import { describe, expect, test } from "vitest";

import { ALIEN_COLS, ALIEN_ROWS } from "./constants";
import {
  countAliveAliens,
  getAlienStepDelay,
  getMarchSteps,
  isBottomAlien,
  nextAliveAlienIndex,
  wouldHitEdge,
} from "./gameLogic";
import type { Alien } from "./types";

const alien = (partial: Partial<Alien> & Pick<Alien, "col" | "row">): Alien => ({
  x: 40,
  y: 20,
  type: 0,
  alive: true,
  frame: 0,
  ...partial,
});

describe("space invaders march logic", () => {
  test("starts slow with a full rack and speeds up as aliens die", () => {
    const fullDelay = getAlienStepDelay(ALIEN_COLS * ALIEN_ROWS, 1);
    const lastDelay = getAlienStepDelay(1, 1);
    const fullSteps = getMarchSteps(ALIEN_COLS * ALIEN_ROWS, 1);
    const lastSteps = getMarchSteps(1, 1);

    expect(fullDelay).toBeGreaterThanOrEqual(lastDelay);
    expect(fullSteps).toBeGreaterThan(lastSteps);
    expect(lastSteps).toBe(1);
  });

  test("finds the next living alien and wraps the scan", () => {
    const aliens = [
      alien({ col: 0, row: 0, alive: false }),
      alien({ col: 1, row: 0 }),
      alien({ col: 2, row: 0, alive: false }),
    ];

    expect(nextAliveAlienIndex(aliens, 0)).toBe(1);
    expect(nextAliveAlienIndex(aliens, 2)).toBe(1);
    expect(countAliveAliens(aliens)).toBe(1);
  });

  test("treats only the lowest living alien in a column as the bomber", () => {
    const aliens = [
      alien({ col: 3, row: 1 }),
      alien({ col: 3, row: 3 }),
      alien({ col: 3, row: 4, alive: false }),
    ];

    expect(isBottomAlien(aliens[1]!, aliens)).toBe(true);
    expect(isBottomAlien(aliens[0]!, aliens)).toBe(false);
  });

  test("detects the formation edge", () => {
    expect(wouldHitEdge(alien({ col: 0, row: 0, x: 2 }), -1)).toBe(true);
    expect(wouldHitEdge(alien({ col: 0, row: 0, x: 80 }), 1)).toBe(false);
  });
});
