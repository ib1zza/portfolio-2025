export const PUZZLE_SIZE = 4;
export const PUZZLE_TILE_COUNT = PUZZLE_SIZE * PUZZLE_SIZE;

export const SOLVED_TILES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0,
] as const;

export const inversionCount = (tiles: readonly number[]) => {
  const values = tiles.filter((tile) => tile !== 0);
  let inversions = 0;

  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) {
      if (values[i] > values[j]) inversions += 1;
    }
  }

  return inversions;
};

export const isSolved = (tiles: readonly number[]) =>
  tiles.every((tile, index) => tile === SOLVED_TILES[index]);

export const isSolvable = (tiles: readonly number[]) => {
  const blankRow = Math.floor(tiles.indexOf(0) / PUZZLE_SIZE);
  return (inversionCount(tiles) + blankRow) % 2 === 1;
};

const swap = (tiles: number[], a: number, b: number) => {
  const next = [...tiles];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};

export const createShuffledTiles = (random = Math.random) => {
  let tiles: number[] = [...SOLVED_TILES];
  let previousBlank = -1;

  for (let step = 0; step < 80; step += 1) {
    const blank = tiles.indexOf(0);
    const options = getNeighborIndexes(blank).filter(
      (index) => index !== previousBlank,
    );
    const next = options[Math.floor(random() * options.length)] ?? blank;
    tiles = swap(tiles, blank, next);
    previousBlank = blank;
  }

  if (isSolved(tiles)) {
    const blank = tiles.indexOf(0);
    const neighbor = blank % PUZZLE_SIZE === 0 ? blank + 1 : blank - 1;
    return swap(tiles, blank, neighbor);
  }

  return tiles;
};

export const getNeighborIndexes = (index: number) => {
  const column = index % PUZZLE_SIZE;
  const row = Math.floor(index / PUZZLE_SIZE);
  const neighbors: number[] = [];

  if (column > 0) neighbors.push(index - 1);
  if (column < PUZZLE_SIZE - 1) neighbors.push(index + 1);
  if (row > 0) neighbors.push(index - PUZZLE_SIZE);
  if (row < PUZZLE_SIZE - 1) neighbors.push(index + PUZZLE_SIZE);

  return neighbors;
};
