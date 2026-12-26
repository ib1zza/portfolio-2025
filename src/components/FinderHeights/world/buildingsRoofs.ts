import type { Architecture } from "./buildingsMesh";
import {
  Roof,
  ink,
  paper,
  shade,
  pi,
  sides,
  chamfer,
  prism,
} from "./buildingsRoofsGeometry";
import { painter, cinema, factory } from "./buildingsRoofsTowers";
import { printer, macintosh, observatory } from "./buildingsRoofsDevices";

function library(a: Architecture) {
  const b = new Roof(a, 3);
  function book(
    left: number,
    back: number,
    right: number,
    front: number,
    bottom: number,
    top: number,
    reverse: boolean,
  ) {
    const c = reverse ? paper : ink,
      detail = reverse ? ink : paper;
    const mid = (top + bottom) / 2;
    b.block(left + 1, back + 1, right - 1, front - 1, bottom + 2, top - 2);
    b.block(left, back, right, front, bottom, bottom + 2, c);
    b.block(left, back, right, front, top - 2, top, c);
    b.block(left, front - 2, right, front, bottom + 2, top - 2, c);
    for (const x of [left + 4, left + 8, right - 8, right - 4])
      b.box(x, mid, front + 0.15, 1, top - bottom - 2, 0.4, detail);
    b.face(
      [
        [left + 15, mid],
        [left + 20, top - 5],
        [left + 25, mid],
        [left + 20, bottom + 5],
      ],
      front + 0.2,
      0.5,
      detail,
    );
    for (let y = top - 6; y > bottom + 4; y -= 3) {
      for (const x of [left + 0.9, right - 0.9])
        b.line([x, y, front - 2], [x, y, back + 4 + ((top - y) % 5)], 0.53);
    }
  }
  book(-28, -29, 31, 21, 26, 46, true);
  book(-31, -17, 24, 25, 46, 67, false);
  b.box(-3, 67.1, 4, 46, 0.3, 32, paper);
  b.box(-3, 67.3, 4, 43, 0.25, 29, ink);
  b.box(-3, 67.5, 4, 41, 0.25, 27, paper);
  for (const [w, h, y, c] of [
    [13, 9, 67.7, ink],
    [12, 8, 67.9, paper],
    [7, 5, 68.1, ink],
  ]) {
    b.put(
      prism(
        [
          [-w, 0],
          [0, h],
          [w, 0],
          [0, -h],
        ],
        0.25,
      ).rotateX(-pi / 2),
      -4,
      y,
      4,
      c,
    );
  }
  b.box(28, 46.6, 12, 10, 1, 6, ink);
  const ribbon = b.moving(32, 46, 12, () => {
    b.put(
      prism(
        [
          [-3, 0],
          [3, 0],
          [3, -12],
          [0, -9],
          [-3, -12],
        ],
        0.8,
      ).rotateY(pi / 2),
      32,
      46,
      12,
      ink,
    );
    b.box(32.5, 42, 12, 0.35, 7, 0.6, paper);
  });
  return (t: number) => {
    ribbon.rotation.x = Math.sin(t * 2.4) * 0.16;
  };
}

function camera(a: Architecture) {
  const b = new Roof(a, 1.5);
  b.block(-32, -24, 32, 27, 23, 70, shade);
  b.block(-33, -25, 33, 28, 70, 80);
  b.box(0, 48.5, 27.15, 62, 37, 0.55, ink);
  for (let x = -28; x < 32; x += 4)
    for (let y = 32; y < 67; y += 4) b.box(x, y, 27.52, 1, 1, 0.25, paper);
  for (const side of sides) {
    for (let z = -18; z <= 22; z += 5) b.box(32 * side, 48, z, 0.6, 34, 1, ink);
    b.box(32.4 * side, 38, 12, 0.5, 12, 10, ink);
    b.box(32.8 * side, 38, 12, 0.4, 11, 1, paper);
    b.box(32.8 * side, 40, 12, 0.4, 1, 9, paper);
  }
  b.block(-24, -16, -10, -2, 80, 88);
  b.block(-4, -17, 18, 3, 80, 94);
  b.box(7, 87.5, 3.2, 16, 9, 0.55, ink);
  b.box(7, 87.5, 3.55, 12, 5, 0.3, paper);
  for (const x of [3, 6, 9, 12]) b.box(x, 87.5, 3.75, 0.85, 5, 0.25, ink);
  b.box(-19.5, 75, 28.2, 11, 6, 0.45, ink);
  b.box(-21.5, 75, 28.6, 7, 1, 0.45, paper);
  b.disc(3, 47, 28, 24, 3, ink);
  const lens = b.moving(3, 47, 36, () => {
    b.disc(3, 47, 30.5, 22, 12, paper);
    b.disc(3, 47, 36.8, 19, 0.9, ink);
    b.disc(3, 47, 37.4, 15, 0.8, paper);
    b.disc(3, 47, 38, 12, 0.8, ink);
    b.line([-5, 51, 38.65], [-3, 55, 38.65], 1, paper);
    b.line([-3, 55, 38.65], [1, 57, 38.65], 1, paper);
    b.box(9, 42, 38.6, 2, 1, 0.6, paper);
  });
  const iris = b.moving(3, 47, 38.8, () => b.disc(3, 47, 38.8, 3, 0.6, paper));
  const z0 = lens.position.z;
  return (t: number) => {
    const phase = Math.sin(t * 1.2);
    lens.position.z = z0 + 0.26 * phase;
    iris.position.z = lens.position.z + 0.364;
    iris.scale.x = iris.scale.y = 1 + 0.64 * phase;
  };
}

function postOffice(a: Architecture) {
  const b = new Roof(a, 5);
  b.block(-25, -6, 26, 14, 40, 47);
  b.face(chamfer(-31, 47, 65, 42, 3), 9, 6);
  for (const side of sides) {
    const z = 9 + 3.4 * side;
    b.line([-29, 51, z], [-7, 70, z], 1);
    b.line([32, 51, z], [10, 70, z], 1);
    b.face(
      [
        [-30, 86],
        [0, 62],
        [4, 62],
        [33, 86],
      ],
      z,
      0.8,
      paper,
    );
    for (const [x, x1] of [
      [-30, 0],
      [33, 4],
    ])
      b.line([x, 86, z + side * 0.52], [x1, 62, z + side * 0.52], 1.2);
    b.line([-28, 86, z + side * 0.52], [30, 86, z + side * 0.52], 0.9);
    b.disc(2, 64, z + side, 5, 1.3, ink);
    b.box(2, 64, z + side * 1.8, 4, 2, 0.55, paper);
  }
  b.box(25, 71.5, -15, 2, 63, 2, paper);
  b.disc(25, 104, -15, 2, 2, ink);
  const flag = b.moving(26, 96, -15, () => {
    b.face(
      [
        [26, 101],
        [34, 105],
        [40, 102],
        [49, 106],
        [47, 94],
        [40, 90],
        [34, 92],
        [26, 89],
      ],
      -15,
      0.85,
    );
    for (const z of [-14.45, -15.55]) {
      b.line([29, 96, z], [34, 99, z], 1);
      b.line([34, 99, z], [40, 96, z], 1);
      b.line([40, 96, z], [45, 98, z], 1);
    }
  });
  return (t: number) => {
    flag.rotation.y = 0.35 * Math.sin(t * 3);
  };
}

export const rooftops = [
  painter,
  cinema,
  factory,
  printer,
  macintosh,
  observatory,
  library,
  camera,
  postOffice,
];
export { distantRoofs } from "./buildingsRoofsMap";
