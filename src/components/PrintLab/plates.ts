type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;

function line(c: Pen, ...points: number[]) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}

function disk(c: Pen, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, PI * 2);
  c.fill();
}

function leaf(c: Pen, side: number, lift: number) {
  c.save();
  c.translate(240 - side * 116, 211);
  c.scale(side, 1);
  c.rotate(-lift);
  c.fillRect(0, -6, 116, 6);
  c.fillRect(0, -13, 116, 1);
  for (let i = 1; i < 116; i += 3) c.fillRect(i, -12, 1, 6);
  c.lineWidth = 2;
  line(c, 0, 18, 8, 18, 116, 0);
  for (let i = 2; i < 103; i += 12) {
    line(c, i, 0, i + 5, 18 - i * 0.16, i + 12, 0);
  }
  for (let i = 7; i <= 106; i += 47) {
    c.fillRect(i, -33, 2, 28);
    c.fillRect(i - 2, -30, 6, 2);
    c.fillRect(i - 1, -35, 4, 5);
    c.fillRect(i, -37, 2, 2);
    c.fillStyle = "white";
    disk(c, i + 1, -33, 1.5);
    c.fillStyle = "black";
  }
  c.restore();
}

function palace(c: Pen, x: number, y: number, r: number) {
  c.fillRect(x - r, y, r * 2, 188 - y);
  disk(c, x, y, r);
  c.fillRect(x - 2, y - r - 6, 5, 8);
  c.fillRect(x, y - r - 14, 1, 11);
  c.fillRect(x - 3, y - r - 11, 7, 1);
  c.fillStyle = "white";
  for (let i = -r + 2; i < r; i += 4) c.fillRect(x + i, y + 4, 2, 10);
  for (let i = 2; i < r; i += 4)
    line(c, x + i, y - 1, x + i * 0.9, y - r * 0.44, x + i * 0.5, y - r * 0.77);
  c.fillRect(x - r, y, r * 2, 1);
  c.fillStyle = "black";
}

const matrix = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function randomSource(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function makeSky(c: Pen, seed: number) {
  const rand = randomSource(seed);
  const image = c.createImageData(480, 190);
  image.data.fill(255);
  const threshold = new Float32Array(480 * 190);
  // Offset each dither cell once so a reduced preview cannot alias the sky into broad stripes.
  const cells = new Uint8Array(240);
  for (let j = 0; j < 190; j++) {
    if (j % 2 === 0) {
      for (let k = 0; k < cells.length; k++) cells[k] = Math.floor(rand() * 16);
    }
    for (let i = 0; i < 480; i++) {
      const tone = matrix[(j % 4) * 4 + (i % 4)] ^ cells[i >> 1];
      threshold[j * 480 + i] = (tone - 14 + j * 0.082 - (rand() - 0.5) * 1.8) / 1.35;
    }
  }
  return { image, threshold, seed };
}

const skies = new WeakMap<Pen, ReturnType<typeof makeSky>>();

function drawSky(c: Pen, t: number, x: number, y: number, seed: number) {
  let sky = skies.get(c);
  if (sky?.seed !== seed) {
    sky = makeSky(c, seed);
    skies.set(c, sky);
  }
  const { image, threshold } = sky;
  const mx = 182 + 116 * x,
    my = 86 + y * 24;
  for (let i = 0; i < 480; i++) {
    const phase = sin(i * 0.042 + t * 0.2) + sin(i * 0.03 + seed);
    const drift = i * 0.015 + t * 0.12;
    const dx = i - mx;
    for (let j = 0; j < 190; j++) {
      const pixel = i + j * 480;
      const dy = j - my;
      const moon = dx * dx + dy * dy < 69 * 69;
      const dark = !moon &&
        sin(j * 0.21 + phase) * 0.5 + sin(drift + j * 0.14) > threshold[pixel];
      const k = pixel * 4;
      image.data[k] = image.data[k + 1] = image.data[k + 2] = dark ? 0 : 255;
    }
  }
  c.putImageData(image, 0, 0);
}

export function harbor(c: Pen, t: number, x: number, y: number, seed: number) {
  drawSky(c, t, x, y, seed);
  const rand = randomSource(seed);
  c.fillStyle = "white";
  for (let i = 0; i < 23; i++) {
    const a = rand() * 480,
      b = rand() * 72;
    if (sin(t * 2 + i) > 0.3) c.fillRect(a - 2, b, 5, 1);
    c.fillRect(a, b - 2, 1, 5);
  }
  c.fillStyle = "black";
  for (let i = 0; i < 480;) {
    const w = 9 + Math.floor(rand() * 20),
      h = 12 + Math.floor(rand() * 19) + Math.abs(i - 240) * 0.065;
    const top = Math.round(188 - h);
    c.fillRect(i, top, w, 188 - top);
    c.fillRect(i - 2, top + 3, w + 4, 2);
    c.fillRect(i + 4, top - 5, 3, 5);
    c.fillStyle = "white";
    for (let a = i + 2; a < i + w - 1; a += 4)
      for (let b = top + 7; b < 185; b += 6)
        if (rand() > 0.36) c.fillRect(a, b, 2, 3);
    c.fillStyle = "black";
    i += w;
  }
  palace(c, 54, 121, 22);
  palace(c, 22, 135, 8);
  palace(c, 85, 135, 8);
  palace(c, 320, 153, 11);
  const spire = 409;
  for (let i = 0; i < 4; i++) {
    const w = 11 - i * 2;
    c.fillRect(spire - w, 141 - i * 12, w * 2, 11);
    c.fillRect(spire - 3, 139 - i * 12, 6, 15);
  }
  c.beginPath();
  c.moveTo(spire, 43);
  c.lineTo(spire + 4, 105);
  c.lineTo(spire - 4, 105);
  c.fill();
  c.fillRect(spire - 4, 50, 9, 1);
  for (let i = 0; i < 6; i++) {
    const a = 168 + rand() * 120 + sin(t * 0.42 + i) * 25,
      b = 42 + rand() * 45 + cos(t + i * 4) * 6;
    const flap = 3 + sin(t * 3 + i) * 2;
    c.lineWidth = 1.6;
    line(c, a - 6, b - flap, a - 2, b - 2, a, b, a + 2, b - 2, a + 6, b - flap);
  }
  c.fillRect(0, 187, 480, 3);
  c.fillStyle = "white";
  c.fillRect(0, 190, 480, 57);
  c.fillStyle = "black";
  for (let i = 0; i < 400; i++)
    c.fillRect(rand() * 480, 191 + rand() * 54, rand() * 13, 1);
  for (const side of [1, -1]) {
    leaf(c, side, 1.21 * (1 - y));
    c.save();
    c.translate(side === 1 ? 0 : 480, 0);
    c.scale(side, 1);
    c.fillRect(0, 205, 127, 11);
    c.fillRect(105, 209, 29, 25);
    c.fillRect(102, 229, 35, 6);
    for (let i = 0; i < 124; i += 3) c.fillRect(i, 199, 1, 8);
    c.fillRect(0, 198, 124, 1);
    for (let i = 0; i < 4; i++) {
      c.fillRect(10 + i * 28, 172, 2, 34);
      disk(c, 11 + i * 28, 171, 3);
    }
    c.fillStyle = "white";
    for (let i = 0; i < 4; i++) c.fillRect(109, 215 + i * 4, 20, 1);
    c.fillRect(0, 207, 114, 1);
    c.fillStyle = "black";
    c.restore();
  }
  const bx = 44 + x * 392 + sin(t * 0.6) * 4;
  c.save();
  c.translate(Math.round(bx), Math.round(243 + sin(t * 1.8) * 1.5));
  c.fillRect(-28, -7, 57, 7);
  c.fillRect(-22, -14, 39, 7);
  c.fillRect(-14, -19, 21, 6);
  c.fillRect(-9, -25, 2, 8);
  c.fillRect(-15, -25, 7, 3);
  for (let j = 0; j < 6; j++) c.fillRect(-28 + j, j, 57 - 2 * j, 1);
  c.fillStyle = "white";
  c.fillRect(-27, -5, 54, 2);
  for (let i = -20; i < 16; i += 6) c.fillRect(i, -12, 4, 3);
  c.restore();
  for (let j = 0; j < 72; j++) {
    const dx = (3 + 0.12 * j) * sin(j * 3 + t * 2) + sin(j + t) * 3;
    c.drawImage(
      c.canvas,
      0,
      247 - j * 2,
      480,
      1,
      Math.round(dx) - 14,
      248 + j,
      508,
      1,
    );
    c.fillStyle = j % 3 ? "black" : "white";
    for (let k = 0; k < 8; k++)
      c.fillRect(rand() * 480 + dx, 248 + j, rand() * 25, 1);
  }
}

const typeWidth = 370;

function makeLettering(text: string) {
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d")!;
  const font = "1000 130px Arial Black, Arial, sans-serif";
  pen.font = font;
  const metrics = pen.measureText(text);
  const width = Math.max(1, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight);
  const height = Math.ceil(metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent) + 8;
  sheet.width = typeWidth * 2;
  sheet.height = height * 4;
  pen.font = font;
  pen.strokeStyle = "white";
  pen.setTransform((sheet.width - 16) / width, 0, 0, 2, 8, 8);
  for (const face of [false, true]) {
    pen.lineWidth = face ? 2.5 : 1.55;
    pen.fillStyle = face ? "white" : "black";
    pen.strokeText(text, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);
    pen.fillText(text, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);
    pen.translate(0, height);
  }
  return { text, sheet, height };
}

const lettering = new WeakMap<Pen, ReturnType<typeof makeLettering>>();

export function typeWave(
  c: Pen,
  t: number,
  x: number,
  y: number,
  seed: number,
  text: string,
) {
  let stamp = lettering.get(c);
  if (stamp?.text !== text) {
    stamp = makeLettering(text);
    lettering.set(c, stamp);
  }
  const { sheet, height } = stamp;
  c.fillStyle = "black";
  c.fillRect(0, 0, 480, 320);
  const angle = (x - 0.5) * 0.8;
  const cosine = cos(angle);
  const sine = sin(angle);
  const halfWidth = (typeWidth * cosine + height * Math.abs(sine)) / 2;
  const halfHeight = (typeWidth * Math.abs(sine) + height * cosine) / 2;
  const phase = t * 1.3 + seed;
  const stretch = 70 + y * 122;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const layers = [];
  for (let i = 30; i >= 0; i--) {
    const s = i / 30;
    const dx = sin(phase + s * 3.4) * stretch * 0.64;
    const dy = (s - 0.5) * stretch;
    const size = 0.87 - 0.36 * s + 0.1 * cos(phase + s * 4);
    const cx = dx * cosine - dy * sine;
    const cy = dx * sine + dy * cosine;
    left = Math.min(left, cx - halfWidth * size);
    right = Math.max(right, cx + halfWidth * size);
    top = Math.min(top, cy - halfHeight * size);
    bottom = Math.max(bottom, cy + halfHeight * size);
    layers.push({ dx, dy, size, face: i === 0 });
  }

  const scale = Math.min(1, 456 / (right - left), 296 / (bottom - top));
  c.translate(240, 160);
  c.scale(scale, scale);
  c.translate(-(left + right) / 2, -(top + bottom) / 2);
  c.rotate(angle);
  c.imageSmoothingEnabled = true;
  for (const { dx, dy, size, face } of layers) {
    const w = size * typeWidth;
    const h = size * height;
    c.drawImage(
      sheet, 0, face ? height * 2 : 0, sheet.width, height * 2,
      dx - w / 2, dy - h / 2, w, h,
    );
  }
}

export function ink(c: Pen, inverse: boolean) {
  const img = c.getImageData(0, 0, 480, 320);
  for (let i = 0; i < img.data.length; i += 4) {
    const tone = img.data[i] > 127 !== inverse ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = tone;
  }
  c.putImageData(img, 0, 0);
}
