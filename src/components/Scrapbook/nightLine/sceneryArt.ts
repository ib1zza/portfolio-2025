export const width = 2304;
export const height = 448;
export const shore = 270;

export function engraver(ctx: CanvasRenderingContext2D) {
  let seed = 1984;
  const random = (n: number) => {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed * n / 2147483647);
  };

  function rect(x: number, y: number, w: number, h: number, color = "#000") {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function disc(x: number, y: number, r: number, color = "#000") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function shape(drawing: string, color = "#000") {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(drawing));
  }

  function stroke(drawing: string, color = "#fff", size = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke(new Path2D(drawing));
  }

  function local(x: number, y: number, draw: () => void, sx = 1, sy = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  }

  function pair(draw: () => void) {
    draw();
    local(0, 0, draw, -1);
  }

  return { ctx, random, rect, disc, shape, stroke, local, pair };
}

export type Plate = ReturnType<typeof engraver>;

const screen = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function reflections({ ctx, rect, random }: Plate) {
  const skyline = ctx.getImageData(0, 0, width, shore).data;
  rect(0, shore, width, height - shore);
  for (let y = shore + 2; y < height; y += 3) {
    const depth = y - shore;
    const reflectedY = shore - 3 - Math.floor(depth * 0.9);
    for (let x = 0; x < width; ) {
      const length = 4 + random(11 + depth / 8);
      const shift = random(13 + depth * 0.56) - Math.floor(6 + depth * 0.28);
      const source = reflectedY * width + (x + width + shift) % width;
      if (random(324) < skyline[source * 4]) {
        const thickness = 1 + random(2);
        rect(x, y, length, thickness, "#fff");
        if (x + length > width) rect(x - width, y, length, thickness, "#fff");
      }
      x += length;
    }
  }
}

export function develop({ ctx }: Plate) {
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const cell = ((y >> 1) & 3) * 4 + ((x >> 1) & 3);
      const bit = data[i] > 8 + screen[cell] * 16 ? 255 : 0;
      data[i] = data[i + 1] = data[i + 2] = bit;
    }
  }
  ctx.putImageData(frame, 0, 0);
}
