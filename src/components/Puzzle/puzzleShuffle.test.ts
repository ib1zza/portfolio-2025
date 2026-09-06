import { describe, expect, it } from "vitest";

import {
  createShuffledTiles,
  inversionCount,
  isSolvable,
  isSolved,
  SOLVED_TILES,
} from "./puzzleShuffle";

describe("puzzleShuffle", () => {
  it("treats the identity board as solved and solvable", () => {
    expect(isSolved(SOLVED_TILES)).toBe(true);
    expect(isSolvable(SOLVED_TILES)).toBe(true);
    expect(inversionCount(SOLVED_TILES)).toBe(0);
  });

  it("rejects the classic 14-15 swap", () => {
    const unsolvable = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0];
    expect(isSolvable(unsolvable)).toBe(false);
  });

  it("always returns a solvable unsolved board", () => {
    for (let i = 0; i < 40; i += 1) {
      const tiles = createShuffledTiles();
      expect(isSolvable(tiles)).toBe(true);
      expect(isSolved(tiles)).toBe(false);
      expect(tiles).toHaveLength(16);
      expect([...tiles].sort((a, b) => a - b)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      ]);
    }
  });
});
