import type { FlipbookShow } from "./flipbookShow";

// Each row is a three-bit mask. Canvas fonts introduce grey edges in the 2D view.
const letters: Record<string, number[]> = {
  "0": [7, 5, 5, 5, 7], "1": [2, 6, 2, 2, 7], "2": [7, 1, 7, 4, 7],
  "3": [7, 1, 7, 1, 7], "4": [5, 5, 7, 1, 1], "5": [7, 4, 7, 1, 7],
  "6": [7, 4, 7, 5, 7], "7": [7, 1, 2, 2, 2], "8": [7, 5, 7, 5, 7],
  "9": [7, 5, 7, 1, 7], F: [7, 4, 6, 4, 4], P: [6, 5, 6, 4, 4],
  S: [7, 4, 7, 1, 7], N: [5, 7, 7, 7, 5], O: [7, 5, 5, 5, 7],
};

function stamp(c: CanvasRenderingContext2D, text: string, cx: number, y: number, size: number) {
  const left = cx - Math.floor((text.length * 4 - 1) * size / 2);
  for (let i = 0; i < text.length; i++) {
    letters[text[i]].forEach((bits, row) => {
      for (let col = 0; col < 3; col++) {
        if (bits & (4 >> col)) c.fillRect(left + (4 * i + col) * size, y + row * size, size, size);
      }
    });
  }
}

export function drawFlipbookFrame(c: CanvasRenderingContext2D, show: FlipbookShow, index: number) {
  c.fillStyle = "black";
  c.fillRect(0, 0, 512, 288);
  c.fillStyle = "white";
  c.fillRect(112, 0, 288, 288);
  for (const x of [6, 492]) {
    for (let y = 6; y < 288; y += 24) c.fillRect(x, y, 14, 12);
  }
  for (const x of [65, 447]) {
    c.fillRect(x - 34, 96, 68, 3);
    c.fillRect(x - 34, 189, 68, 3);
    for (const y of [50, 238]) {
      for (let i = -4; i <= 4; i++) {
        const r = [16, 8, 4, 2, 2][Math.abs(i)];
        c.fillRect(x - r, y + i * 4 - 2, r * 2, 4);
      }
    }
  }
  stamp(c, "NO", 65, 109, 4);
  stamp(c, "FPS", 447, 109, 4);
  stamp(c, String(index + 1).padStart(2, "0"), 65, 140, 8);
  stamp(c, String(show.fps), 447, 140, 8);
  c.fillStyle = "black";
  show.frames[index].forEach((ink, i) => {
    if (ink) c.fillRect(112 + (i % 32) * 9, Math.floor(i / 32) * 9, 9, 9);
  });
}
