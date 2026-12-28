const TURN = Math.PI * 2;
const INK = "#000";
const PAPER = "#fff";
const FRAME_WIDTH = 600;
const FRAME_HEIGHT = 400;
const FRAME_INSET = 10;

const PROFILES = [
  { openings: 5, pitch: 14, toothDepth: 0.13, shoulder: 0.22, tip: 0.16 },
  { openings: 7, pitch: 12, toothDepth: 0.1, shoulder: 0.26, tip: 0.24 },
  { openings: 4, pitch: 16, toothDepth: 0.18, shoulder: 0.31, tip: 0.19 },
] as const;

function disc(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  c.beginPath();
  c.arc(x, y, r, 0, TURN);
  c.fillStyle = color;
  c.fill();
}

function arc(
  c: CanvasRenderingContext2D,
  r: number,
  start: number,
  end: number,
  color: string,
  width = 1,
) {
  c.beginPath();
  c.arc(0, 0, r, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function screw(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  reverse = false,
) {
  const edge = reverse ? PAPER : INK;
  const face = reverse ? INK : PAPER;
  disc(c, x, y, r, edge);
  disc(c, x - r * 0.12, y - r * 0.15, r * 0.7, face);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = edge;
  c.fillRect(-r * 0.55, -0.5, r * 1.1, 1);
  c.restore();
}

function toothOutline(
  r: number,
  root: number,
  count: number,
  shoulder: number,
  tip: number,
) {
  const outline = new Path2D();
  const step = TURN / count;
  const corners = [
    [-0.5, root],
    [-shoulder, root],
    [-tip, r],
    [tip, r],
    [shoulder, root],
  ];

  for (let tooth = 0; tooth < count; tooth++) {
    for (const [phase, radius] of corners) {
      const a = (tooth + phase) * step;
      outline.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    }
  }

  outline.closePath();
  return outline;
}

function aperture(kind: number, r: number) {
  const path = new Path2D();

  if (kind === 1) {
    path.ellipse(r * 0.49, 0, r * 0.165, r * 0.145, 0, 0, TURN);
  } else if (kind === 2) {
    path.moveTo(r * 0.27, 0);
    path.quadraticCurveTo(r * 0.28, -r * 0.06, r * 0.55, -r * 0.23);
    path.quadraticCurveTo(r * 0.68, -r * 0.23, r * 0.68, 0);
    path.quadraticCurveTo(r * 0.68, r * 0.23, r * 0.55, r * 0.23);
    path.quadraticCurveTo(r * 0.28, r * 0.06, r * 0.27, 0);
  } else {
    path.moveTo(r * 0.33, -r * 0.08);
    path.quadraticCurveTo(r * 0.45, -r * 0.22, r * 0.58, -r * 0.26);
    path.quadraticCurveTo(r * 0.67, -r * 0.24, r * 0.67, -r * 0.07);
    path.quadraticCurveTo(r * 0.66, r * 0.1, r * 0.55, r * 0.25);
    path.quadraticCurveTo(r * 0.44, r * 0.29, r * 0.34, r * 0.14);
    path.quadraticCurveTo(r * 0.28, r * 0.04, r * 0.33, -r * 0.08);
  }

  path.closePath();
  return path;
}

function hatch(c: CanvasRenderingContext2D, r: number, angle: number) {
  c.save();
  c.rotate(angle);
  c.beginPath();

  for (let y = -r; y < r; y += 3) {
    c.moveTo(-r, y);
    c.lineTo(r, y);
  }

  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.stroke();
  c.restore();
}

export function drawWheel(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  kind: number,
): void {
  const profileIndex =
    ((Math.trunc(kind) % PROFILES.length) + PROFILES.length) % PROFILES.length;
  const profile = PROFILES[profileIndex];
  const toothCount = Math.max(10, Math.round((TURN * r) / profile.pitch));
  const root = r * (1 - profile.toothDepth);
  const rim = root - 2;
  const hole = aperture(profileIndex, r);

  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.lineCap = "butt";
  c.lineJoin = "round";

  c.fillStyle = INK;
  c.fill(toothOutline(r, root, toothCount, profile.shoulder, profile.tip));

  c.fillStyle = PAPER;
  c.fill(
    toothOutline(
      r - 1.5,
      root - 1.4,
      toothCount,
      profile.shoulder,
      profile.tip * 0.78,
    ),
  );
  arc(c, rim, 0, TURN, INK, 1.3);
  arc(c, rim - 2, 0.2 - angle, 1.72 - angle, INK, 2);
  arc(c, rim - 3.2, 3.6 - angle, 4.85 - angle, INK);

  c.beginPath();
  for (let tooth = 0; tooth < toothCount; tooth++) {
    const a = (TURN * (tooth + profile.tip * 0.61)) / toothCount;
    c.moveTo(Math.cos(a) * rim, Math.sin(a) * rim);
    c.lineTo(Math.cos(a) * (r - 1.9), Math.sin(a) * (r - 1.9));
  }
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.stroke();

  for (let opening = 0; opening < profile.openings; opening++) {
    const phase = (TURN * opening) / profile.openings;
    c.save();
    c.rotate(phase);
    c.fillStyle = PAPER;
    c.fill(hole);
    c.save();
    c.clip(hole);
    c.translate(0.9, 1.1);
    hatch(c, r, -angle - phase - Math.PI / 4);
    c.restore();
    c.lineWidth = 1.45;
    c.strokeStyle = INK;
    c.stroke(hole);

    c.rotate(Math.PI / profile.openings);
    c.beginPath();
    c.moveTo(r * 0.23, -0.7);
    c.quadraticCurveTo(r * 0.42, -r * 0.083, r * 0.66, -1.2);
    c.stroke();
    screw(c, r * 0.69, 0, Math.max(1.7, r * 0.037), 0.8 + phase);
    c.restore();
  }

  const hub = Math.max(6, r * 0.185);
  disc(c, 0, 0, hub, INK);
  disc(c, -0.5, -0.5, hub - 1.6, PAPER);
  arc(c, hub - 2.4, -0.17 - angle, 1.9 - angle, INK, 1.2);
  screw(c, 0, 0, hub * 0.56, 0.38);

  c.fillStyle = INK;
  c.fillRect(rim - 4.5, -1.15, 3.7, 2.3);
  c.restore();
}

function graduations(c: CanvasRenderingContext2D, length: number, t: number) {
  for (let x = 16; x < length - 14; x += 4) {
    const major = (x - 16) % 20 === 0;
    const middle = (x - 16) % 20 === 8;
    const height = major ? 5 : middle ? 3 : 2;
    c.fillRect(x, 8 - height, major ? 2 : 1, height);
  }

  const cursor =
    17 + Math.floor((((t * 21) % (length - 35)) + length - 35) % (length - 35));
  c.fillRect(cursor, 1, 3, 2);
}

export function drawFrame(c: CanvasRenderingContext2D, t: number): void {
  c.save();
  c.fillStyle = PAPER;
  c.fillRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
  c.fillStyle = INK;
  c.fillRect(0, 0, FRAME_WIDTH, 1);
  c.fillRect(0, FRAME_HEIGHT - 1, FRAME_WIDTH, 1);
  c.fillRect(0, 0, 1, FRAME_HEIGHT);
  c.fillRect(FRAME_WIDTH - 1, 0, 1, FRAME_HEIGHT);

  c.fillRect(0, FRAME_INSET - 2, FRAME_WIDTH, 2);
  c.fillRect(0, FRAME_HEIGHT - FRAME_INSET, FRAME_WIDTH, 2);
  c.fillRect(FRAME_INSET - 2, 0, 2, FRAME_HEIGHT);
  c.fillRect(FRAME_WIDTH - FRAME_INSET, 0, 2, FRAME_HEIGHT);

  graduations(c, FRAME_WIDTH, t);
  c.save();
  c.translate(FRAME_WIDTH, FRAME_HEIGHT);
  c.rotate(Math.PI);
  graduations(c, FRAME_WIDTH, t + 6);
  c.restore();
  c.save();
  c.translate(FRAME_WIDTH, 0);
  c.rotate(Math.PI / 2);
  graduations(c, FRAME_HEIGHT, t + 3);
  c.restore();
  c.save();
  c.translate(0, FRAME_HEIGHT);
  c.rotate(-Math.PI / 2);
  graduations(c, FRAME_HEIGHT, t + 10);
  c.restore();

  for (const x of [0, FRAME_WIDTH - FRAME_INSET]) {
    for (const y of [0, FRAME_HEIGHT - FRAME_INSET]) {
      c.fillRect(x, y, FRAME_INSET, FRAME_INSET);
      screw(c, x + 5, y + 5, 3.85, x === y ? Math.PI / 4 : -Math.PI / 4, true);
      c.fillStyle = INK;
    }
  }
  c.restore();
}
