import { edge, type Scenery } from "./scene";
import { printmaker, type Press } from "./quayArt";

function night({ dot, rect, oval, line, polygon }: Press) {
  for (let y = 0; y < 246; y++) {
    for (let x = 0; x < edge; x++) {
      const radius = Math.hypot(x - 296, y - 126);
      const haze = Math.max(0, 1 - (radius - 88) / 58) ** 2;
      dot(x, y, 1 - Math.max(haze * 0.75, (y / 221) ** 3));
    }
  }
  oval(296, 126, 88, 88, 0);

  for (const [x, y, size] of [
    [27, 38, 5], [103, 26, 2], [154, 57, 8], [214, 21, 3], [392, 43, 4], [469, 26, 7],
    [73, 62, 2], [192, 88, 2], [442, 93, 3], [18, 123, 2], [414, 121, 6], [488, 81, 2],
  ]) {
    rect(x - size, y, size * 2 + 2, 2, 0);
    rect(x, y - size, 2, size * 2 + 2, 0);
    if (size > 4) rect(x - 1, y - 1, 4, 4, 0);
  }

  polygon([0, 76, 25, 77, 62, 85, 100, 87, 192, 107, 67, 93, 0, 92], 0.5);
  polygon([0, 87, 87, 92, 48, 94, 146, 104, 0, 99]);
  polygon([512, 38, 495, 40, 440, 62, 406, 68, 358, 86, 512, 55], 0.5);
  polygon([512, 49, 420, 73, 466, 67, 379, 89, 512, 62]);
  polygon([512, 111, 474, 122, 412, 128, 394, 135, 312, 145, 512, 140], 0.25);
  polygon([512, 136, 378, 144, 442, 146, 346, 153, 512, 151], 0.75);
  polygon([0, 135, 70, 139, 116, 150, 152, 151, 238, 166, 0, 155], 0.25);
  polygon([0, 145, 166, 159, 36, 155, 110, 169, 0, 165], 0.875);
  line(0, 72, 131, 93, 1, 0);
  line(90, 92, 146, 98, 1, 0);
  line(451, 61, 511, 44, 1, 0);
  line(428, 68, 491, 50, 1, 0);
  line(386, 134, 511, 116, 1, 0);
  line(0, 123, 108, 144, 1, 0);

  for (let y = 81; y < 202; y++) {
    for (let x = 6; x < 128; x++) {
      const d = Math.hypot(x - 66, y - 142);
      if (d < 60) dot(x, y, (d / 60) ** 2 * 0.75);
    }
  }
  for (const side of [-1, 1]) {
    for (const tilt of [-52, -24, 0, 24, 52]) {
      const dx = (tilt === 0 ? 58 : 46) * side;
      line(66 + dx, 148 + tilt, 66, 148, 2, 0);
    }
  }

  for (const [x, y, s] of [[304, 92, 2], [338, 113, 1], [302, 119, 1]]) {
    polygon([
      x - 12 * s, y - 5 * s, x - 4 * s, y - 4 * s, x, y,
      x + 5 * s, y - 7 * s, x + 12 * s, y - 9 * s, x + 6 * s, y - 5 * s,
      x + s, y + 3 * s, x - 2 * s, y + 2 * s, x - 5 * s, y - 2 * s,
    ]);
  }
}

function fortress({ rect, line, oval, polygon }: Press) {
  for (let x = -8; x < edge; x += 24) {
    const roof = 188 + (x * 7) % 17;
    rect(x, roof, 24, 242 - roof);
    rect(x + 4, roof - 5, 3, 6);
    polygon([x, roof, x + 5, roof - 4, x + 18, roof - 4, x + 24, roof]);
    rect(x, roof + 2, 23, 1, 0);
    for (let i = 3; i < 24; i += 5) rect(x + i, roof + 6, 2, 4, 0);
  }

  const x = 263;
  line(x, 58, x, 130, 2);
  line(x - 4, 62, x + 4, 62, 2);
  polygon([x - 2, 69, x - 15, 59, x - 13, 66, x - 7, 68, x - 11, 68, x - 5, 74, x + 2, 71]);
  oval(x, 74, 3, 3);
  polygon([x, 74, x - 4, 124, x - 9, 134, x + 10, 134, x + 5, 124]);
  oval(x, 138, 8, 8);
  rect(x - 7, 139, 15, 60);
  oval(x, 163, 13, 12);
  rect(x - 12, 164, 25, 46);
  polygon([x - 25, 207, x - 13, 185, x + 14, 185, x + 26, 207]);
  for (const [y, w] of [[131, 9], [144, 10], [154, 11], [165, 15], [184, 16], [203, 24]]) {
    rect(x - w, y, w * 2 + 1, 3);
    rect(x - w + 3, y + 3, w + 3, 1, 0);
  }
  oval(x, 176, 6, 6, 0);
  line(x, 172, x, 176, 2);
  line(x, 176, x + 3, 178, 2);
  for (const i of [-4, 2]) rect(x + i, 149, 3, 5, 0);
  for (const i of [-10, -3, 4]) rect(x + i, 191, 3, 10, 0);
  line(x + 2, 116, x + 3, 127, 1, 0);
  line(x + 6, 134, x + 6, 140, 2, 0);
  line(x + 10, 167, x + 10, 182, 2, 0);

  for (const [cx, cy, r] of [[225, 201, 12], [309, 194, 17], [459, 185, 16], [29, 180, 13]]) {
    rect(cx - r, cy, r * 2, 222 - cy);
    rect(cx - r - 3, cy - 1, r * 2 + 7, 4);
    oval(cx, cy, r, r);
    rect(cx - 3, cy - r - 6, 7, 9);
    line(cx, cy - r - 14, cx, cy - r - 5, 2);
    line(cx - 3, cy - r - 11, cx + 3, cy - r - 11, 2);
    rect(cx - r, cy + 3, r * 2, 1, 0);
    for (const side of [-1, 1]) {
      line(cx + side * 4, cy - r + 3, cx + side * 8, cy - 3, 1, 0);
    }
    for (let i = -r + 3; i < r - 2; i += 5) rect(cx + i, cy + 6, 2, 7, 0);
  }
  rect(0, 210, edge, 41);
  rect(0, 214, edge, 2, 0);
  for (let i = 2; i < edge; i += 13) {
    rect(i, 221, 3, 5, 0);
    if (i % 3) rect(i + 2, 231, 6, 2, 0.5);
  }
  rect(0, 239, edge, 1, 0);
  rect(245, 220, 36, 23);
  polygon([238, 222, 263, 211, 288, 222], 0);
  polygon([245, 220, 263, 214, 281, 220]);
  oval(263, 236, 8, 10, 0);
  rect(255, 236, 17, 7, 0);
  oval(263, 237, 6, 8);
  rect(257, 237, 13, 7);
  for (const i of [244, 249, 275, 280]) rect(i, 224, 2, 17, 0);
}

function bridge({ rect, line, oval, polygon }: Press) {
  for (const direction of [1, -1]) {
    const x = (n: number) => 273 + direction * (n - 273);
    rect(direction === 1 ? 0 : x(153), 204, 153, 18, 0);
    rect(direction === 1 ? 0 : x(153), 207, 153, 13);
    for (let i = 0; i < 153; i += 12) {
      line(x(i), 210, x(i + 5), 216, 2, 0);
      line(x(i + 5), 216, x(i + 10), 210, 2, 0);
    }
    for (let i = 0; i < 153; i += 48) {
      rect(x(i) - 1, 187, 2, 21);
      oval(x(i), 186, 4, 4);
      oval(x(i), 186, 2, 2, 0);
    }
    polygon([x(112), 217, x(132), 209, x(166), 209, x(186), 218,
      x(172), 226, x(180), 249, x(115), 249, x(122), 227]);
    line(x(112), 219, x(183), 219, 2, 0);
    for (let i = 0; i < 4; i++) line(x(123 - i * 2), 227 + i * 5, x(145), 227 + i * 5, 2, 0.5);

    line(x(144), 211, x(204), 107, 9, 0);
    polygon([x(143), 208, x(203), 104, x(215), 111, x(165), 219, x(143), 219]);
    for (let i = 0; i < 7; i++) {
      const y = 113 + 14 * i;
      const left = 205 - i * 8;
      const right = 210 - i * 7;
      line(x(left), y, x(right - 3), y + 6, 2, 0);
      line(x(right - 3), y + 6, x(left - 6), y + 10, 2, 0);
      line(x(left - 6), y - 7, x(left - 13), y - 11, 2);
    }
    line(x(194), 101, x(133), 206, 2);
    line(x(216), 113, x(169), 211, 2, 0);
    oval(x(203), 106, 4, 4);
    oval(x(203), 106, 2, 2, 0);
  }
}

function river({ rect, line, polygon }: Press) {
  let seed = 92;
  const random = (max: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed * max / 2147483647);
  };
  rect(0, 245, edge, 81);
  for (let y = 246; y < 326; y += 3) {
    const depth = y - 246;
    for (let x = -10; x < edge; x += 7 + random(24)) {
      const reflection = Math.abs(x - 279) < 31 + depth * 0.45 + random(37);
      const light = reflection || (x % 57 < 8 && depth < 40);
      if (light || random(3) === 0) rect(x, y, (light ? 8 : 1) + random(8 + depth / 5), 1 + random(3), 0);
    }
  }
  polygon([92, 283, 224, 283, 244, 276, 229, 294, 102, 294], 0);
  polygon([96, 285, 228, 285, 240, 280, 228, 292, 105, 292]);
  rect(112, 273, 100, 10, 0);
  rect(140, 265, 55, 10, 0);
  rect(137, 267, 61, 2);
  rect(109, 274, 106, 2);
  for (let i = 115; i < 211; i += 9) rect(i, 277, 6, 4);
  for (let i = 143; i < 195; i += 9) rect(i, 270, 7, 3);
  for (let i = 180; i < 230; i += 8) rect(i, 287, 3, 2, 0);
  line(168, 265, 168, 253, 2, 0);
  polygon([168, 253, 154, 253, 168, 258], 0);
  for (let i = 0; i < 16; i++) rect(18 + random(85), 288 + random(8), random(23), 1, 0);
}

/** Shift each three-row reflection on a fresh copy of the still image. */
export function ripple(background: Uint8Array, phase: number): void {
  const turn = phase * Math.PI * 2;
  for (let y = 252; y < 324; y += 3) {
    const depth = (y - 252) / 72;
    const angle = depth * 32;
    const swell = Math.sin(angle - turn * 2) - Math.sin(angle);
    const drift = Math.cos(angle * 0.3 + turn) - Math.cos(angle * 0.3);
    const shift = (2 + 1.5 * depth) * swell + drift;
    if (Math.abs(shift) < 0.5) continue;

    // Work against the current so every read still sees the original pixel.
    for (let i = 0; i < 96; i++) {
      const x = shift > 0 ? 343 - i : 248 + i;
      const taper = Math.min(1, i / 16, (95 - i) / 16);
      const dx = Math.round(shift * taper);
      for (let row = y; row < y + 3; row++) {
        const index = row * edge + x;
        background[index] = background[index - dx];
      }
    }
  }
}

function paving({ rect, line, polygon }: Press) {
  rect(0, 326, edge, 186, 0);
  rect(0, 330, edge, 4);
  rect(0, 334, edge, 10, 0.5);
  rect(0, 344, edge, 2);
  for (let x = -30; x < edge; x += 84) {
    rect(x, 330, 2, 14);
    line(x, 330, x + (256 - x) / 20, 326, 2);
    line(x, 346, x * 1.14 - 38, 363, 1);
  }
  for (const [x, y, w] of [
    [0, 363, 129], [179, 363, 295], [25, 397, 131], [316, 397, 211],
    [0, 428, 258], [327, 428, 91], [110, 455, 205],
  ]) {
    rect(x, y, w, 1);
    rect(x, y + 3, Math.round(w / 3), 2, 0.25);
    line(x + w, y, x + w + (x + w - 256) / 4, y + 16, 2, 0.5);
  }
  for (let i = 0; i < 63; i++) {
    const x = (i * 193) % edge;
    const y = 347 + (i * (i + 11)) % 113;
    rect(x, y, 2 + i % 9, 1 + i % 2, 0.5);
  }
  rect(0, 461, edge, 51);
  rect(0, 463, edge, 2, 0);
  for (let i = 0; i < 2; i++) {
    const width = 78 + i * 16;
    for (let x = -35 - i * 42; x < edge; x += width) {
      const y = 468 + i * 21;
      const dx = Math.round((x - 256) / 10);
      polygon([x, y, x + width - 4, y, x + width + dx, y + 14, x + dx, y + 14], 0.5);
      rect(x + 3, y, width - 12, 2, 0);
      polygon([x, y + 8, x + width + dx, y + 4, x + width + dx, y + 16, x + dx, y + 16], 0.875);
      rect(x + dx + 6, y + 12, width - 20, 2);
    }
  }
  polygon([49, 441, 95, 445, -28, 504, -28, 475]);
  polygon([394, 445, 474, 445, 542, 478, 515, 504]);
  for (const [x, y, w] of [
    [96, 434, 72], [122, 438, 91], [87, 441, 64], [106, 444, 21], [132, 444, 8],
    [345, 451, 87], [327, 448, 32], [278, 454, 126], [486, 439, 32],
  ]) rect(x, y, w, 2);
}

function gaslight({ rect, line, oval, polygon }: Press) {
  const x = 66;
  oval(x, 444, 26, 6);
  for (const [y, width, height] of [
    [174, 5, 185], [183, 9, 6], [195, 8, 4], [299, 7, 24],
    [323, 9, 6], [331, 12, 4], [349, 13, 74], [418, 17, 7], [428, 21, 16],
  ]) rect(x - width, y, width * 2 + 1, height);
  oval(x, 344, 14, 14);
  oval(x, 426, 20, 7);
  rect(x + 6, 200, 2, 99, 0);
  rect(x - 7, 200, 2, 99, 0);
  rect(x + 8, 299, 2, 24, 0);
  rect(x - 9, 299, 2, 24, 0);
  rect(x + 2, 201, 2, 93, 0);
  for (const i of [-8, 3, 9]) rect(x + i, 355, 2, 57, 0);
  for (const y of [185, 302, 327, 348, 419, 431, 442]) rect(x - 6, y, 13, 2, 0);
  rect(x + 2, 310, 2, 12, 0);
  polygon([x - 16, 184, x - 26, 118, x + 27, 118, x + 17, 184]);
  polygon([x - 12, 177, x - 21, 125, x + 22, 125, x + 13, 177], 0);
  for (const side of [-1, 1]) {
    line(x + side * 11, 125, x + side * 6, 177, 2);
    line(x + side * 16, 165, x + side * 25, 151, 3);
    line(x + side * 14, 165, x, 196, 4);
    oval(x + side * 24, 150, 4, 4);
  }
  polygon([x - 31, 119, x - 5, 103, x, 91, x + 5, 103, x + 32, 119]);
  rect(x - 31, 118, 63, 5);
  line(x + 4, 105, x + 21, 116, 2, 0);
  rect(x - 27, 119, 55, 1, 0);
  oval(x, 96, 6, 6);
  line(x, 86, x, 94, 3);
}

function billpost({ rect, line, oval, polygon }: Press) {
  oval(433, 445, 45, 9);
  rect(389, 435, 89, 11);
  rect(395, 307, 77, 132);
  oval(433, 310, 44, 9);
  oval(433, 303, 42, 16, 0);
  oval(433, 305, 41, 15);
  oval(433, 289, 8, 8, 0);
  oval(433, 289, 6, 6);
  polygon([402, 303, 411, 296, 429, 294, 421, 300], 0);
  line(456, 296, 464, 302, 2, 0);
  rect(401, 320, 65, 110, 0.5);
  rect(404, 320, 52, 110, 0);
  polygon([406, 332, 450, 324, 464, 400, 420, 409]);
  oval(433, 354, 17, 17, 0);
  polygon([424, 383, 422, 350, 432, 358, 441, 348, 442, 374, 454, 390, 416, 398]);
  rect(426, 363, 4, 2, 0);
  rect(435, 362, 4, 2, 0);
  line(427, 373, 441, 371, 2, 0);
  line(428, 374, 437, 376, 2, 0);
  const jazz = [
    "111101110111101111",
    "001001010000100001",
    "001001110001000010",
    "101001010010000100",
    "111001010111101111",
  ];
  jazz.forEach((row, y) => {
    [...row].forEach((value, x) => {
      if (value === "1") rect(421 + x * 2, 386 + y * 3 - Math.floor(x / 2), 2, 3, 0);
    });
  });
  for (let x = 406; x <= 451; x += 8) {
    rect(x, 414, 2, 16);
    if (x !== 422 && x !== 446) rect(x - 2, 414, 6, 10);
  }
  for (const y of [308, 314, 434, 440, 446]) {
    rect(409, y, 44, 2, 0);
    rect(399, y - 2, 10, 2, 0);
    rect(453, y - 2, 10, 2, 0);
  }
}

export function quay(): Scenery {
  const background = new Uint8Array(edge * edge);
  const mask = new Uint8Array(background.length);
  const view = printmaker(background);
  night(view);
  fortress(view);
  bridge(view);
  river(view);
  paving(view);
  const foreground = printmaker(background, mask);
  gaslight(foreground);
  billpost(foreground);
  return { background, mask, path: [{ x: -35, y: 410 }, { x: 547, y: 410 }] };
}
