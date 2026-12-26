import { ease, ink, paper, tau, type Scene } from "./filmsArt";

export const printer: Scene = ({ c, rect, disc, path, sky }, phase, logo) => {
  const t = (phase + 0.4375) % 1;
  sky(t);
  disc(paper, 77, 93, 42);
  disc(ink, 93, 80, 38);
  path("#888", "M0 204L105 157 153 197 201 178 247 206 351 147 420 187 512 130V230H0Z");
  path("#444", "M0 219L83 183 158 214 245 197 308 212 407 176 512 201V227H0Z");
  rect(ink, 0, 218, 512, 70);
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(-48 + Math.round(t * 48), 222 + i * 12);
    for (let j = -1; j < 12; j++) {
      path(i % 2 ? "#666" : paper, "M0 0q12 9 24 0q12 9 24 0", 2);
      c.translate(48, 0);
    }
    c.restore();
  }

  const built = ease(t, 0, 0.62);
  const launch = ease(t, 0.66, 0.99);
  const cut = 224 - 126 * built;
  c.save();
  c.beginPath();
  c.rect(0, cut, 512, 288);
  c.clip();
  c.translate(256 + launch * 380, 221 + launch * 5 * Math.sin(t * tau * 6));
  c.rotate(launch * 0.08 * Math.cos(t * tau * 6));
  path(
    ink,
    "M-105 -49H-64V-91H-78V-101H-44V-123H-8V-101H42V-91H30V-55L114 -68Q93 -16 51 3H-84Z",
  );
  rect(paper, -39, -119, 26, 22);
  rect(ink, -39, -112, 26, 6);
  rect(paper, -74, -97, 112, 7);
  rect(paper, -60, -91, 85, 50);
  rect(ink, -51, -83, 30, 30, 5);
  rect(ink, -13, -83, 30, 30, 5);
  path(paper, "M-101 -46Q1 -34 108 -63Q84 -15 50 0H-81Z");
  path(ink, "M-96 -32Q-1 -21 96 -48L89 -37Q0 -13 -93 -23Z");
  for (const x of [-55, -29, -3, 23, 49]) disc(ink, x, -11 - x * 0.07, 5);
  if (built < 1) {
    for (let y = -122; y < 5; y += 5) rect("#0008", -104, y, 214, 1);
  }
  c.restore();

  const lift = ease(t, 0.62, 0.71) - ease(t, 0.9, 1);
  const cabin = ease(built, 0.38, 0.56);
  const chimney = ease(built, 0.76, 0.85);
  const travel = 84 - 46 * cabin - 26 * chimney;
  const x = 256 + Math.sin(t * 8 * tau) * travel - 19 * cabin - 7 * chimney;
  c.save();
  c.translate(0, cut - lift * 350 + 126 * ease(t, 0.8, 0.9));
  rect(ink, 0, -67, 512, 33);
  for (const y of [-63, -43]) rect(paper, 0, y, 512, 5);
  for (let i = 0; i < 512; i += 13) rect("#999", i, -55, 4, 9);
  c.translate(x, 0);
  path(ink, "M-15 -22H15L4 0H-4Z");
  path(paper, "M-11 -20H11L2 0H-2Z");
  rect(ink, -51, -87, 102, 69, 8);
  rect(paper, -47, -83, 94, 61, 6);
  if (logo) c.drawImage(logo, -44, -77, 56, 49);
  for (let j = 0; j < 5; j++) rect(ink, 17, -74 + 9 * j, 23, 5);
  c.restore();
};

export const clinic: Scene = ({ c, rect, disc, path, sparkle }, t, smile) => {
  const phase = t * tau;
  rect("#444", 0, 0, 512, 288);
  disc(ink, 208, 144, 174);
  disc("#888", 208, 144, 157);
  disc(ink, 208, 144, 153);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24 + phase / 12;
    disc(paper, 208 + Math.cos(a) * 163, 144 + Math.sin(a) * 163, i % 3 === 0 ? 4 : 2);
  }

  c.save();
  c.translate(201, 140 + Math.cos(phase) * 7);
  c.rotate(-0.15 + Math.sin(phase) * 0.14);
  path(
    paper,
    "M0 -92C-76 -138 -121 -70 -80 -4C-62 26 -68 104 -39 110C-15 115 -19 40 0 39C22 37 15 108 39 110C68 109 65 34 80 -5C113 -91 78 -124 0 -92Z",
  );
  path("#999", "M-65 -81Q-99 -50 -67 0Q-48 38 -50 82Q-33 42 -48 -1Q-68 -45 -65 -81");
  path(ink, "M-33 -98Q15 -68 46 -79Q8 -61 -33 -91M-13 39Q-2 17 20 32Q0 28 -13 45");
  c.restore();

  const x = 307 + 99 * Math.cos(phase);
  const y = 131 + 45 * Math.sin(phase);
  const angle = -0.65 + 0.38 * Math.sin(phase);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  rect(ink, -17, 66, 34, 250, 12);
  rect(paper, -13, 66, 26, 250, 8);
  rect("#777", -10, 70, 9, 250);
  for (let i = 99; i < 260; i += 8) path(ink, "M-13 " + i + "l26 -7", 3);
  c.restore();
  disc(ink, x, y, 93);
  disc(paper, x, y, 88);
  disc(ink, x, y, 81);
  disc("#aaa", x, y, 77);
  c.save();
  c.clip();
  if (smile) c.drawImage(smile, x - 96, y - 100 + 10 * Math.cos(phase), 192, 192);
  const glare = 140 * Math.cos(phase * 2);
  c.translate(x + glare, y);
  path("#fff9", "M-95 85L18 -85H39L-74 85M-64 85L49 -85H56L-57 85");
  c.restore();
  sparkle(116, 74, 15 + Math.sin(phase * 4) * 11);
  sparkle(x + 54, y - 62, 20 + 10 * Math.sin(phase * 3));
};

export const fashion: Scene = ({ c, rect, disc, path }, t, catalog) => {
  rect(ink, 0, 0, 512, 288);
  if (catalog) {
    c.drawImage(catalog, 62 * (Math.cos(t * tau) - 1), 45, 636, 199);
    rect("#0007", 0, 45, 512, 199);
  }
  rect(paper, 0, 20, 512, 5);
  for (let i = 0; i < 16; i++) rect("#aaa", 0, 252 + i * 3, 512, 1);
  const shift = ease(t, 0.08, 0.4) + ease(t, 0.59, 0.91);
  const sway = Math.sin(t * tau * 4) * 0.045 + 0.18 * Math.sin(shift * tau);
  for (let i = -1; i < 4; i++) {
    const dark = i % 2 !== 0;
    const fabric = dark ? ink : paper;
    const trim = dark ? paper : ink;
    c.save();
    c.translate(256 + 284 * (i - shift), 22);
    c.rotate(sway);
    const hanger = "M-13 0C-13 -21 15 -18 13 0Q13 7 0 13V32L-87 69H87L0 32";
    path(ink, hanger, 11);
    path(paper, hanger, 5);
    const shirt =
      "M-29 43Q0 70 29 43L81 59L130 126L90 155L62 126L68 243Q0 253 -68 243L-62 126L-90 155L-130 126L-81 59Z";
    path(fabric, shirt, 15);
    path(trim, shirt, 9);
    path(fabric, shirt);
    path(trim, "M-38 46Q-5 91 38 46M-124 118L-84 147M124 118L84 147M-66 233Q0 242 66 233", 3);
    path(
      "#888",
      "M-78 64L-59 110L-95 140L-72 105ZM55 91L37 206L61 232L54 174L49 177ZM-52 230L-46 166L-35 206Z",
    );
    if (dark) {
      rect(paper, -4, 117, 8, 46, 4);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(paper, "M1 121Q2 106 18 105", 3);
        path(paper, "M5 129Q66 81 47 127Q42 138 28 139Q50 166 24 171Q12 168 5 148Z");
        path(ink, "M8 135L45 114L36 126ZM10 144L34 160L21 156Z");
        c.restore();
      }
    } else {
      disc(ink, 0, 137, 40);
      for (let j = 0; j < 8; j++) {
        c.save();
        c.translate(0, 137);
        c.rotate((Math.PI * j) / 4);
        path(paper, "M0 -34Q33 -12 0 0Q17 -7 0 -34");
        c.restore();
      }
    }
    c.restore();
  }
};
