import { Group, MathUtils, MeshBasicMaterial, PlaneGeometry, type Object3D } from "three";
import { faces, paintAtlas, tiles, type Tile } from "./buildingsArt";
import { Architecture, ink, paper, stone } from "./buildingsMesh";
import { prism } from "./buildingsRoofsGeometry";
import { distantRoofs, rooftops } from "./buildingsRoofs";
import { MapRoof } from "./buildingsRoofsMap";
import { blocks, footprints } from "./motorBounds";
import { createStreetExhibition } from "./exhibition";

const u = 0.14;
const v = 0.13;
const sides = [-1, 1];
const jamb = 1.1;
const recess = 2.92;
const quarterTurn = Math.PI / 2;

function course(
  a: Architecture,
  w: number,
  d: number,
  from: number,
  to: number,
  color: number,
) {
  const y = (from + to) / 2;
  const h = to - from;
  if (from >= 2.64 || d / 2 <= recess) {
    a.box(0, y, 0, w, h, d, color);
    return;
  }
  const wing = w / 2 - jamb;
  for (const s of sides) a.box(s * (jamb + wing / 2), y, 0, wing, h, d, color);
  a.box(0, y, (recess - d / 2) / 2, 2 * jamb, h, d / 2 + recess, color);
  if (to > 2.64)
    a.box(
      0,
      (2.64 + to) / 2,
      (d / 2 + recess) / 2,
      2 * jamb,
      to - 2.64,
      d / 2 - recess,
      color,
    );
}

function slab(
  a: Architecture,
  w: number,
  d: number,
  floor: number,
  top: number,
) {
  course(a, w, d, floor, top, paper);
  for (const side of sides) {
    a.box((side * w) / 2, top - 0.038, 0, 0.04, 0.076, d, ink);
  }
  a.box(0, top - 0.038, -d / 2, w, 0.076, 0.04, ink);
  const cut = floor === 0 ? jamb : 0;
  for (const side of sides)
    a.box(
      (side * (w / 2 + cut)) / 2,
      top - 0.038,
      d / 2,
      w / 2 - cut,
      0.076,
      0.04,
      ink,
    );
}

function plaque(
  a: Architecture,
  tile: Tile,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  a.box(x, y, z + 0.04, w + 0.09, h + 0.09, 0.08, ink);
  a.panel(tile, x, y, z + 0.087, w, h);
}

function entrance(a: Architecture, id: number, front: number) {
  const t = tiles(id);
  const reach = Math.max(front, 4);
  a.box(0, 1.33, recess + 0.012, 2.2, 2.66, 0.02, ink);
  a.panel(t.display, 0, 1.38, recess + 0.03, 2, 1.25);
  for (const side of sides) {
    a.box(
      side * 0.99,
      1.34,
      (recess + reach) / 2,
      0.22,
      2.68,
      reach - recess,
      paper,
    );
    a.box(side * 0.92, 1.34, 4.01, 0.095, 2.66, 0.14, ink);
  }
  a.box(
    0,
    0.044,
    (recess + reach) / 2,
    2.16,
    0.088,
    reach - recess + 0.19,
    stone,
  );
  a.box(0, 2.64, (recess + reach) / 2, 2.2, 0.11, reach - recess + 0.12, ink);
  return a.moving(-0.878, 0, 4, () =>
    a.panel(t.door, 0, 1.332, 4, 1.756, 2.52),
  );
}

function pane(
  a: Architecture,
  id: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const [tx, ty] = tiles(id).panes;
  a.box(x, y, z + 0.025, w, h, 0.064, ink);
  a.panel([tx + 71, ty + 3, 64, 176], x, y, z + 0.061, w - 0.115, h - 0.115);
  a.box(x, y - h / 2 - 0.07, z + 0.075, w + 0.26, 0.078, 0.2, ink);
}

function flanks(
  a: Architecture,
  id: number,
  w: number,
  d: number,
  base: number,
  top: number,
  positions: number[],
  pw: number,
  ph: number,
  center: number,
) {
  for (const side of sides) {
    a.yaw = side * quarterTurn;
    const z = w / 2;
    a.panel(
      faces.hatch,
      0,
      (base + top) / 2,
      z + 0.006,
      d - 0.12,
      top - base - 0.12,
    );
    for (const x of positions) pane(a, id, x, center, z, pw, ph);
  }
  a.yaw = 0;
}

function workshop(a: Architecture) {
  const z = (47 * v) / 2;
  slab(a, 58 * u, 51 * v, 43 * u, 47 * u);
  for (const x of [-16, 14]) pane(a, 0, x * u, 16.5 * u, z, 10 * u, 13 * u);
  flanks(
    a,
    0,
    54 * u,
    47 * v,
    7 * u,
    43 * u,
    [-14, 0, 14].map((x) => x * v),
    8 * u,
    14 * u,
    22 * u,
  );
  plaque(a, tiles(0).sign, 0, 3.62, z, 4.5, 0.65);
  a.box(0, 33 * u, z + 0.07, 42 * u, 8 * u, 0.16, ink);
  a.box(0, 33 * u, z + 0.16, 41 * u, 7 * u, 0.055, paper);
  for (let i = 0; i < 10; i++)
    a.box((i - 4.5) * 4 * u, 33 * u, z + 0.2, 2 * u, 4 * u, 0.04, ink);
}

function cinema(a: Architecture) {
  const z = (46 * v) / 2;
  slab(a, 70 * u, 50 * v, 43 * u, 48 * u);
  for (const x of [-24, -8, 8, 24]) {
    const inner = Math.abs(x) === 8;
    pane(a, 1, inner ? Math.sign(x) * 1.78 : x * u, 12.5 * u, z, 8 * u, 13 * u);
  }
  flanks(
    a,
    1,
    66 * u,
    46 * v,
    5 * u,
    43 * u,
    [-15, -5, 5, 15].map((x) => x * v),
    5 * u,
    18 * u,
    19 * u,
  );
  a.box(0, 26.5 * u, z + 0.55, 70 * u, 9 * u, 1.81, paper);
  a.box(0, 26.5 * u, z + 1.463, 70 * u, 7 * u, 0.055, ink);
  for (let i = 0; i < 17; i++) {
    a.box(
      (i - 8) * 4 * u,
      26.5 * u,
      z + 1.52,
      2 * u,
      i % 3 === 0 ? 3 * u : 1.55 * u,
      0.09,
      paper,
    );
  }
  plaque(a, tiles(1).sign, 0, 5.08, z, 6.35, 0.93);
}

function factory(a: Architecture) {
  const z = (54 * v) / 2;
  for (const side of sides) {
    const x = side * 21 * u;
    pane(a, 2, x, 23 * u, z, 13 * u, 10 * u);
    a.box(x, 6 * u, z + 0.04, 11 * u, 10 * u, 0.11, ink);
    for (const y of [3, 6, 9])
      a.box(x, y * u, z + 0.103, 9 * u, 0.088, 0.054, paper);
  }
  pane(a, 2, 0, 3.25, z, 1.82, 0.95);
  plaque(a, tiles(2).sign, 0, 4.25, z, 3.65, 0.53);
  flanks(a, 2, 66 * u, 54 * v, 0, 34 * u, [-1.85, 0, 1.85], 1.26, 1.54, 2.75);
}

function press(a: Architecture) {
  const z = (48 * v) / 2;
  slab(a, 66 * u, 52 * v, 39 * u, 43 * u);
  pane(a, 3, -23 * u, 17.5 * u, z, 9 * u, 13 * u);
  pane(a, 3, -1.76, 17.5 * u, z, 1.1, 13 * u);
  pane(a, 3, 17 * u, 17.5 * u, z, 10 * u, 13 * u);
  flanks(
    a,
    3,
    62 * u,
    48 * v,
    6 * u,
    39 * u,
    [-15, 0, 15].map((x) => x * v),
    9 * u,
    14 * u,
    16 * u,
  );
  plaque(a, tiles(3).sign, 0, 4.27, z, 4.72, 0.74);
}

function computer(a: Architecture) {
  const front = (62 * v) / 2;
  for (const side of sides) {
    const x = side * 2.88;
    a.panel(faces.hatch, x, 2.01, front + 0.012, 3.3, 1.53);
    for (let i = 0; i < 7; i++)
      a.box(x + (i - 3) * 0.35, 2.07, front + 0.04, 0.125, 0.86, 0.066, ink);
    a.yaw = side * quarterTurn;
    a.panel(faces.hatch, 0, 2.03, 34 * u + 0.01, 7.88, 1.58);
    a.yaw = 0;
  }
  a.box(0, 2.88, 0, 70 * u, 0.12, 62 * v, ink);
}

function observatory(a: Architecture, night: boolean) {
  const z = (50 * v) / 2;
  slab(a, 60 * u, 54 * v, 29 * u, 35 * u);
  for (const side of sides) {
    const x = side * 17 * u;
    const outline = prism(
      [
        [-5.5, 0],
        [-5.5, 9],
        [-2.5, 13],
        [2.5, 13],
        [5.5, 9],
        [5.5, 0],
      ],
      0.09,
    );
    outline.scale(u, u, 1);
    if (night)
      a.paint(
        outline.clone().scale(0.86, 0.89, 1),
        x,
        11 * u + 0.09,
        z + 0.082,
        paper,
      );
    a.paint(outline, x, 11 * u, z + 0.025, ink);
    a.box(x, 17.5 * u, z + 0.14, 0.088, 11.4 * u, 0.04, night ? ink : paper);
    a.box(x, 10.5 * u, z + 0.08, 1.78, 0.09, 0.19, ink);
  }
  flanks(
    a,
    5,
    56 * u,
    50 * v,
    5 * u,
    29 * u,
    [-14, 0, 14].map((x) => x * v),
    8 * u,
    13 * u,
    17.5 * u,
  );
  plaque(a, tiles(5).sign, 0, 4.48, 27 * v, 4.42, 0.605);
}

function library(a: Architecture) {
  const z = 30 * v;
  for (const side of sides) {
    for (const x of [25, 29])
      a.box(side * x * u, 15.5 * u, z + 0.03, 0.075, 19 * u, 0.075, paper);
    a.yaw = side * quarterTurn;
    a.box(0, 15.5 * u, 33 * u + 0.008, 57 * v, 15 * u, 0.046, paper);
    for (let j = 0; j < 4; j++)
      a.box(
        0,
        (10 + 3 * j) * u,
        33 * u + 0.043,
        (52 - (j % 3)) * v,
        0.056,
        0.043,
        ink,
      );
    a.yaw = 0;
  }
  a.box(-2.44, 2.08, z + 0.04, 0.89, 0.89, 0.065, paper, 0, 0, Math.PI / 4);
  a.box(-2.44, 2.08, z + 0.086, 0.39, 0.39, 0.038, ink, 0, 0, Math.PI / 4);
  a.box(2.27, 2.02, z + 0.029, 17 * u, 14 * u, 0.064, paper);
  pane(a, 6, 2.27, 2.02, z + 0.066, 13 * u, 12 * u);
}

function camera(a: Architecture) {
  const z = (51 * v) / 2;
  for (const side of sides) {
    const x = side * 2.79;
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 6; j++)
        a.box(
          x + (j - 2.5) * 0.51,
          1.29 + row * 0.54,
          z + 0.02,
          0.088,
          0.088,
          0.04,
          paper,
        );
    a.yaw = side * quarterTurn;
    for (let j = -4; j <= 4; j++)
      a.box(j * 5 * v, 2.1, 32 * u + 0.012, 0.06, 1.93, 0.058, paper);
    pane(a, 7, 1.46, 2.03, 32 * u + 0.04, 10 * u, 12 * u);
    a.yaw = 0;
  }
}

function post(a: Architecture) {
  const z = (48 * v) / 2;
  slab(a, 70 * u, 54 * v, 34 * u, 40 * u);
  for (const side of sides) {
    const x = side * 19 * u;
    pane(a, 8, x, 17 * u, z, 15 * u, 14 * u);
    a.box(x, 26 * u, z + 0.063, 17 * u, 0.085, 0.12, ink);
    a.box(side * 0.69, 3.14, 4.023, 1.63, 0.118, 0.15, ink, 0, 0, -side * 0.54);
  }
  a.box(0, 3.07, 3.57, 1.9, 0.85, 0.82, paper);
  a.box(0, 2.74, 3.58, 2.98, 0.146, 1.07, ink);
  flanks(
    a,
    8,
    64 * u,
    48 * v,
    6 * u,
    34 * u,
    [-13, 0, 13].map((x) => x * v),
    8 * u,
    13 * u,
    18.5 * u,
  );
  plaque(a, tiles(8).sign, 0, 5.19, 27 * v, 4.03, 0.554);
}

const detail = [
  workshop,
  cinema,
  factory,
  press,
  computer,
  observatory,
  library,
  camera,
  post,
];
const walls = [
  [54, 47, 7, 43],
  [66, 46, 5, 43],
  [66, 54, 0, 34],
  [62, 48, 6, 39],
  [68, 62, 8, 21],
  [56, 50, 5, 29],
  [66, 60, 5, 26],
  [64, 51, 7, 23],
  [64, 48, 6, 34],
];

function streetBuildings(scene: Group, night: boolean, signs: MeshBasicMaterial) {
  const a = new Architecture();
  const updates: Array<(time: number) => void> = [];
  const doors = blocks.map(({ stop: id, x, z }) => {
    a.x = x;
    a.z = z;
    a.yaw = 0;
    const [width, depth, base, top] = walls[id];
    const [w, d] = footprints[id];
    if (base) slab(a, w, d, 0, base * u);
    course(
      a,
      width * u,
      depth * v,
      base * u,
      top * u,
      id === 6 || id === 7 ? ink : paper,
    );
    detail[id](a, night);
    const door = entrance(a, id, (depth * v) / 2);
    a.yaw = Math.PI;
    const y = ((base + top) * u) / 2;
    plaque(
      a,
      tiles(id).poster,
      -width * u * 0.225,
      y,
      (depth * v) / 2,
      2.64,
      1.52,
    );
    plaque(
      a,
      tiles(id).display,
      width * u * 0.225,
      y,
      (depth * v) / 2,
      2.64,
      1.52,
    );
    a.yaw = 0;
    updates.push(rooftops[id](a, night));
    return door;
  });
  a.finish(scene, signs);
  let last = 0;
  return (time: number, activeId: number) => {
    for (const update of updates) update(time);
    const blend = time > last ? 1 - Math.exp(-14 * (time - last)) : 1;
    last = time;
    doors.forEach((door, i) => {
      const angle = activeId === i ? 0.27 : 0;
      door.rotation.y += (angle - door.rotation.y) * blend;
    });
  };
}

function mapFacade(b: MapRoof, id: number, night: boolean) {
  const [width, depth, base, top] = walls[id];
  const [w, d] = footprints[id];
  const z = depth / 2 + 0.1;
  const side = width / 2 + 0.1;
  if (base)
    b.wall(-w / (2 * u), -d / (2 * v), w / (2 * u), d / (2 * v), 0, base);
  b.wall(-width / 2, -depth / 2, width / 2, depth / 2, base, top);
  function cap(w: number, d: number, h: number) {
    b.wall(-w / 2, -d / 2, w / 2, d / 2, top, h);
  }
  function windows(xs: number[], y: number, w: number, h: number) {
    for (const x of xs) {
      b.mark(x, y, z, w, h);
      if (night) b.mark(x, y, z + 0.2, w - 2, h - 2, paper);
      b.stroke(
        [x, y - h / 2 + 1, z + 0.4],
        [x, y + h / 2 - 1, z + 0.4],
        night ? ink : paper,
      );
      if (w >= 10 && h <= 14) {
        const cross = y + h / 2 - 4;
        b.stroke(
          [x - w / 2 + 1, cross, z + 0.4],
          [x + w / 2 - 1, cross, z + 0.4],
          night ? ink : paper,
        );
      }
    }
  }
  function flanks(zs: number[], y: number, w: number, h: number) {
    for (const at of zs) {
      b.put(new PlaneGeometry(w, h).rotateY(quarterTurn), side, y, at, ink);
      if (night)
        b.put(
          new PlaneGeometry(w - 2, h - 2).rotateY(quarterTurn),
          side + 0.2,
          y,
          at,
          paper,
        );
      if (w > 6)
        b.stroke(
          [side + 0.4, y - h / 2 + 1, at],
          [side + 0.4, y + h / 2 - 1, at],
          night ? ink : paper,
        );
    }
  }
  switch (id) {
    case 0:
      cap(58, 51, 47);
      windows([-16, -1, 14], 16.5, 10, 13);
      flanks([-14, 0, 14], 22, 8, 14);
      b.path([
        [-21, 29, z],
        [21, 29, z],
        [21, 37, z],
        [-21, 37, z],
        [-21, 29, z],
      ]);
      for (let x = -18; x <= 18; x += 4) b.stroke([x, 31, z], [x, 35, z]);
      break;
    case 1:
      cap(70, 50, 48);
      windows([-24, -8, 8, 24], 12.5, 8, 13);
      flanks([-15, -5, 5, 15], 19, 5, 18);
      b.wall(-35, 19.5, 35, 34.5, 22, 31);
      b.mark(0, 26.5, 34.6, 70, 7);
      for (let x = -32; x <= 32; x += 4)
        b.stroke([x, 25, 34.8], [x, 28, 34.8], paper);
      break;
    case 2:
      windows([-21, 0, 21], 23, 13, 10);
      for (const x of [-21, 0, 21]) {
        b.mark(x, 6, z, 11, 10);
        for (const y of [3, 6, 9])
          b.stroke([x - 5, y, z + 0.2], [x + 5, y, z + 0.2], paper);
      }
      break;
    case 3:
      cap(66, 52, 43);
      windows([-22, -9, 17], 17.5, 10, 13);
      windows([3.5], 16, 11, 20);
      flanks([-15, 0, 15], 16, 9, 14);
      break;
    case 4:
      for (let x = -26; x <= -17; x += 3) b.stroke([x, 11, z], [x, 17, z]);
      b.mark(10, 14, z, 26, 6);
      b.stroke([-2, 14, z + 0.2], [22, 14, z + 0.2], paper);
      break;
    case 5:
      cap(60, 54, 35);
      windows([-16.5, 0.5, 17.5], 17.5, 11, 13);
      flanks([-14, 0, 14], 17.5, 8, 13);
      break;
    case 6:
      b.mark(0, (base + top) / 2, z, width, top - base);
      for (const x of [-29, -25, 25, 29])
        b.stroke([x, 6, z + 0.2], [x, 25, z + 0.2], paper);
      b.put(
        new PlaneGeometry(6, 6).rotateZ(Math.PI / 4),
        -13,
        15,
        z + 0.2,
        paper,
      );
      b.mark(10.5, 14, z + 0.2, 17, 14, paper);
      b.mark(10.5, 14, z + 0.4, 13, 12);
      for (let y = 8; y < 25; y += 3) b.stroke([side, y, -28], [side, y, 28]);
      break;
    case 7:
      b.mark(0, (base + top) / 2, z, width, top - base);
      for (let at = -20; at <= 20; at += 5)
        b.stroke([side, 8, at], [side, 23, at]);
      flanks([13], 15, 9, 11);
      break;
    case 8:
      cap(70, 54, 40);
      windows([-19, 19], 17, 15, 14);
      b.mark(0, 16, z, 14, 20);
      b.stroke([0, 7, z + 0.2], [0, 25, z + 0.2], paper);
      b.path([
        [-10, 26, z],
        [0, 31, z],
        [10, 26, z],
        [-10, 26, z],
      ]);
      flanks([-13, 0, 13], 18.5, 8, 13);
      break;
  }
}

function mapBuildings(scene: Group, night: boolean) {
  const a = new Architecture();
  const updates: Array<(time: number) => void> = [];
  for (const { stop, x, z } of blocks) {
    a.x = x;
    a.z = z;
    mapFacade(new MapRoof(a), stop, night);
    const update = distantRoofs[stop](a, night);
    if (update) updates.push(update);
  }
  a.finish(scene);
  return (time: number) => {
    for (const update of updates) update(time);
  };
}

export function addBuildings(scene: Object3D, night: boolean, wake: () => void) {
  const street = new Group();
  const map = new Group();
  street.name = "Finder Heights · street buildings";
  map.name = "Finder Heights · map buildings";
  map.visible = false;
  scene.add(street, map);
  const atlas = paintAtlas(night);
  const signs = new MeshBasicMaterial({ map: atlas });
  const walk = streetBuildings(street, night, signs);
  const setPictures = createStreetExhibition(street, scene.parent, signs, atlas, wake);
  const overview = mapBuildings(map, night);
  function animate(time: number, activeId: number, mapProgress = 0) {
    const height = 1 - 0.22 * MathUtils.smoothstep(mapProgress, 0.45, 0.85);
    street.scale.y = map.scale.y = height;
    if (mapProgress >= 0.85) map.visible = true;
    else if (mapProgress <= 0.78) map.visible = false;
    street.visible = !map.visible;
    if (map.visible) overview(time);
    else walk(time, activeId);
  }
  return Object.assign(animate, { setPictures });
}
