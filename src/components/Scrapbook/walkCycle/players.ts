import { spriteSize, type Actor } from "./scene";

type Point = readonly [x: number, y: number];
type Ink = 1 | 2;

function dot(frame: Uint8Array, x: number, y: number, ink: Ink) {
  if (x >= 0 && x < spriteSize && y >= 0 && y < spriteSize) {
    frame[y * spriteSize + x] = ink;
  }
}

function stamp(frame: Uint8Array, x: number, y: number, rows: readonly string[]) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === "#") dot(frame, x + dx, y + dy, 1);
      if (row[dx] === ".") dot(frame, x + dx, y + dy, 2);
    }
  });
}

function stroke(frame: Uint8Array, points: readonly Point[], width: number, ink: Ink = 1) {
  const inset = Math.floor(width / 2);
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= steps; s++) {
      const x = x0 + Math.round((x1 - x0) * s / steps) - inset;
      const y = y0 + Math.round((y1 - y0) * s / steps) - inset;
      for (let dy = 0; dy < width; dy++) {
        for (let dx = 0; dx < width; dx++) dot(frame, x + dx, y + dy, ink);
      }
    }
  }
}

function paperEdge(frame: Uint8Array) {
  const outlined = frame.slice();
  for (let y = 0; y < spriteSize; y++) {
    for (let x = 0; x < spriteSize; x++) {
      if (frame[y * spriteSize + x]) continue;
      if (
        (x > 0 && frame[y * spriteSize + x - 1]) ||
        (x < spriteSize - 1 && frame[y * spriteSize + x + 1]) ||
        (y > 0 && frame[(y - 1) * spriteSize + x]) ||
        (y < spriteSize - 1 && frame[(y + 1) * spriteSize + x])
      ) outlined[y * spriteSize + x] = 2;
    }
  }
  return outlined;
}

const capAndFace = [
  "     ######",
  "   ###...####",
  "  ###########",
  "   #..###########",
  "   ####....#",
  "   ##.#..#.##",
  "    #..#....##",
  "     ###..###",
  "      #....#",
  "       ####",
];

const jacket = [
  "     ######",
  "    ##....##",
  "   ##.#....##",
  "  ##.#.....##",
  "  #.#......##",
  "  ##......##",
  "  #......###",
  " ##......##",
  " ##.....###",
  " #...#####",
  " ########",
];

const dispatchBag = [
  " #######",
  "##.....##",
  "#.......#",
  "###..####",
  "###..####",
  "##.#####",
  "  #####",
];

const boots = {
  heel: [" ##", " ##  ##", " ###.##", " ####"],
  flat: [" ##", " ##", " ##..#", "######"],
  toe: ["##", " ##", "  ###", "   ###"],
  swing: [" ##", " ###", "  #..#", "   ####"],
};

type CourierLeg = { knee: Point; ankle: Point; boot: keyof typeof boots };

// During stance the supporting boot travels two pixels left for each frame.
const courierLegs: CourierLeg[] = [
  { knee: [20, 24], ankle: [22, 28], boot: "heel" },
  { knee: [20, 25], ankle: [20, 28], boot: "flat" },
  { knee: [19, 25], ankle: [18, 28], boot: "flat" },
  { knee: [17, 24], ankle: [16, 28], boot: "flat" },
  { knee: [16, 24], ankle: [14, 28], boot: "flat" },
  { knee: [15, 24], ankle: [12, 28], boot: "toe" },
  { knee: [14, 24], ankle: [10, 27], boot: "toe" },
  { knee: [15, 24], ankle: [9, 25], boot: "swing" },
  { knee: [17, 23], ankle: [11, 24], boot: "swing" },
  { knee: [19, 23], ankle: [14, 24], boot: "swing" },
  { knee: [21, 23], ankle: [18, 25], boot: "flat" },
  { knee: [21, 23], ankle: [21, 26], boot: "heel" },
];

function courierLeg(frame: Uint8Array, phase: number, hipY: number, near: boolean) {
  const { knee, ankle, boot } = courierLegs[phase];
  const hip: Point = [near ? 17 : 16, hipY];
  stroke(frame, [hip, knee], 4);
  stroke(frame, [knee, ankle], 3);
  if (near) {
    stroke(frame, [hip, knee, [ankle[0], ankle[1] - 1]], 1, 2);
  }
  stamp(frame, ankle[0] - 1, ankle[1], boots[boot]);
}

const armSwing: ReadonlyArray<readonly [elbowX: number, handX: number, handY: number]> = [
  [15, 12, 17], [16, 13, 18], [16, 15, 19], [17, 18, 19],
  [18, 21, 18], [19, 23, 17], [20, 25, 16], [20, 24, 16],
  [19, 23, 17], [18, 20, 18], [17, 17, 19], [16, 14, 18],
];

function courierArm(frame: Uint8Array, phase: number, bob: number, near: boolean) {
  const [elbowX, handX, handY] = armSwing[phase];
  const shoulder: Point = [near ? 18 : 20, 14 + bob];
  const elbow: Point = [elbowX, 17 + bob];
  const wrist: Point = [handX, handY + bob];
  stroke(frame, [shoulder, elbow, wrist], near ? 4 : 3);
  if (near) stroke(frame, [shoulder, elbow, wrist], 2, 2);
  stamp(frame, handX - 1, handY + bob - 1, [" ##", "#..#", " ##"]);
}

const scarfWave = [-1, -2, -2, -1, 0, 1, 2, 2, 1, 0, -1, -1];
const courierBob = [0, 1, 1, 0, -1, -1];

function messengerFrame(phase: number) {
  const frame = new Uint8Array(spriteSize * spriteSize);
  const bob = courierBob[phase % 6];
  const otherSide = (phase + 6) % 12;
  courierLeg(frame, otherSide, 20 + bob, false);
  courierArm(frame, otherSide, bob, false);
  courierLeg(frame, phase, 20 + bob, true);

  const flutter = (lag: number) => scarfWave[(phase + lag) % 12];
  const hem: Point[] = [
    [2, 11 + flutter(0)], [5, 12 + flutter(2)], [9, 12 + flutter(5)],
    [12, 11 + flutter(7)], [16, 11 + bob],
  ];
  stroke(frame, hem, 3);
  stroke(frame, [[2, hem[0][1] + 1], [1, hem[0][1] + 2]], 1);
  dot(frame, 5, hem[1][1], 2);
  dot(frame, 9, hem[2][1], 2);

  stamp(frame, 10, 11 + bob, jacket);
  stamp(frame, 6, 16 + Math.max(0, bob), dispatchBag);
  stamp(frame, 12, 1 + bob, capAndFace);
  stamp(frame, 14, 10 + bob, [" ######", "##....##", " ######"]);
  courierArm(frame, phase, bob, true);
  return paperEdge(frame);
}

export const messenger: Actor = {
  name: "Messenger",
  stride: 24,
  frames: Array.from({ length: 12 }, (_, phase) => messengerFrame(phase)),
};

const haunches = [
  "   ######      ###",
  "  #########  #####",
  " #################",
  " #################",
  "##################",
  "##################",
  " #########..#####",
  "  #####     #####",
];

const catFace = [
  "  #      #",
  "  ##    ##",
  "  ###  ###",
  "  ##.#####",
  "  #########",
  "  ###..##.#",
  "   ###.####",
  "   #####.##",
  "    ###...#",
  "     ######",
];

// The hind paw approaches the print just vacated by the forepaw.
const catStep: ReadonlyArray<readonly [reach: number, lift: number]> = [
  [4, 0], [3, 0], [1, 0], [0, 0], [-2, 0], [-3, 0],
  [-5, 1], [-5, 3], [-3, 4], [0, 4], [2, 3], [4, 1],
];

function catLeg(frame: Uint8Array, phase: number, front: boolean, near: boolean, bob: number) {
  const [reach, lift] = catStep[phase];
  const rootX = front ? 21 : 10;
  const paw: Point = [rootX + reach, 30 - lift];
  const root: Point = [rootX, 22 + bob];
  const joint: Point = front
    ? [rootX + Math.min(0, Math.round(reach / 2)), 25 + bob]
    : [rootX + 2 + Math.round(reach / 3), 24 + bob];
  const ankle: Point = [paw[0] - (front ? 0 : 1), paw[1] - 2];
  stroke(frame, [root, joint], front ? 3 : 4);
  stroke(frame, [joint, ankle, paw], 2);
  stroke(frame, [paw, [paw[0] + 2, paw[1]]], 2);
  if (near) {
    dot(frame, joint[0] - 1, joint[1], 2);
    dot(frame, paw[0] + 1, paw[1] - 1, 2);
  }
}

const tailSway = [0, 1, 1, 2, 2, 1, 0, -1, -1, -2, -2, -1];

function catFrame(phase: number) {
  const frame = new Uint8Array(spriteSize * spriteSize);
  const bob = [0, 0, 0, -1, -1, 0][phase % 6];
  const tail = (lag: number) => tailSway[(phase + lag) % 12];
  const bend: Point = [3 + Math.round(tail(3) / 2), 14 + bob];
  const crown: Point = [5 + tail(0), 8 + Math.round(tail(4) / 2)];
  stroke(frame, [[9, 21 + bob], [5, 19 + bob], bend], 3);
  stroke(frame, [bend, [bend[0], 11 + bob], crown, [crown[0] + 3, crown[1] - 1]], 2);
  stroke(frame, [[crown[0] + 3, crown[1] - 1], [crown[0] + 5, crown[1] + tail(2)]], 1);

  catLeg(frame, (phase + 6) % 12, false, false, bob);
  catLeg(frame, (phase + 4) % 12, true, false, bob);
  stamp(frame, 6, 16 + bob, haunches);
  catLeg(frame, phase, false, true, bob);
  catLeg(frame, (phase + 10) % 12, true, true, bob);
  const headY = 12 + (phase === 2 || phase === 8 ? 1 : 0);
  stamp(frame, 18, headY, catFace);
  stroke(frame, [[28, headY + 7], [30, headY + 6]], 1);
  dot(frame, 29, headY + 8, 1);
  return paperEdge(frame);
}

export const cat: Actor = {
  name: "Cat",
  stride: 18,
  frames: Array.from({ length: 12 }, (_, phase) => catFrame(phase)),
};
