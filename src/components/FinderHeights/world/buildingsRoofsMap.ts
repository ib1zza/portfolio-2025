import {
  CircleGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import type { Architecture } from "./buildingsMesh";
import {
  Roof,
  paper,
  ink,
  pi,
  prism,
  chamfer,
  type Point,
} from "./buildingsRoofsGeometry";

type XYZ = [number, number, number];
export class MapRoof extends Roof {
  stroke(p: XYZ, q: XYZ, color = ink) {
    this.a.line(
      p[0] * 0.14,
      p[1] * 0.14,
      (p[2] - this.center) * 0.13,
      q[0] * 0.14,
      q[1] * 0.14,
      (q[2] - this.center) * 0.13,
      color,
    );
  }
  path(points: XYZ[], color = ink) {
    for (let i = 1; i < points.length; i++)
      this.stroke(points[i - 1], points[i], color);
  }
  wall(
    l: number,
    back: number,
    r: number,
    front: number,
    bottom: number,
    top: number,
  ) {
    this.block(l, back, r, front, bottom, top);
    this.path([
      [l, bottom, front],
      [l, top, front],
      [r, top, front],
      [r, top, back],
      [l, top, back],
      [l, top, front],
    ]);
    this.path([
      [l, bottom, front],
      [r, bottom, front],
      [r, bottom, back],
      [r, top, back],
    ]);
    this.stroke([r, bottom, front], [r, top, front]);
  }
  mark(x: number, y: number, z: number, w: number, h: number, tint = ink) {
    this.put(new PlaneGeometry(w, h), x, y, z, tint);
  }
  dot(x: number, y: number, z: number, r: number, c = ink, n = 12) {
    this.put(new CircleGeometry(r, n), x, y, z, c);
  }
}

function painter(a: Architecture, night: boolean) {
  const b = new MapRoof(a, 3.5);
  b.wall(-18, -17, 15, 17, 47, 76);
  b.wall(-20, -19, 17, 19, 76, 80);
  const c = night ? ink : paper;
  b.mark(-1.5, 61.5, 17.1, 13, 19, night ? paper : ink);
  b.stroke([-1.5, 53, 17.3], [-1.5, 70, 17.3], c);
  b.stroke([-7, 67, 17.3], [4, 67, 17.3], c);
  for (const x of [-15, -10, 6, 11]) b.stroke([x, 49, 17.1], [x, 73, 17.1]);
  const pencil = b.moving(0, 79, 0, () => {
    b.put(new CylinderGeometry(7, 7, 9, 6), 0, 82, 0, paper);
    b.put(new CylinderGeometry(7, 7, 27, 6), 0, 100, 0, ink);
    b.put(new CylinderGeometry(3, 7, 9, 6), 0, 118, 0, paper);
    b.put(new CylinderGeometry(0, 3, 7, 6), 0, 126, 0, ink);
    for (const side of [-1, 1]) {
      const edge = new PlaneGeometry(1.2, 10.6)
        .rotateZ(side * 0.42)
        .translate(side * 4.9, 0, 1.1)
        .rotateY(pi / 4);
      b.put(edge, 0, 118, 0, ink);
    }
    b.put(new PlaneGeometry(4, 25).rotateY(pi / 6), 3.12, 100, 5.4, paper);
    b.put(new PlaneGeometry(1.6, 25).rotateY(pi / 2), 6.26, 100, 0.1, paper);
    for (const y of [81, 84])
      b.put(new CylinderGeometry(7.5, 7.5, 1.3, 6, 1, true), 0, y, 0, ink);
  });
  return (time: number) => {
    pencil.scale.y = 0.85;
    pencil.rotation.z = 0.2 - 0.035 * Math.sin(time * 0.9);
  };
}

function cinema(a: Architecture) {
  const b = new MapRoof(a, 4);
  b.wall(-24, -10, -14, 22, 48, 66);
  b.wall(14, -10, 24, 22, 48, 66);
  b.wall(-15, -13, 15, 24, 48, 76);
  b.wall(-9, -9, 9, 20, 76, 87);
  for (const x of [-22, -19, 18, 21]) b.stroke([x, 49, 22.1], [x, 65, 22.1]);
  for (const x of [-13, -10, 10, 13]) b.stroke([x, 51, 24.1], [x, 76, 24.1]);
  for (const y of [50, 53])
    b.path([
      [-8, y, 24.1],
      [0, y - 5, 24.1],
      [8, y, 24.1],
    ]);
  b.dot(0, 64, 24.2, 8, ink, 16);
  for (let i = 0; i < 5; i++)
    b.dot(
      Math.cos(i * pi * 0.4) * 4.5,
      64 + Math.sin(i * pi * 0.4) * 4.5,
      24.5,
      1.5,
      paper,
      6,
    );
}

function factory(a: Architecture) {
  const b = new MapRoof(a, 4);
  b.wall(12, -32, 24, -20, 0, 87);
  b.wall(10, -34, 26, -18, 87, 92);
  b.put(new PlaneGeometry(10, 10).rotateX(-pi / 2), 18, 92.1, -26, ink);
  b.stroke([11, 50, -20], [32, 34, -20]);
  b.stroke([32, 34, -20], [32, 34, 28]);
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
    b.path([
      [u, 34, 28],
      [u, 50, 28],
      [u + 21, 34, 28],
      [u, 34, 28],
    ]);
    b.stroke([u, 50, -20], [u, 50, 28]);
    for (let z = -16; z <= 25; z += 6)
      b.stroke([u + 2, 48.65, z], [u + 19, 35.65, z]);
  }
  b.wall(-8, -8, 11, 7, 34, 58);
  const gear = b.moving(1, 78, 0, () => {
    const teeth: Point[] = Array.from({ length: 48 }, (_, i) => {
      const angle = (i * pi) / 24;
      const r = i % 4 === 1 || i % 4 === 2 ? 27 : 22;
      return [r * Math.cos(angle), r * Math.sin(angle)];
    });
    b.put(prism(teeth, 3), 1, 78, 0, ink);
    b.dot(1, 78, 2, 20, paper, 24);
    b.dot(1, 78, 2.4, 16.5, ink, 20);
    for (let i = 0; i < 5; i++)
      b.put(
        new PlaneGeometry(5.5, 14).translate(0, 10.5, 0).rotateZ(i * pi * 0.4),
        1,
        78,
        2.8,
        paper,
      );
    b.dot(1, 78, 3, 6, paper);
    b.dot(1, 78, 3.4, 3.2);
  });
  gear.rotation.order = "YXZ";
  gear.scale.set(0.79, 0.93, 1);
  gear.rotation.y = pi / 4;
  gear.rotation.x = -pi / 6;
  return (time: number) => {
    gear.rotation.z = -time * 0.42;
  };
}

function printer(a: Architecture) {
  const b = new MapRoof(a, 2);
  b.wall(-19, -18, -12, 13, 43, 67);
  b.wall(17, -18, 24, 13, 43, 67);
  b.put(new CylinderGeometry(12, 12, 49, 12).rotateZ(pi / 2), 0, 63, 0, paper);
  for (const [i, r] of [12, 10, 7, 5, 3].entries())
    b.put(
      new CircleGeometry(r, 16).rotateY(pi / 2),
      24.7 + i * 0.25,
      63,
      0,
      i % 2 ? paper : ink,
    );
  b.path([
    [-24.5, 73, -6],
    [24.5, 73, -6],
    [24.5, 75, 0],
    [24.5, 73, 7],
  ]);
  b.stroke([-23.5, 73, 7], [19.5, 73, 7]);
  b.stroke([-24.5, 73, -6], [-24.5, 73, 7]);
  const sheet = [
    [7, 73],
    [14, 66],
    [27, 64],
    [33, 54],
  ];
  for (let i = 1; i < sheet.length; i++) {
    const [z, y] = sheet[i - 1],
      [z1, y1] = sheet[i];
    b.put(
      new PlaneGeometry(43, Math.hypot(y - y1, z1 - z)).rotateX(
        -Math.atan2(z1 - z, y - y1),
      ),
      -2,
      (y + y1) / 2,
      (z + z1) / 2,
      paper,
    );
    for (const x of [-23.5, 19.5]) b.stroke([x, y, z], [x, y1, z1]);
    const v = (z + z1) / 2,
      h = (y + y1) / 2 + 0.2;
    b.stroke([-19, h, v], [i === 3 ? 15 : -5, h, v]);
    if (i < 3) b.stroke([-2, h, v], [10, h, v]);
  }
  b.stroke([-23.5, 54, 33], [19.5, 54, 33]);
}
function macintosh(a: Architecture, night: boolean) {
  const b = new MapRoof(a, 4);
  const outline: Point[] = [
    [-35, 21],
    [35, 21],
    [35, 117],
    [32, 121],
    [-32, 121],
    [-35, 117],
    [-35, 21],
  ];
  b.face(outline.slice(0, -1), 4, 60);
  b.path(outline.map(([x, y]) => [x, y, 34]));
  b.path([
    [32, 121, 34],
    [32, 121, -26],
    [-32, 121, -26],
    [-32, 121, 34],
  ]);
  b.path([
    [35, 117, 34],
    [35, 117, -26],
    [35, 21, -26],
    [35, 21, 34],
  ]);
  b.stroke([32, 121, -26], [35, 117, -26]);
  b.put(new PlaneGeometry(20, 5).rotateX(-pi / 2), 0, 121.2, -13, ink);
  for (const z of [-20, 31]) b.stroke([35.15, 21, z], [35.15, 112, z]);
  b.path([
    [35.15, 51, -12],
    [35.15, 93, -12],
    [35.15, 93, 21],
    [35.15, 51, 21],
    [35.15, 51, -12],
  ]);
  for (let i = 0; i < 10; i++)
    b.put(new PlaneGeometry(27, 2).rotateY(pi / 2), 35.2, 89 - i * 4, 4.5, ink);
  const border = chamfer(-29, 54, 58, 58, 5);
  b.path([...border, border[0]].map(([x, y]) => [x, y, 34.2]));
  b.face(chamfer(-26, 59, 52, 50, 5), 34.45, 0.4, ink);
  if (night) b.face(chamfer(-22, 63, 44, 42, 5), 35, 0.4, paper);
  const c = night ? ink : paper;
  const eyes = b.moving(0, 89.5, 35.6, () => {
    for (const x of [-8, 8]) b.mark(x, 89.5, 35.6, 4, 7, c);
  });
  b.mark(-1, 83.5, 35.6, 2, 3, c);
  b.path(
    [
      [-7, 79, 35.6],
      [-4, 76, 35.6],
      [3, 76, 35.6],
      [7, 80, 35.6],
    ],
    c,
  );
  b.path(
    [
      [-20, 96, 35.6],
      [-20, 101, 35.6],
      [-14, 103, 35.6],
    ],
    c,
  );
  b.mark(11, 39.5, 34.2, 26, 3);
  b.path([
    [-4, 35, 34.2],
    [-4, 44, 34.2],
    [27, 44, 34.2],
    [27, 35, 34.2],
    [-4, 35, 34.2],
  ]);
  for (const y of [51, 23]) b.stroke([-33, y, 34.2], [33, y, 34.2]);
  for (const x of [-27, -23, -19, -15]) b.stroke([x, 28, 34.2], [x, 34, 34.2]);
  const x0 = eyes.position.x;
  return (time: number) => {
    eyes.scale.y = (time + 0.45) % 3.9 > 3.72 ? 0.14 : 1;
    eyes.position.x = x0 + Math.round(Math.sin(time * 0.8) * 2) * 0.14;
  };
}

function observatory(a: Architecture) {
  const b = new MapRoof(a, 1);
  b.put(
    new SphereGeometry(27, 12, 5, 0, 2 * pi, 0, pi / 2).scale(1, 1.19, 1),
    0,
    35,
    1,
    paper,
  );
  for (const yaw of [-pi / 6, pi / 24, pi / 4, pi * 0.46, pi * 0.63]) {
    const rib: XYZ[] = Array.from({ length: 7 }, (_, i) => {
      const t = (i * pi) / 12;
      return [
        27.2 * Math.sin(yaw) * Math.cos(t),
        35 + 32.4 * Math.sin(t),
        1 + 27.2 * Math.cos(yaw) * Math.cos(t),
      ];
    });
    b.path(rib);
  }
  b.path(
    Array.from({ length: 13 }, (_, i): XYZ => [
      27 * Math.sin((i * pi) / 6),
      35.2,
      1 + 27 * Math.cos((i * pi) / 6),
    ]),
  );
  b.path(
    Array.from({ length: 9 }, (_, i): XYZ => [
      26.2 * Math.sin(((i - 2) * pi) / 8),
      44,
      1 + 26.2 * Math.cos(((i - 2) * pi) / 8),
    ]),
  );
  const tilt = 1.095;
  for (const [distance, r, len, c] of [
    [6, 8, 14, ink],
    [23, 5.3, 30, paper],
    [39, 6.7, 5, paper],
    [42, 6.7, 1, ink],
  ]) {
    b.put(
      new CylinderGeometry(r, r, len, 10, 1, distance !== 42).rotateZ(
        tilt - pi / 2,
      ),
      7 + distance * Math.cos(tilt),
      58 + distance * Math.sin(tilt),
      1,
      c,
    );
  }
  b.stroke([12.7, 69, 6.4], [22.9, 89, 6.4]);
  for (const s of [-1, 1]) {
    const axis = (t: number, r: number): XYZ => [
      7 + t * Math.cos(tilt) - s * r * Math.sin(tilt),
      58 + t * Math.sin(tilt) + s * r * Math.cos(tilt),
      1,
    ];
    b.path([axis(8, 5.6), axis(36, 5.6), axis(37, 7), axis(42, 7)]);
  }
}

function library(a: Architecture) {
  const b = new MapRoof(a, 3);
  for (const [l, back, r, z, y, h] of [
    [-28, -29, 31, 21, 26, 46],
    [-31, -17, 24, 25, 46, 67],
  ]) {
    b.wall(l, back, r, z, y, h);
    const color = y === 26 ? ink : paper;
    if (y === 46) b.mark((l + r) / 2, (h + y) / 2, z + 0.2, r - l, h - y);
    for (const x of [l + 4, l + 8, r - 8, r - 4])
      b.stroke([x, y + 1, z + 0.4], [x, h - 1, z + 0.4], color);
    b.put(
      new PlaneGeometry(7, 7).rotateZ(pi / 4),
      l + 20,
      (h + y) / 2,
      z + 0.4,
      color,
    );
    for (let i = y + 5; i < h - 3; i += 3)
      b.stroke([r + 0.2, i, back + 4], [r + 0.2, i, z - 2]);
  }
  for (const inset of [0, 2])
    b.path([
      [-26 + inset, 67.1, -12 + inset],
      [20 - inset, 67.1, -12 + inset],
      [20 - inset, 67.1, 20 - inset],
      [-26 + inset, 67.1, 20 - inset],
      [-26 + inset, 67.1, -12 + inset],
    ]);
  b.path([
    [-17, 67.1, 4],
    [-4, 67.1, -5],
    [10, 67.1, 4],
    [-4, 67.1, 13],
    [-17, 67.1, 4],
  ]);
  b.put(
    new PlaneGeometry(9, 9).rotateZ(pi / 4).rotateX(-pi / 2),
    -4,
    67.2,
    4,
    ink,
  );
  b.put(new PlaneGeometry(6, 20).rotateY(pi / 2), 24.5, 56, 12, ink);
}

function camera(a: Architecture) {
  const b = new MapRoof(a, 1.5);
  b.wall(-32, -24, 32, 27, 23, 70);
  b.wall(-33, -25, 33, 28, 70, 80);
  b.wall(-24, -16, -10, -2, 80, 88);
  b.wall(-4, -17, 18, 3, 80, 94);
  b.mark(0, 44.8, 27.15, 62, 43.5);
  for (let z = -18; z <= 22; z += 5) b.stroke([32.15, 31, z], [32.15, 65, z]);
  b.mark(7, 87.5, 3.2, 16, 9);
  b.mark(7, 87.5, 3.4, 12, 5, paper);
  for (const x of [3, 6, 9, 12]) b.stroke([x, 85, 3.6], [x, 90, 3.6]);
  b.mark(-19.5, 75, 28.2, 11, 6);
  b.put(
    new CylinderGeometry(23, 23, 8, 20, 1, true).rotateX(pi / 2),
    3,
    47,
    31,
    ink,
  );
  b.dot(3, 47, 35.05, 23, ink, 20);
  for (const [i, r] of [22, 19, 15, 12, 3].entries())
    b.dot(3, 47, 35.2 + i * 0.25, r, i % 2 ? ink : paper, 20);
  b.path(
    [
      [-5, 51, 36.7],
      [-3, 55, 36.7],
      [1, 57, 36.7],
    ],
    paper,
  );
}

function postOffice(a: Architecture) {
  const b = new MapRoof(a, 5);
  b.wall(-25, -6, 26, 14, 40, 47);
  b.wall(-31, 8, 34, 12, 47, 89);
  b.stroke([-29, 51, 12.3], [-7, 70, 12.3]);
  b.stroke([32, 51, 12.3], [10, 70, 12.3]);
  b.path([
    [-30, 86, 12.3],
    [0, 62, 12.3],
    [4, 62, 12.3],
    [33, 86, 12.3],
    [-30, 86, 12.3],
  ]);
  b.dot(2, 64, 12.5, 5);
  b.stroke([0, 64, 12.7], [4, 64, 12.7], paper);
  b.stroke([25, 40, -15], [25, 104, -15]);
  b.dot(25, 104, -15, 2);
  const flag: Point[] = [
    [25, 101],
    [34, 105],
    [40, 102],
    [49, 106],
    [47, 94],
    [40, 90],
    [34, 92],
    [25, 89],
  ];
  b.face(flag, -15, 0.4);
  b.path([...flag, flag[0]].map(([x, y]) => [x, y, -14.5]));
  b.path([
    [29, 96, -14.5],
    [34, 99, -14.5],
    [40, 96, -14.5],
    [45, 98, -14.5],
  ]);
}

export const distantRoofs = [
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
