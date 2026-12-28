import { CylinderGeometry, SphereGeometry, TorusGeometry } from "three";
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

export function printer(a: Architecture) {
  const b = new Roof(a, 2);
  b.block(-19, -18, -12, 13, 43, 67);
  b.block(17, -18, 24, 13, 43, 67);
  const roller = b.moving(0, 63, 0, () => {
    b.put(
      new CylinderGeometry(12, 12, 49, 32).rotateZ(pi / 2),
      0,
      63,
      0,
      paper,
    );
    for (const s of sides) {
      for (const [x, r, c] of [
        [24.6, 11, ink],
        [25, 9, paper],
        [25.4, 6, ink],
        [25.8, 4, shade],
      ]) {
        b.put(
          new CylinderGeometry(r, r, 0.5, 24).rotateZ(pi / 2),
          x * s,
          63,
          0,
          c,
        );
      }
      b.box(s * 25.55, 70.5, 0, 0.7, 1.8, 1, ink);
    }
  });
  const path = [
    [7, 73],
    [14, 66],
    [27, 64],
    [33, 54],
  ];
  for (let i = 1; i < path.length; i++) {
    const [z, y] = path[i - 1],
      [z1, y1] = path[i];
    const length = Math.hypot(y - y1, z1 - z);
    const angle = Math.atan2(y - y1, z1 - z);
    const surface = (
      x: number,
      w: number,
      d: number,
      along: number,
      lift: number,
      tint: number,
    ) => {
      b.put(
        prism(
          [
            [-w / 2, -0.4],
            [w / 2, -0.4],
            [w / 2, 0.4],
            [-w / 2, 0.4],
          ],
          d,
        ).rotateX(angle),
        x,
        y - Math.sin(angle) * along + Math.cos(angle) * lift,
        z + Math.cos(angle) * along + Math.sin(angle) * lift,
        tint,
      );
    };
    surface(-2, 43, length + 0.3, length / 2, 0, paper);
    for (const side of sides)
      surface(-2 + 21 * side, 0.7, length, length / 2, 0.15, ink);
    if (i === 3) {
      surface(-2, 35, 6, 6, 0.2, ink);
      surface(-2, 33, 4, 6, 0.35, paper);
    } else
      for (const row of [3, 7]) {
        surface(-11, 14, 1, row, 0.25, ink);
        surface(4, 9, 1, row, 0.25, ink);
      }
  }
  return (t: number) => {
    roller.rotation.x = t * 1.7;
  };
}

export function macintosh(a: Architecture, night: boolean) {
  const b = new Roof(a, 4);
  b.face(
    [
      [-35, 21],
      [35, 21],
      [35, 117],
      [32, 121],
      [-32, 121],
      [-35, 117],
    ],
    4,
    60,
  );
  b.put(
    prism(chamfer(-15, -5.5, 30, 11, 3), 0.75).rotateX(-pi / 2),
    0,
    121.3,
    -12.5,
    shade,
  );
  b.box(0, 121.75, -13.5, 20, 0.25, 5, ink);
  for (const s of sides) {
    for (const z of [-20, 31]) b.box(35 * s, 66, z, 0.35, 92, 0.85, ink);
    b.box(35 * s, 72, 4.5, 0.45, 42, 33, shade);
    for (let i = 0; i < 10; i++)
      b.box(35.3 * s, 89 - 4 * i, 4.5, 0.4, 2, 27, ink);
    b.box(35 * s, 26, -11, 0.5, 8, 6, ink);
  }
  b.face(chamfer(-29, 54, 58, 58, 5), 34.3, 1, shade);
  b.face(chamfer(-26, 59, 52, 50, 5), 34.9, 0.85, ink);
  const mark = night ? ink : paper;
  if (night) b.face(chamfer(-22, 63, 44, 42, 5), 35.45, 0.5, paper);
  const eyes = b.moving(0, 89.5, 35.9, () => {
    for (const x of [-8, 8]) b.box(x, 89.5, 35.9, 4, 7, 0.6, mark);
  });
  b.box(-1, 83.5, 35.9, 2, 3, 0.6, mark);
  for (const [x, y, x1, y1] of [
    [-7, 79, -4, 76],
    [-4, 76, 3, 76],
    [3, 76, 7, 80],
    [-20, 96, -20, 101],
    [-20, 101, -14, 103],
  ])
    b.line([x, y, 35.9], [x1, y1, 35.9], 1.2, mark);
  b.face(chamfer(-4, 35, 31, 9, 2), 34.25, 0.8, shade);
  b.box(11, 39.5, 34.8, 26, 3, 0.6, ink);
  b.disc(25, 39, 34.85, 0.7, 0.5, ink);
  const floppy = b.moving(11, 39.5, 35, () => {
    b.box(11, 39.5, 38, 18, 1, 6, paper);
    b.box(11, 40.1, 39, 12, 0.3, 3, ink);
  });
  for (const y of [51, 23]) b.box(0, y, 34.1, 66, 0.85, 0.4, ink);
  for (const x of [-27, -23, -19, -15]) b.box(x, 31, 34.2, 1, 6, 0.5, ink);
  b.box(-26, 43, 34.2, 2, 2, 0.5, ink);
  for (let i = 0; i < 15; i++) b.box((i - 7) * 3, 31, -26.2, 1, 9, 0.5, ink);
  b.box(0, 99, -26.25, 28, 5, 0.65, ink);
  const x0 = eyes.position.x;
  return (t: number) => {
    eyes.scale.y = (t + 0.45) % 3.9 > 3.72 ? 0.14 : 1;
    eyes.position.x = x0 + Math.round(Math.sin(t * 0.8) * 2) * 0.14;
    const eject = (t + 2.8) % 7.5;
    floppy.visible = eject < 0.8;
    if (floppy.visible) floppy.scale.z = Math.sin((pi * eject) / 0.8);
  };
}

export function observatory(a: Architecture) {
  const b = new Roof(a, 1);
  b.put(
    new SphereGeometry(27, 32, 12, 0, pi * 2, 0, pi / 2).scale(1, 1.19, 1),
    0,
    35,
    1,
    paper,
  );
  for (let i = 0; i < 5; i++) {
    const rib = new TorusGeometry(27, 0.45, 5, 24, pi)
      .scale(1, 1.19, 1)
      .rotateY((i * pi) / 5);
    b.put(rib, 0, 35, 1, ink);
  }
  b.put(new TorusGeometry(26.55, 0.6, 6, 32).rotateX(pi / 2), 0, 41, 1, ink);
  const scope = b.moving(10, 58, 1, () => {
    const barrel = (
      distance: number,
      r: number,
      r2: number,
      length: number,
      c: number,
    ) => {
      b.put(
        new CylinderGeometry(r2, r, length, 20).rotateZ(-pi / 2),
        10 + distance,
        58,
        1,
        c,
      );
    };
    barrel(0, 6, 8, 16, ink);
    barrel(20, 7, 7, 29, paper);
    barrel(29, 7.3, 7.3, 1, ink);
    barrel(36, 7, 10, 5, paper);
    barrel(41, 10, 10, 5, paper);
    barrel(39.8, 10.25, 10.25, 1, ink);
    barrel(43.6, 9, 9, 0.5, ink);
    b.box(54, 62, 3, 0.5, 2, 1.5, paper);
    b.line([15, 62, 6.8], [40, 62, 6.8], 1);
  });
  return (t: number) => {
    scope.rotation.z = 0.58 - Math.sin(t * 0.54) * 0.11;
  };
}
