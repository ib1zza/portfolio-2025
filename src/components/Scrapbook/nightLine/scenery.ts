import { develop, engraver, height, reflections, shore, width, type Plate } from "./sceneryArt";

function sky({ ctx, rect, disc, shape, stroke, local, random }: Plate) {
  for (let x = 0; x < width; x += 8) {
    const phase = x / width * Math.PI * 2;
    const dusk = ctx.createLinearGradient(0, 0, 0, 228 + 33 * Math.sin(phase * 5));
    dusk.addColorStop(0, "#000");
    dusk.addColorStop(0.34 + 0.1 * Math.cos(phase * 3), "#0b0b0b");
    dusk.addColorStop(0.78, "#777");
    dusk.addColorStop(1, "#ddd");
    ctx.fillStyle = dusk;
    ctx.fillRect(x, 0, 8, shore);
  }

  for (const [x, y, radius, color] of [
    [394, 177, 130, "#fff"], [665, 182, 170, "#fff"], [984, 234, 180, "#ddd"],
    [1405, 245, 220, "#fff"], [1762, 119, 122, "#fff"], [2104, 225, 146, "#ddd"],
  ] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 215; i++) {
    const x = random(width);
    const y = random(143);
    const r = i % 9 === 0 ? 3 + random(5) : random(2);
    rect(x - r, y, r * 2 + 2, 2, "#fff");
    rect(x, y - r, 2, r * 2 + 2, "#fff");
    if (r > 4) rect(x - 1, y - 1, 4, 4, "#fff");
  }

  const moonlight = ctx.createRadialGradient(151, 127, 78, 151, 127, 143);
  moonlight.addColorStop(0, "#eee");
  moonlight.addColorStop(1, "transparent");
  ctx.fillStyle = moonlight;
  ctx.fillRect(8, 0, 286, 270);
  disc(151, 127, 84, "#fff");

  for (const [x, y, sx, sy] of [
    [-106, 92, 0.58, 0.7], [width - 106, 92, 0.58, 0.7], [191, 157, 1.16, 1],
    [918, 72, -1.32, 1.1], [1104, 115, -0.75, 0.8], [1171, 150, 0.75, 0.45],
    [1633, 92, -0.65, 0.9], [1891, 130, 1.1, 0.7],
  ]) {
    local(x, y, () => {
      shape("M0 0 L57 -5 L81 -10 L134 -12 L204 -28 L235 -28 L293 -36 L242 -20 L162 -10 L118 -10 L116 -7 Z", "#888");
      shape("M96 -4 L208 -14 L248 -22 L330 -28 L226 -12 L268 -15 L196 -6 Z");
      stroke("M43 -9 L90 -14 M129 -17 L201 -32 M211 -20 L267 -30");
    }, sx, sy);
  }
  shape("M1165 34 L1266 7 L1172 35 Z M1171 39 L1208 29 L1188 36 Z", "#fff");
  disc(1165, 35, 3, "#fff");
  for (const [x, y, size] of [[169, 91, 1], [196, 114, 0.65], [154, 118, 0.55]]) {
    local(x, y, () => {
      shape("M-22 -8 Q-9 -10 0 -2 Q7 -14 24 -14 Q11 -11 2 4 L-3 3 Q-9 -6 -22 -8");
    }, size, size);
  }
  shape("M1914 209 L2007 97 L1928 209 Z M1913 209 L1862 132 L1920 209 Z", "#ddd");
  shape("M1191 207 L1157 140 L1199 209 Z M1195 207 L1291 91 L1204 207 Z", "#ddd");
}

function roofs({ rect, shape, stroke, random, local }: Plate) {
  for (let x = 0; x < width; x += 16) {
    const h = random(25) + 32;
    rect(x, shore - h, 16, h);
    rect(x + 4, shore - h - random(8), 3, 9);
  }

  let x = -44;
  while (x < width - 44) {
    const w = Math.min(42 + random(86), width - 44 - x);
    const h = random(23) + 38;
    const draw = () => {
      rect(0, 0, w, h);
      rect(7, -13, 5, 10);
      shape(`M0 0 L8 -7 H${w - 8} L${w} 0 Z`);
      rect(1, 1, w - 3, 2, "#fff");
      rect(0, 7, w, 1, "#888");
      for (let i = 6; i < w - 6; i += 9) {
        stroke(`M${i} 16 v-4 q1 -3 3 0 v4`, "#ccc");
        rect(i, 20, 4, 7, random(3) ? "#eee" : "#333");
        if (h > 46) rect(i, 32, 3, 6, random(2) ? "#aaa" : "#000");
      }
    };
    local(x, shore - h, draw);
    if (x < 0) local(x + width, shore - h, draw);
    x += w;
  }
}

function spire({ rect, disc, shape, stroke, pair }: Plate) {
  rect(-1, 61, 2, 78);
  rect(-6, 66, 12, 2);
  shape("M0 77 L-16 65 L-13 72 L-8 73 L-11 74 L-6 79 L3 78");
  disc(0, 81, 3);
  shape("M0 78 L-5 133 L-11 143 H11 L5 133 Z");
  disc(0, 148, 9);
  rect(-8, 150, 16, 23);
  disc(0, 176, 14);
  rect(-13, 176, 26, 56);
  shape("M-42 235 L-22 221 L-13 200 H13 L22 221 L42 235");
  for (const [y, w] of [[141, 10], [154, 11], [165, 12], [178, 17], [198, 17], [219, 23]]) {
    rect(-w, y, w * 2, 3);
    rect(-w + 3, y + 3, w, 1, "#fff");
  }
  disc(0, 190, 6, "#fff");
  stroke("M-3 192 L0 190 V185", "#000", 2);
  pair(() => {
    rect(2, 158, 3, 6, "#fff");
    rect(5, 205, 3, 11, "#fff");
    rect(10, 184, 1, 11, "#fff");
    rect(19, 229, 46, 22);
    shape("M20 229 L51 214 L70 229 Z");
    stroke("M23 228 L51 217 L64 225");
    for (let i = 26; i < 64; i += 8) rect(i, 233, 3, 10, "#fff");
  });
  stroke("M-3 130 L-2 111 M-6 146 V151 M-9 169 L-11 176");
}

function drawbridge({ ctx, local, pair, rect, stroke, disc, shape }: Plate) {
  pair(() => {
    rect(96, 235, 107, 12, "#fff");
    rect(96, 237, 107, 9);
    for (let i = 100; i < 194; i += 10) stroke(`M${i} 239 l5 5 l5 -5`, "#fff", 2);
    for (let i = 142; i <= 202; i += 30) {
      rect(i, 219, 2, 18);
      disc(i, 218, 4);
      disc(i, 218, 2, "#fff");
    }
    shape("M67 240 H136 L125 250 L132 270 H60 L70 250 Z");
    stroke("M64 243 H132 M72 250 H93 M70 254 H85 M68 258 H92 M66 262 H83", "#eee", 2);
    local(98, 239, () => {
      ctx.rotate(-0.49);
      shape("M-17 1 L-10 -141 H11 L17 1", "#fff");
      shape("M-15 1 L-8 -140 H6 L13 1");
      for (let i = 0; i < 8; i++) {
        const y = -136 + i * 17;
        const left = -5 - i;
        stroke(`M${left} ${y} L${3 + i} ${y + 8} L${left} ${y + 16} Z`, "#fff", 2);
        stroke(`M${7 + i} ${y} h8`, "#000", 2);
      }
      stroke("M14 -136 L21 -1", "#000", 2);
      disc(1, -140, 5);
      disc(1, -140, 2, "#fff");
    });
  });
}

function cathedral({ local, pair, rect, stroke, disc, shape }: Plate) {
  function dome() {
    rect(-1, -92, 2, 22);
    rect(-6, -87, 12, 2);
    disc(0, -72, 4);
    rect(-7, -68, 14, 14);
    rect(-10, -57, 20, 3);
    shape("M-35 -7 Q-36 -53 0 -54 Q36 -53 35 -7 Z");
    stroke("M-30 -9 Q-32 -47 -3 -53 M-24 -9 Q-24 -43 -3 -53 M-10 -9 Q-10 -47 -1 -53 M8 -9 Q8 -37 2 -52");
    rect(-39, -8, 78, 8);
    rect(-34, 0, 68, 48);
    rect(-33, -5, 65, 1, "#fff");
    for (let x = -30; x <= 30; x += 6) {
      rect(x, 2, 2, 27, "#fff");
      rect(x, 31, 2, 3, "#fff");
    }
    rect(-37, 35, 74, 3);
    rect(-35, 38, 70, 2, "#fff");
  }
  dome();
  pair(() => {
    local(65, 27, dome, 0.41, 0.61);
    rect(50, 51, 30, 66);
    rect(47, 49, 37, 4);
    for (let i = 55; i < 80; i += 7) rect(i, 54, 2, 32, "#ccc");
  });
  shape("M-65 61 L0 33 L65 61 Z");
  rect(-58, 60, 116, 59);
  stroke("M-60 61 L0 36 L60 61 H-60 M-50 58 L0 39 L50 58", "#fff", 2);
  rect(-59, 66, 118, 2, "#fff");
  for (let i = -54; i <= 54; i += 9) {
    rect(i, 72, 3, 38, "#fff");
    rect(i, 69, 6, 2, "#fff");
  }
}

function cupolas({ local, rect, shape, disc, stroke }: Plate) {
  for (const [x, y, scale] of [
    [-54, 185, 0.75], [48, 177, 0.84], [0, 149, 1], [-26, 201, 0.6], [21, 202, 0.68],
  ]) {
    local(x, y, () => {
      rect(-1, -56, 2, 21);
      rect(-6, -51, 12, 2);
      disc(0, -38, 3);
      shape("M0 -38 C-5 -29 -35 -21 -13 1 H13 C35 -21 5 -29 0 -38");
      stroke("M2 -35 C-3 -24 -20 -21 -11 -3 M7 -29 C5 -21 -7 -12 0 -2 M14 -24 C17 -17 5 -11 9 -3", "#eee", 2);
      rect(-13, 0, 26, 89);
      rect(-16, 4, 32, 3, "#fff");
      for (let i = -10; i < 12; i += 6) rect(i, 12, 2, 15, "#fff");
      stroke("M-12 32 H12");
    }, scale, scale);
  }
  rect(-63, 225, 122, 33);
  for (let i = -54; i < 60; i += 17) {
    stroke(`M${i - 7} 232 q7 -21 14 0 Z M${i - 4} 249 v-9 q4 -9 8 0 v9`, "#fff", 2);
  }
}

function exchange({ shape, rect, stroke, local, pair }: Plate) {
  shape("M-100 218 L0 183 L100 218 Z");
  rect(-92, 218, 184, 46);
  stroke("M-97 218 L0 186 L97 218 H-97 M-79 216 L0 190 L79 216");
  rect(-94, 222, 188, 2, "#fff");
  for (let i = -86; i <= 88; i += 10) {
    rect(i, 228, 4, 25, "#eee");
    rect(i - 1, 225, 7, 2, "#fff");
  }
  pair(() => {
    local(116, 0, () => {
      shape("M-6 153 H6 L11 247 H-11 Z M-12 153 L-7 160 H7 L12 153 Z");
      rect(-14, 243, 28, 16);
      rect(-18, 251, 36, 12);
      shape("M-8 151 L-11 138 L-5 141 L-3 124 L1 134 L7 129 L6 142 L11 139 L6 151 Z", "#fff");
      shape("M-3 149 L0 140 L3 149 Z");
      stroke("M-10 153 H10 M-12 242 H12 M-20 250 H20 M-4 160 L-7 238");
      pair(() => {
        for (const y of [170, 190, 210, 230]) {
          shape(`M5 ${y} h8 l6 -6 v9 l-14 3 Z`);
          stroke(`M4 ${y - 1} h9 l6 -6`);
        }
      });
    });
  });
}

function frigate({ local, rect, shape, stroke, disc }: Plate) {
  shape("M-145 251 H124 L157 235 L104 270 H-118 Z");
  stroke("M-142 251 H122 L167 231 M-135 259 H108", "#fff", 2);
  for (let i = -120; i < 106; i += 11) disc(i, 263, 2, "#fff");
  stroke("M-141 250 L-79 108 L5 65 L78 120 L166 231 M5 69 L121 250 M5 69 L-108 250", "#000", 2);
  stroke("M-142 248 L-79 106 L5 63 L78 118 L166 229 M5 63 L124 250 M5 63 L-111 250");

  function mast() {
    rect(-3, 68, 6, 184);
    rect(-2, 64, 2, 185, "#fff");
    shape("M0 66 Q-27 53 -39 62 L-67 58 Q-51 72 -32 70 L-5 75 Z", "#fff");
    for (const [y, w, h] of [[85, 25, 30], [123, 32, 41], [172, 43, 61]]) {
      const path = `M${-w} ${y} h${2 * w} q${-w / 3} ${h / 2} 7 ${h} q${-w} ${-h / 3} ${-w * 2 - 12} 0 q${-w / 2} ${-h / 2} 5 ${-h} Z`;
      shape(path, "#fff");
      stroke(path, "#000", 2);
      stroke(`M${-w - 4} ${y - 2} h${2 * w + 8}`, "#fff", 2);
      stroke(`M${w - 6} ${y + 2} q-9 ${h / 2} 3 ${h - 6}`, "#666", 4);
      stroke(`M${-w + 3} ${y + 5} q${-w / 3} ${h / 2} -5 ${h - 9}`, "#666");
      stroke(`M-8 ${y + 2} q-8 ${h / 2} 0 ${h - 15}`, "#aaa");
    }
  }
  local(-79, 76, mast, 0.69, 0.7);
  local(78, 88, mast, 0.62, 0.65);
  local(5, 0, mast);
}

function viaduct({ local, rect, disc, shape, stroke }: Plate) {
  for (let i = 0; i < 3; i++) {
    local(i * 115, 0, () => {
      shape("M0 270 V217 H115 V270 H102 C102 225 13 225 13 270 Z");
      stroke("M0 215 H115 M0 221 H115 M8 270 C8 219 107 219 107 270", "#fff", 2);
      for (let x = 7; x < 111; x += 10) rect(x, 225, 5, 2, "#fff");
      stroke("M0 208 H115 M0 211 H115", "#000", 2);
      for (let x = 0; x < 115; x += 7) rect(x, 211, 2, 6);
      for (const x of [0, 57]) {
        rect(x, 185, 3, 31);
        disc(x + 1, 185, 7);
        disc(x + 1, 185, 5, "#fff");
      }
    });
  }
}

function water({ local, rect, stroke, shape, random }: Plate) {
  for (let i = 0; i < 430; i++) {
    const x = random(width);
    const y = shore + random(height - shore);
    rect(x, y, 3 + random(11), 1 + random(2), "#fff");
  }
  for (let i = 0; i < 175; i++) {
    const y = 274 + random(168);
    const spread = 22 + (y - shore) / 3;
    const x = 151 + random(spread * 2) - Math.floor(spread);
    rect(x, y, 4 + random(32), 1 + random(3), "#fff");
  }

  local(669, 318, () => {
    shape("M-91 -10 H62 L92 -19 L74 4 H-71 Z");
    stroke("M-91 -10 H62 L93 -20 L74 4 H-71 Z", "#fff", 2);
    rect(-66, -22, 126, 12, "#fff");
    rect(-42, -31, 78, 9, "#fff");
    rect(-48, -30, 86, 2);
    for (let x = -37; x < 36; x += 9) rect(x, -27, 6, 4);
    for (let x = -62; x < 58; x += 11) rect(x, -20, 8, 7);
    for (let x = 24; x < 71; x += 9) rect(x, -6, 4, 3, "#fff");
    rect(-6, -45, 2, 15, "#fff");
    shape("M-5 -45 H-23 L-5 -39 Z", "#fff");
    for (let i = 0; i < 15; i++) rect(-164 + random(91), random(10), 6 + random(41), 1, "#fff");
  });
}

export function nightPanorama(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Cannot draw the Night Line skyline.");
  const plate = engraver(ctx);
  const { local, rect } = plate;
  sky(plate);
  roofs(plate);
  local(112, 0, () => spire(plate));
  local(394, 0, () => cupolas(plate));
  local(982, 0, () => exchange(plate));
  local(1752, 151, () => cathedral(plate));
  rect(0, 257, width, 13);
  rect(0, 256, width, 2, "#fff");
  rect(0, 266, width, 1, "#aaa");
  local(665, 0, () => drawbridge(plate));
  local(1398, 0, () => frigate(plate));
  local(1928, 0, () => viaduct(plate));
  reflections(plate);
  water(plate);
  develop(plate);
  return canvas;
}
