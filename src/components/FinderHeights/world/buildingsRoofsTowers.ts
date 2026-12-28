import { CylinderGeometry, SphereGeometry } from "three";
import type { Architecture } from "./buildingsMesh";
import {
  Roof,
  ink,
  paper,
  shade,
  pi,
  sides,
  prism,
  type Point,
} from "./buildingsRoofsGeometry";

export function painter(a: Architecture, night: boolean) {
  const b = new Roof(a, 3.5);
  b.block(-18, -17, 15, 17, 47, 76);
  b.block(-20, -19, 17, 19, 76, 80);
  const sash = night ? ink : paper;
  for (const z of [-17.2, 17.2]) {
    b.box(-1.5, 61.5, z, 13, 19, 0.6, night ? paper : ink);
    const front = z + Math.sign(z) * 0.4;
    b.box(-1.5, 61.5, front, 1, 18, 0.4, sash);
    b.box(-1.5, 67, front, 12, 1, 0.4, sash);
    b.box(-1.5, 51, front, 15, 1, 1.5, ink);
    for (const x of [-12.5, 8.5]) b.box(x, 61, z, 5, 24, 1.1, shade);
  }
  const pencil = b.moving(0, 79, 0, () => {
    b.put(new CylinderGeometry(7.5, 6, 5, 8), 0, 80, 0, shade);
    for (const y of [81, 84, 87])
      b.put(new CylinderGeometry(7.8, 7.8, 1, 8), 0, y, 0, ink);
    b.put(new CylinderGeometry(7.5, 7.5, 6, 8), 0, 84, 0, paper);
    b.put(new CylinderGeometry(7.5, 7.5, 27, 8), 0, 100.5, 0, ink);
    for (const angle of [pi / 8, (5 * pi) / 8, (9 * pi) / 8, (13 * pi) / 8]) {
      const r = 7.04;
      b.put(
        prism(
          [
            [-2, -13],
            [2, -13],
            [2, 13],
            [-2, 13],
          ],
          0.35,
        ).rotateY(angle),
        r * Math.sin(angle),
        100.5,
        r * Math.cos(angle),
        paper,
      );
    }
    b.put(new CylinderGeometry(3, 7.5, 9, 8), 0, 118.5, 0, paper);
    b.put(new CylinderGeometry(0, 3, 6, 8), 0, 126, 0, ink);
  });
  return (t: number) => {
    pencil.rotation.z = 0.2 - Math.sin(t * 0.9) * 0.035;
  };
}

export function cinema(a: Architecture) {
  const b = new Roof(a, 4);
  b.block(-24, -10, -14, 22, 48, 66);
  b.block(14, -10, 24, 22, 48, 66);
  b.block(-15, -13, 15, 24, 48, 76);
  b.block(-9, -9, 9, 20, 76, 87);
  for (const x of [-22, -19, 18, 21]) b.box(x, 57, 22.2, 1, 16, 0.6, ink);
  for (const x of [-13, -10, 10, 13]) b.box(x, 63.5, 24.2, 1, 25, 0.6, ink);
  for (const side of sides)
    for (const y of [50.5, 53.5])
      b.line([0, y, 24.4], [8 * side, y + 5, 24.4], 1);
  const reel = b.moving(0, 64, 25, () => {
    b.disc(0, 64, 25, 8, 2, ink);
    for (let i = 0; i < 5; i++) {
      const angle = i * pi * 0.4;
      b.disc(
        4.5 * Math.cos(angle),
        64 + 4.5 * Math.sin(angle),
        26.1,
        1.45,
        0.4,
        paper,
      );
    }
  });
  return (t: number) => {
    reel.rotation.z = t * 0.6;
  };
}

function ring(n: number, radius: (i: number) => number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = (i * pi * 2) / n;
    return [Math.cos(angle) * radius(i), Math.sin(angle) * radius(i)];
  });
}

export function factory(a: Architecture) {
  const b = new Roof(a, 4);
  b.block(12, -32, 24, -20, 0, 87, shade);
  b.block(10, -34, 26, -18, 87, 92);
  b.block(13, -31, 23, -21, 92, 92.4, ink);
  for (const u of [-31, -10, 11]) {
    b.face(
      [
        [u, 50],
        [u + 21, 34],
        [u, 34],
      ],
      4,
      48,
    );
    for (let v = -16; v <= 25; v += 5)
      b.line([u + 2, 48.5, v], [u + 19, 35.6, v], 0.8);
  }
  b.block(-8, -8, 11, 7, 34, 46, shade);
  b.block(-8, -10, -1, -3, 43, 78, shade);
  b.line([-5, 78, -6.5], [1, 78, 0], 4, ink);
  const gear = b.moving(1, 78, 0, () => {
    const teeth = ring(48, (i) => (i % 4 === 1 || i % 4 === 2 ? 31 : 26));
    b.put(prism(teeth, 5, [ring(48, () => 23.9)]), 1, 78, 0, ink);
    b.put(
      prism(
        ring(48, () => 24),
        4,
        [ring(40, () => 19)],
      ),
      1,
      78,
      0,
      paper,
    );
    for (let i = 0; i < 5; i++) {
      b.put(
        prism(
          [
            [-2, 5],
            [2, 5],
            [5, 20],
            [-4, 20],
          ],
          3,
        ).rotateZ(i * 0.4 * pi),
        1,
        78,
        0,
        paper,
      );
    }
    b.disc(1, 78, -2.1, 19.2, 0.4, ink);
    b.disc(1, 78, 0, 7, 5, paper);
    b.disc(1, 78, 0, 3, 6, ink);
  });
  gear.rotation.y = pi / 4;
  const originX = a.x;
  const smoke = [0, 1, 2].map(() =>
    b.moving(18, 96, -26, () => {
      b.put(new SphereGeometry(1, 10, 6), 18, 96, -26, paper);
    }),
  );
  return (t: number) => {
    gear.rotation.z = -t * 0.42;
    smoke.forEach((puff, i) => {
      const rise = (t * 9 + i * 8) % 22;
      puff.visible = rise < 18;
      puff.position.x = (18 + rise / 3) * 0.14 + originX;
      puff.position.y = (96 + rise) * 0.14;
      puff.scale.set(4 + rise / 8, 2 + rise / 10, 3 + rise / 8);
    });
  };
}
