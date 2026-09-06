import {
  getNeighborIndexes,
  isSolvable,
  isSolved,
  PUZZLE_TILE_COUNT,
} from "./puzzleShuffle";

const FOUND = -1;
const IDA_NODE_LIMIT = 250_000;
const ASTAR_NODE_LIMIT = 200_000;
const NEIGHBORS: readonly (readonly number[])[] = Array.from(
  { length: PUZZLE_TILE_COUNT },
  (_, index) => getNeighborIndexes(index),
);

const TILE_MANHATTAN = new Int8Array(16 * 16);

for (let tile = 1; tile <= 15; tile += 1) {
  const goal = tile - 1;
  const goalColumn = goal & 3;
  const goalRow = goal >> 2;

  for (let index = 0; index < 16; index += 1) {
    TILE_MANHATTAN[(tile << 4) | index] =
      Math.abs((index & 3) - goalColumn) + Math.abs((index >> 2) - goalRow);
  }
}

const manhattanDistance = (tiles: ArrayLike<number>) => {
  let distance = 0;

  for (let index = 0; index < tiles.length; index += 1) {
    const tile = tiles[index];
    if (tile === 0) continue;
    distance += TILE_MANHATTAN[(tile << 4) | index];
  }

  return distance;
};

const packBoard = (tiles: ArrayLike<number>) => {
  let key = 0n;

  for (let index = 0; index < 16; index += 1) {
    key |= BigInt(tiles[index]) << BigInt(index << 2);
  }

  return key;
};

const swapInPlace = (tiles: number[], left: number, right: number) => {
  const value = tiles[left];
  tiles[left] = tiles[right];
  tiles[right] = value;
};

export const applyPuzzleMove = (
  tiles: readonly number[],
  index: number,
): number[] => {
  const next = [...tiles];
  const blank = next.indexOf(0);
  if (!NEIGHBORS[blank]?.includes(index)) return next;
  swapInPlace(next, blank, index);
  return next;
};

const reconstructPath = (
  cameFrom: Map<bigint, { previous: bigint; move: number }>,
  end: bigint,
) => {
  const path: number[] = [];
  let current = end;

  while (cameFrom.has(current)) {
    const step = cameFrom.get(current);
    if (!step) break;
    path.push(step.move);
    current = step.previous;
  }

  path.reverse();
  return path;
};

const solveWithWeightedAStar = (
  tiles: readonly number[],
  weight: number,
): number[] | null => {
  type Node = {
    board: number[];
    blank: number;
    g: number;
    f: number;
    key: bigint;
  };

  const start = [...tiles];
  const startKey = packBoard(start);
  const startBlank = start.indexOf(0);
  const heap: Node[] = [
    {
      board: start,
      blank: startBlank,
      g: 0,
      f: weight * manhattanDistance(start),
      key: startKey,
    },
  ];
  const cameFrom = new Map<bigint, { previous: bigint; move: number }>();
  const bestG = new Map<bigint, number>([[startKey, 0]]);

  const siftUp = (index: number) => {
    let current = index;
    while (current > 0) {
      const parent = (current - 1) >> 1;
      if (heap[current].f >= heap[parent].f) break;
      const swap = heap[current];
      heap[current] = heap[parent];
      heap[parent] = swap;
      current = parent;
    }
  };

  const siftDown = (index: number) => {
    let current = index;
    while (true) {
      const left = current * 2 + 1;
      const right = left + 1;
      let smallest = current;
      if (left < heap.length && heap[left].f < heap[smallest].f) smallest = left;
      if (right < heap.length && heap[right].f < heap[smallest].f) {
        smallest = right;
      }
      if (smallest === current) break;
      const swap = heap[current];
      heap[current] = heap[smallest];
      heap[smallest] = swap;
      current = smallest;
    }
  };

  let expanded = 0;

  while (heap.length > 0 && expanded < ASTAR_NODE_LIMIT) {
    const node = heap[0];
    const last = heap.pop();
    if (!last) break;
    if (heap.length > 0) {
      heap[0] = last;
      siftDown(0);
    }

    if (node.g !== bestG.get(node.key)) continue;
    expanded += 1;

    if (manhattanDistance(node.board) === 0) {
      return reconstructPath(cameFrom, node.key);
    }

    for (const neighbor of NEIGHBORS[node.blank]) {
      const board = node.board.slice();
      const tile = board[neighbor];
      board[node.blank] = tile;
      board[neighbor] = 0;

      const key = packBoard(board);
      const g = node.g + 1;
      const previousG = bestG.get(key);
      if (previousG !== undefined && g >= previousG) continue;

      bestG.set(key, g);
      cameFrom.set(key, { previous: node.key, move: neighbor });
      heap.push({
        board,
        blank: neighbor,
        g,
        f: g + weight * manhattanDistance(board),
        key,
      });
      siftUp(heap.length - 1);
    }
  }

  return null;
};

const solveWithIdaStar = (tiles: readonly number[]): number[] | null => {
  const board = [...tiles];
  const path: number[] = [];
  let nodes = 0;
  let bound = manhattanDistance(board);

  const search = (
    depth: number,
    blank: number,
    previousBlank: number,
    estimate: number,
  ): number => {
    const cost = depth + estimate;
    if (cost > bound) return cost;
    if (estimate === 0) return FOUND;
    if (nodes >= IDA_NODE_LIMIT) return Infinity;

    let nextBound = Infinity;

    for (const neighbor of NEIGHBORS[blank]) {
      if (neighbor === previousBlank) continue;

      const tile = board[neighbor];
      const nextEstimate =
        estimate -
        TILE_MANHATTAN[(tile << 4) | neighbor] +
        TILE_MANHATTAN[(tile << 4) | blank];

      swapInPlace(board, blank, neighbor);
      path.push(neighbor);
      nodes += 1;
      const result = search(depth + 1, neighbor, blank, nextEstimate);
      if (result === FOUND) return FOUND;
      if (result < nextBound) nextBound = result;
      path.pop();
      swapInPlace(board, blank, neighbor);
    }

    return nextBound;
  };

  for (let iteration = 0; iteration < 64; iteration += 1) {
    const result = search(0, board.indexOf(0), -1, manhattanDistance(board));
    if (result === FOUND) return path;
    if (!Number.isFinite(result)) return null;
    bound = result;
  }

  return null;
};

export const solvePuzzle = (tiles: readonly number[]): number[] => {
  if (tiles.length !== PUZZLE_TILE_COUNT || isSolved(tiles)) return [];
  if (!isSolvable(tiles)) return [];

  return (
    solveWithIdaStar(tiles) ??
    solveWithWeightedAStar(tiles, 2) ??
    solveWithWeightedAStar(tiles, 5) ??
    []
  );
};
