import { GRID_SIZE } from "./constants";
import { createBlankPixels, getLineIndexes } from "./helpers";

export function bloomFrames() {
  return [10, 8, 6, 4, 3, 5, 7, 9].map((radius, phase) => {
    const pixels = createBlankPixels();
    const index = (x: number, y: number) => y * GRID_SIZE + x;
    const turn = phase * Math.PI / 4;
    const cx = 15 + Math.round(2 * Math.sin(turn));
    const cy = 21 - radius;

    for (const x of [15, 16]) {
      for (const i of getLineIndexes(index(x, 30), index(cx + x - 15, cy))) {
        pixels[i] = true;
      }
    }
    const leaves = [
      "#####...........#####",
      ".######.......######.",
      "..##..##.....##..##..",
      "...###.##...##.###...",
      ".....#####.#####.....",
      "........###.#........",
      ".........###.........",
    ];
    leaves.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "#") pixels[index(x + 5, y + 22)] = true;
      });
    });

    // Rotate the petal tips between poses so the closing half has its own silhouette.
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const d = Math.hypot(x, y);
        const angle = Math.atan2(y, x) - turn / 4;
        const spoke = Math.round(angle * 4 / Math.PI) * Math.PI / 4;
        const along = d * Math.cos(angle - spoke) - radius * 0.6;
        const across = d * Math.sin(angle - spoke);
        const petal = Math.hypot(along, across * 1.55);
        const core = Math.max(1.5, radius * 0.34);
        if (petal > radius * 0.43 && d > core) continue;
        pixels[index(cx + x, cy + y)] = d <= core
          ? d > core - 1.1 || (x + y) % 2 === 0
          : petal >= radius * 0.43 - 1.55;
      }
    }
    if (radius >= 7) {
      for (const [x, y] of [[3, 10], [28, 4], [27, 16]]) {
        const top = y + (10 - radius);
        pixels[index(x, top)] = true;
        if (radius !== 9) continue;
        for (const delta of [1, -1, GRID_SIZE, -GRID_SIZE]) {
          pixels[index(x, top) + delta] = true;
        }
      }
    }
    return pixels;
  });
}
