import { describe, expect, it } from "vitest";

import { applyPuzzleMove, solvePuzzle } from "./puzzleSolve";
import {
  createShuffledTiles,
  isSolved,
  SOLVED_TILES,
} from "./puzzleShuffle";

const play = (tiles: readonly number[], moves: readonly number[]) =>
  moves.reduce((board, index) => applyPuzzleMove(board, index), [...tiles]);

describe("solvePuzzle", () => {
  it("returns no moves for a solved board", () => {
    expect(solvePuzzle(SOLVED_TILES)).toEqual([]);
  });

  it("returns no moves for the classic unsolvable 14-15 swap", () => {
    expect(
      solvePuzzle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0]),
    ).toEqual([]);
  });

  it("solves a one-move board", () => {
    const almost = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];
    const moves = solvePuzzle(almost);
    expect(moves).toEqual([15]);
    expect(isSolved(play(almost, moves))).toBe(true);
  });

  it("solves a mid-length walk from solved", () => {
    const tiles = [
      1, 2, 3, 4, 5, 6, 0, 8, 9, 10, 7, 11, 13, 14, 15, 12,
    ];
    const moves = solvePuzzle(tiles);
    expect(moves.length).toBeGreaterThan(0);
    expect(isSolved(play(tiles, moves))).toBe(true);
  });

  it("solves shuffled boards", () => {
    let seed = 1;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 3; i += 1) {
      const tiles = createShuffledTiles(random);
      const solved = play(tiles, solvePuzzle(tiles));
      expect(isSolved(solved)).toBe(true);
    }
  });
});
