import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./puzzleSolve", () => ({
  applyPuzzleMove: (tiles: number[], index: number) => {
    const next = [...tiles];
    const blank = next.indexOf(0);
    [next[blank], next[index]] = [next[index], next[blank]];
    return next;
  },
  solvePuzzle: () => [15],
}));

vi.mock("./puzzleShuffle", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./puzzleShuffle")>();
  return {
    ...actual,
    createShuffledTiles: () => [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15,
    ],
  };
});

import { Puzzle } from "./Puzzle";

describe("Puzzle", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("plays autosolve one step at a time", () => {
    vi.useFakeTimers();
    render(<Puzzle />);

    const button = screen.getByRole("button", { name: "Autosolve" });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(screen.queryByRole("img", { name: "Happy Mac" })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(screen.queryByRole("img", { name: "Happy Mac" })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole("img", { name: "Happy Mac" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tile 15" })).not.toBeInTheDocument();
  });
});
