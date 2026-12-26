type Color = '#000' | '#fff';
type Point = readonly [x: number, y: number];
type IsoPoint = readonly [along: number, across: number, height: number];

const BLACK = '#000';
const WHITE = '#fff';

function paint(
  c: CanvasRenderingContext2D,
  points: readonly Point[],
  fill?: Color,
  stroke?: Color,
  width = 1,
) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  for (const point of points.slice(1)) path.lineTo(...point);
  if (fill) {
    path.closePath();
    c.fillStyle = fill;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}

function dot(c: CanvasRenderingContext2D, [x, y]: Point, radius: number, color: Color) {
  const path = new Path2D();
  path.arc(x, y, radius, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill(path);
}

function isometric(c: CanvasRenderingContext2D, dx: number, dy: number) {
  // Both ground axes have a 2:1 run-to-rise ratio. Height always maps straight up.
  const project = ([along, across, height]: IsoPoint): Point => [
    dx * along - dy * across,
    (dy * along + dx * across) / 2 - height,
  ];

  return {
    project,
    face(points: readonly IsoPoint[], fill: Color, stroke?: Color) {
      paint(c, points.map(project), fill, stroke);
    },
    line(points: readonly IsoPoint[], color: Color, width = 1) {
      paint(c, points.map(project), undefined, color, width);
    },
  };
}

function prepare(c: CanvasRenderingContext2D) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash([]);
}

export function tram(
  c: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  t: number,
  night: boolean,
): void {
  prepare(c);
  const { project, face, line } = isometric(c, dx, dy);
  const side = dx * 8;
  const end = dy * 28;
  const leading = dy > 0;
  const lightsOn = t % (night ? 5 : 2.4) < (night ? 4.8 : 1.65);

  line([[-22, side - dx * 2, 4], [22, side - dx * 2, 4]], BLACK, 4);
  for (const along of [-19, -12, 12, 19]) {
    const wheel = project([along, side - dx, 3]);
    dot(c, wheel, 3.2, BLACK);
    dot(c, wheel, 1.3, WHITE);
    const spoke = t * 9 + along;
    dot(c, [wheel[0] + Math.cos(spoke), wheel[1] + Math.sin(spoke)], 0.6, BLACK);
  }

  face([[-28, side, 6], [28, side, 6], [28, side, 24], [-28, side, 24]], WHITE, BLACK);
  face([[end, -8, 6], [end, 8, 6], [end, 8, 24], [end, -8, 24]], WHITE, BLACK);
  face([[-27, side, 7], [27, side, 7], [27, side, 12], [-27, side, 12]], BLACK);
  face([[end, -8, 7], [end, 8, 7], [end, 8, 12], [end, -8, 12]], BLACK);
  line([[-26, side, 10], [26, side, 10]], WHITE);

  for (const [index, along] of [-23, -15, -7, 1, 9, 17, 23].entries()) {
    const half = index === 5 || index === 6 ? 2 : 3;
    face([
      [along - half, side, 14], [along + half, side, 14],
      [along + half, side, 22], [along - half, side, 22],
    ], BLACK);
    if (index < 5 && index !== 2) {
      const head = along + (index % 2 - 0.5) * 2;
      dot(c, project([head, side, 18.5]), 1.25, WHITE);
      line([[head - 1.3, side, 15], [head + 1.3, side, 15]], WHITE, 1.6);
    } else {
      line([[along - half + 1, side, 21], [along - half + 1, side, 19]], WHITE);
    }
  }
  line([[14, side, 6], [14, side, 24]], BLACK);
  line([[26, side, 6], [26, side, 24]], BLACK);
  line([[20, side, 12], [20, side, 23]], BLACK);

  for (const across of [-3.8, 3.8]) {
    face([
      [end, across - 2.8, 14], [end, across + 2.8, 14],
      [end, across + 2.8, 22], [end, across - 2.8, 22],
    ], BLACK);
    line([[end, across - 1.8, 21], [end, across - 1.8, 18]], WHITE);
    if (!leading) dot(c, project([end, across, 9]), 0.8, lightsOn ? WHITE : BLACK);
  }
  if (leading) {
    const lamp = project([end, 0, 10]);
    dot(c, lamp, 2.3, BLACK);
    dot(c, lamp, lightsOn ? 1.65 : 0.75, WHITE);
  }

  face([[-28, -8, 24], [28, -8, 24], [28, 8, 24], [-28, 8, 24]], WHITE, BLACK);
  face([[-28, side, 24], [28, side, 24], [25, side * 0.7, 27], [-25, side * 0.7, 27]], WHITE, BLACK);
  face([[end, -8, 24], [end, 8, 24], [dy * 25, 5.6, 27], [dy * 25, -5.6, 27]], WHITE, BLACK);
  face([[-25, -5.6, 27], [25, -5.6, 27], [25, 5.6, 27], [-25, 5.6, 27]], WHITE, BLACK);
  line([[-21, 0, 27], [-14, 0, 27]], BLACK, 2);
  line([[14, 0, 27], [21, 0, 27]], BLACK, 2);
  line([[-6, 0, 27], [6, 0, 27]], BLACK, 2.5);
  line([[0, -2, 27], [0, 2, 27]], BLACK, 2.5);
  face([[-2, 0, 28], [-6, 0, 34], [2, 0, 39], [6, 0, 33]], WHITE, BLACK);
  line([[2, -4, 39], [2, 4, 39]], BLACK, 1.5);
  c.restore();
}

export function walker(
  c: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  t: number,
  variant: number,
): void {
  prepare(c);
  const style = ((Math.trunc(variant) % 4) + 4) % 4;
  const phase = t * (style === 3 ? 15 : 10) + style * 1.3;
  const stride = Math.sin(phase);
  const step = (along: number, height: number): Point => [
    along * dx,
    (along * dy) / 2 - height,
  ];

  if (style === 3) {
    for (const along of [-3, 0, 2, 4]) {
      const swing = along % 4 === 0 ? stride : -stride;
      paint(c, [step(along, 3.5), step(along + swing, Math.max(0, swing))], undefined, BLACK, 1.2);
    }
    paint(c, [step(-3, 4), step(-5, 5), step(-6, 6 + stride)], undefined, BLACK, 1.2);
    paint(c, [step(-4, 2), step(-4, 5), step(2, 6), step(4, 5), step(3, 2)], WHITE, BLACK);
    paint(c, [step(2, 5), step(2.5, 8), step(4.5, 6.5), step(6, 6), step(5.5, 4), step(3.5, 4)], BLACK);
    dot(c, step(4.3, 6), 0.5, WHITE);
    c.restore();
    return;
  }

  const bob = Math.abs(stride) * 0.65;
  const hips = style === 1 ? 6 : 5.5;
  for (const swing of [-stride, stride]) {
    paint(
      c,
      [step(0, hips + bob), step(swing, 3), step(swing * 2, Math.max(swing, 0))],
      undefined,
      BLACK,
      1.4,
    );
    paint(c, [step(swing * 2, Math.max(swing, 0)), step(swing * 2 + 0.8, Math.max(swing, 0))], undefined, BLACK);
  }
  const shoulder = 9.5 + bob;
  const head = 12 + bob;

  if (style === 1) {
    paint(c, [step(-1.3, shoulder), step(1.2, shoulder), step(2, hips), step(-2.2, hips)], BLACK);
    dot(c, step(-1.3, head - 0.3), 1.7, BLACK);
    dot(c, step(0.5, head), 1.8, WHITE);
    dot(c, step(0.5, head), 1.3, BLACK);
    paint(c, [step(-1, shoulder - 0.5), step(-stride * 1.1, 6.8 + bob)], undefined, WHITE);
    paint(c, [step(1, shoulder), step(1 + stride * 1.3, 7)], undefined, BLACK);
  } else {
    paint(c, [step(-1.5, shoulder), step(1.6, shoulder), step(1.3, hips), step(-1.4, hips)], WHITE, BLACK);
    dot(c, step(0.4, head), 1.65, BLACK);
    if (style === 0) {
      paint(c, [step(-2, head + 1), step(2.5, head + 1)], undefined, BLACK, 1.25);
      paint(c, [step(-1, shoulder), step(-2.5, 8 + bob), step(-2.5 - stride, 6.8)], undefined, BLACK);
      paint(c, [step(1, shoulder), step(1.4 + stride * 1.5, 7)], undefined, BLACK);
    } else {
      const umbrella = (x: number, y: number): Point => [x * dx, y - bob];
      paint(c, [step(1, shoulder), umbrella(3.3, -9), umbrella(3.3, -14)], undefined, BLACK);
      paint(c, [
        umbrella(-2, -13.1), umbrella(-0.2, -15.4), umbrella(2.8, -16.3),
        umbrella(5.8, -15.5), umbrella(7, -13.1),
        umbrella(4.7, -13.7), umbrella(3.4, -13.1), umbrella(1.3, -13.7),
      ], WHITE, BLACK);
      paint(c, [umbrella(0.6, -13.6), umbrella(2.8, -16.2), umbrella(4.7, -13.7)], undefined, BLACK, 0.7);
    }
  }
  c.restore();
}

export function ferry(
  c: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  t: number,
  night: boolean,
): void {
  prepare(c);
  const { project, face, line } = isometric(c, dx, dy);
  const deck: IsoPoint[] = [
    [-27, -5, 7], [-22, -9, 7], [16, -10.5, 7], [23, -6.5, 7],
    [27, 0, 7], [23, 6.5, 7], [16, 10.5, 7], [-22, 9, 7], [-27, 5, 7],
  ];

  for (let i = 0; i < 5; i++) {
    const drift = ((t * 8 + i * 5) % 25 + 25) % 25;
    const aft = -24 - drift;
    const spread = 4 + drift * 0.28;
    for (const side of [-1, 1]) {
      line([[aft + 5, side * (spread - 1), 0], [aft, side * spread, 0]], BLACK, 1.6);
      line([[aft + 4, side * (spread - 1), 0], [aft, side * spread, 0]], WHITE);
    }
  }

  for (let i = 0; i < deck.length; i++) {
    const from = deck[i];
    const to = deck[(i + 1) % deck.length];
    if (project(to)[0] >= project(from)[0]) continue;
    const waterline = ([along, across]: IsoPoint): IsoPoint => [along * 0.9, across * 0.74, 0];
    face([from, to, waterline(to), waterline(from)], BLACK);
    line([[from[0] * 0.96, from[1] * 0.9, 4], [to[0] * 0.96, to[1] * 0.9, 4]], WHITE);
  }
  face(deck, WHITE, BLACK);
  line([[-25, -3, 7], [-25, 3, 7]], BLACK);
  line([[20, -3, 7], [24, 0, 7], [20, 3, 7]], BLACK);

  const side = dx * 6;
  const end = dy > 0 ? 13 : -18;
  face([[-18, side, 7], [13, side, 7], [13, side, 19], [-18, side, 19]], WHITE, BLACK);
  face([[end, -6, 7], [end, 6, 7], [end, 6, 19], [end, -6, 19]], WHITE, BLACK);
  face([[-19, -7, 19], [14, -7, 19], [14, 7, 19], [-19, 7, 19]], WHITE, BLACK);
  for (const along of [-14, -8, -2, 4, 10]) {
    const window = project([along, side, 13]);
    dot(c, window, 2.1, BLACK);
    dot(c, window, night ? 1.35 : 0.55, WHITE);
  }
  for (const across of [-3, 3]) {
    face([[end, across - 2, 11], [end, across + 2, 11], [end, across + 2, 16], [end, across - 2, 16]], BLACK);
    if (night) dot(c, project([end, across, 13.5]), 1, WHITE);
  }
  line([[4, -3.5, 20], [10, -3.5, 20], [10, 3.5, 20], [4, 3.5, 20], [4, -3.5, 20]], BLACK);
  const stack = project([-8, 0, 28]);
  const base = project([-8, 0, 19]);
  paint(c, [[stack[0] - 2.5, stack[1]], [stack[0] + 2.5, stack[1]], [base[0] + 2, base[1]], [base[0] - 2, base[1]]], BLACK);
  paint(c, [[stack[0] - 2, stack[1] + 3], [stack[0] + 2, stack[1] + 3]], undefined, WHITE);
  paint(c, [[stack[0] - 3, stack[1]], [stack[0] + 3, stack[1]]], undefined, BLACK, 1.4);
  for (let i = 0; i < 4; i++) {
    const age = ((t * 1.3 + i * 0.25) % 1 + 1) % 1;
    const puff = project([-8 - age * 11, Math.sin(age * 5) * 2, 30 + age * 11]);
    const radius = 1 + age * 1.5;
    dot(c, puff, radius, BLACK);
    if (age > 0.27) dot(c, puff, radius - 0.75, WHITE);
  }
  c.restore();
}
