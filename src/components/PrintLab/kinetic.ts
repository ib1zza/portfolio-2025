const WIDTH = 480;
const HEIGHT = 320;
const STRIDE = 6;
const TURNS = 300;
const SIDES = 20;
const RIBS = 72;
const TAU = Math.PI * 2;

type Frame = {
  image: ImageData;
  model: Float32Array;
  projected: Float32Array;
  depth: Float32Array;
  engraving: Float32Array;
  seed: number;
};

const frames = new WeakMap<CanvasRenderingContext2D, Frame>();

function buildKnot(seed: number) {
  const mesh = new Float32Array((TURNS + 1) * (SIDES + 1) * STRIDE);
  const phase = seed * 2.39996323;
  const lobe = 38 + 4 * Math.cos(phase);
  const wire = 15 + 2 * Math.sin(phase * 2);

  for (let turn = 0; turn <= TURNS; turn += 1) {
    const u = (turn / TURNS) * TAU;
    const orbit = 2 * u;
    const twist = 3 * u + phase;
    const radialX = Math.cos(orbit);
    const radialY = Math.sin(orbit);
    const radius = 81 + lobe * Math.cos(twist);
    const centerX = radius * radialX;
    const centerY = radius * radialY;
    const centerZ = lobe * Math.sin(twist);
    const radialSpeed = -3 * lobe * Math.sin(twist);
    const tangentX = radialSpeed * radialX - 2 * centerY;
    const tangentY = radialSpeed * radialY + 2 * centerX;
    const tangentZ = 3 * lobe * Math.cos(twist);
    const tangentLength = Math.hypot(tangentX, tangentY, tangentZ);

    const horizontalLength = Math.hypot(tangentX, tangentY);
    const nx = tangentY / horizontalLength;
    const ny = -tangentX / horizontalLength;
    const bx = (ny * tangentZ) / tangentLength;
    const by = (-nx * tangentZ) / tangentLength;
    const bz = horizontalLength / tangentLength;

    for (let side = 0; side <= SIDES; side += 1) {
      const v = (side / SIDES) * TAU;
      const aroundX = nx * Math.cos(v) + bx * Math.sin(v);
      const aroundY = ny * Math.cos(v) + by * Math.sin(v);
      const aroundZ = bz * Math.sin(v);
      const rib = Math.cos(RIBS * u + v);
      const thickness = wire + 1.1 * Math.cos(2 * v) + 1.4 * rib ** 3;
      const index = (turn * (SIDES + 1) + side) * STRIDE;
      mesh[index] = centerX + thickness * aroundX;
      mesh[index + 1] = centerY + thickness * aroundY;
      mesh[index + 2] = centerZ + thickness * aroundZ;
      mesh[index + 3] = aroundX;
      mesh[index + 4] = aroundY;
      mesh[index + 5] = aroundZ;
    }
  }

  return mesh;
}

function project(frame: Frame, time: number, x: number, y: number) {
  const pitch = -0.51 + (y - 0.5) * 1.35 + Math.sin(time * 0.43) * 0.16;
  const yaw = 0.22 + (x - 0.5) * 1.6 + Math.sin(time * 0.32) * 0.38;
  const roll = -0.18 + time * 0.16;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  const { model, projected } = frame;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;

  for (let index = 0; index < model.length; index += STRIDE) {
    const px = model[index] * cosYaw + model[index + 2] * sinYaw;
    const pz = model[index + 2] * cosYaw - model[index] * sinYaw;
    const py = model[index + 1] * cosPitch - pz * sinPitch;
    const depth = model[index + 1] * sinPitch + pz * cosPitch;
    const scale = 720 / (720 - depth);
    const nx = model[index + 3] * cosYaw + model[index + 5] * sinYaw;
    const nz = model[index + 5] * cosYaw - model[index + 3] * sinYaw;
    const ny = model[index + 4] * cosPitch - nz * sinPitch;
    const lightX = nx * cosRoll - ny * sinRoll;
    const lightY = nx * sinRoll + ny * cosRoll;
    const lightZ = model[index + 4] * sinPitch + nz * cosPitch;
    const vertex = index / STRIDE;

    const screenX = (px * cosRoll - py * sinRoll) * scale * 1.24;
    const screenY = -(px * sinRoll + py * cosRoll) * scale;
    left = Math.min(left, screenX);
    right = Math.max(right, screenX);
    top = Math.min(top, screenY);
    bottom = Math.max(bottom, screenY);
    projected[index] = screenX;
    projected[index + 1] = screenY;
    projected[index + 2] = depth;
    projected[index + 3] = Math.floor(vertex / (SIDES + 1)) / TURNS;
    projected[index + 4] = (vertex % (SIDES + 1)) / SIDES;
    projected[index + 5] = 0.57 * lightZ + 0.63 * lightY - 0.52 * lightX;
  }

  const offsetX = (WIDTH - left - right) / 2;
  const offsetY = (HEIGHT - top - bottom) / 2;
  for (let index = 0; index < projected.length; index += STRIDE) {
    projected[index] += offsetX;
    projected[index + 1] += offsetY;
  }
}

function rasterize(frame: Frame, a: number, b: number, c: number) {
  const { projected, depth, engraving } = frame;
  const ax = projected[a];
  const ay = projected[a + 1];
  const bx = projected[b] - ax;
  const by = projected[b + 1] - ay;
  const cx = projected[c] - ax;
  const cy = projected[c + 1] - ay;
  const area = bx * cy - by * cx;

  if (Math.abs(area) < 0.001) return;

  const left = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx) - 0.5));
  const right = Math.min(WIDTH - 1, Math.floor(ax + Math.max(0, bx, cx) - 0.5));
  const top = Math.max(0, Math.ceil(ay + Math.min(0, by, cy) - 0.5));
  const bottom = Math.min(
    HEIGHT - 1,
    Math.floor(ay + Math.max(0, by, cy) - 0.5),
  );
  const inverse = 1 / area;

  for (let row = top; row <= bottom; row += 1) {
    const dy = row + 0.5 - ay;
    for (let column = left; column <= right; column += 1) {
      const dx = column + 0.5 - ax;
      const wb = (dx * cy - dy * cx) * inverse;
      const wc = (bx * dy - by * dx) * inverse;
      const wa = 1 - wb - wc;
      if (wa < 0 || wb < 0 || wc < 0) continue;

      const pixel = row * WIDTH + column;
      const z =
        wa * projected[a + 2] + wb * projected[b + 2] + wc * projected[c + 2];
      if (z <= depth[pixel]) continue;

      depth[pixel] = z;
      const surface = pixel * 3;
      engraving[surface] =
        wa * projected[a + 3] + wb * projected[b + 3] + wc * projected[c + 3];
      engraving[surface + 1] =
        wa * projected[a + 4] + wb * projected[b + 4] + wc * projected[c + 4];
      engraving[surface + 2] =
        wa * projected[a + 5] + wb * projected[b + 5] + wc * projected[c + 5];
    }
  }
}

function printEngraving(frame: Frame) {
  const { depth, engraving, image } = frame;
  const pixels = image.data;
  pixels.fill(255);

  for (let row = 1; row < HEIGHT - 1; row += 1) {
    for (let column = 1; column < WIDTH - 1; column += 1) {
      const pixel = row * WIDTH + column;
      const z = depth[pixel];
      if (z === -Infinity) continue;

      // Depth jumps expose both the outer contour and the edges of overlapping turns.
      const boundary =
        z -
        Math.min(
          depth[pixel - 1],
          depth[pixel + 1],
          depth[pixel - WIDTH],
          depth[pixel + WIDTH],
        );
      const u = engraving[pixel * 3];
      const v = engraving[pixel * 3 + 1];
      const light = engraving[pixel * 3 + 2];
      const wire = (u * RIBS + v + 0.5) % 1;
      const crosshatch = (u * 96 + (1 - v) * 5) % 1;
      const stipple = (column + row * 2) % 5 === 0;

      if (
        boundary > 8 ||
        wire < Math.max(0.06, 0.22 - light * 0.41) ||
        (light < -0.18 && crosshatch < 0.11 - light * 0.21) ||
        (light < 0.23 && stipple && crosshatch < 0.42 - light * 0.55)
      ) {
        pixels[pixel * 4] = 0;
        pixels[pixel * 4 + 1] = 0;
        pixels[pixel * 4 + 2] = 0;
      }
    }
  }
}

export function drawKnot(
  ctx: CanvasRenderingContext2D,
  t: number,
  x: number,
  y: number,
  seed: number,
): void {
  let frame = frames.get(ctx);
  if (!frame) {
    const model = buildKnot(seed);
    frame = {
      image: ctx.createImageData(WIDTH, HEIGHT),
      model,
      projected: new Float32Array(model.length),
      depth: new Float32Array(WIDTH * HEIGHT),
      engraving: new Float32Array(WIDTH * HEIGHT * 3),
      seed,
    };
    frames.set(ctx, frame);
  }
  if (frame.seed !== seed) {
    frame.model = buildKnot(seed);
    frame.seed = seed;
  }

  project(frame, t, x, y);
  frame.depth.fill(-Infinity);
  const row = (SIDES + 1) * STRIDE;
  for (let turn = 0; turn < TURNS; turn += 1) {
    for (let side = 0; side < SIDES; side += 1) {
      const a = turn * row + side * STRIDE;
      rasterize(frame, a, a + row, a + row + STRIDE);
      rasterize(frame, a, a + row + STRIDE, a + STRIDE);
    }
  }

  printEngraving(frame);
  ctx.putImageData(frame.image, 0, 0);
}
