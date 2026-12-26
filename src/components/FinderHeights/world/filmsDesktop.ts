import { ease, ink, paper, tau, type Scene } from "./filmsArt";

export const macintosh: Scene = ({ c, rect, disc, path, sky }, t, desktop) => {
  sky(t);
  const a = t * tau;
  c.save();
  c.translate(0, 257);
  c.rotate(-0.15);
  rect("#666", -80, 0, 650, 200);
  for (const y of [-17, -8, 0, 14, 32, 63, 107]) rect(paper, -80, y, 650, 3);
  for (let i = -10; i <= 10; i++) {
    c.save();
    c.translate(256 + (i + t * 2) * 55, 0);
    c.transform(1, 0, (i + t * 2) * 0.5, 1, 0, 0);
    rect(paper, 0, 0, 3, 180);
    c.restore();
  }
  c.restore();

  c.save();
  c.translate(250 + 13 * Math.sin(a), 140 + 8 * Math.cos(a));
  c.rotate(-0.06 + 0.08 * Math.sin(a));
  path("#888", "M99 -117L148 -86V86L99 117Z");
  for (let i = 0; i < 7; i++) path(ink, "M113 " + (30 + i * 7) + "l28 -10", 4);
  rect(ink, -130, -122, 240, 244, 13);
  rect(paper, -125, -117, 230, 234, 9);
  rect("#aaa", -125, 100, 230, 17, 5);
  rect("#555", -117, -106, 214, 159, 17);
  rect(ink, -112, -101, 204, 149, 15);
  rect(ink, 1, 73, 83, 7, 3);
  rect(ink, -105, 68, 23, 18, 3);
  rect(paper, -101, 71, 15, 7);
  disc(ink, 90, 77, 2);

  const zoom = ease(t, 0.4, 0.56) - ease(t, 0.77, 0.87);
  c.save();
  rect("#999", -104, -92, 188, 130, 9);
  c.clip();
  if (desktop) c.drawImage(desktop, -104, -92, 188, 130);
  const cursor = ease(t, 0.05, 0.37) - ease(t, 0.87, 0.99);
  c.translate(39 - 103 * cursor, -10 - 54 * cursor);
  const pointer = "M0 0V37L9 29L15 43L22 40L16 26H28Z";
  path(paper, pointer, 4);
  path(ink, pointer);
  c.restore();
  if (zoom > 0) {
    c.save();
    c.translate(-60 + 50 * zoom, -59 + 34 * zoom);
    c.scale(zoom, zoom);
    rect(ink, -146, -94, 303, 207);
    rect(paper, -141, -89, 282, 178);
    for (let i = 0; i < 5; i++) rect(ink, -136, -84 + i * 4, 272, 2);
    rect(paper, -129, -86, 24, 21);
    rect(ink, -127, -84, 18, 18);
    rect(paper, -124, -81, 12, 12);
    rect(ink, -141, -62, 282, 3);
    rect(ink, -49, -32, 12, 24);
    const wink = ease(t, 0.6, 0.63) - ease(t, 0.64, 0.67);
    rect(ink, 35, -32 + 16 * wink, 12 + 15 * wink, 24 - 17 * wink);
    path(ink, "M0 -43L-11 13H5M-61 23Q0 90 61 23", 9);
    c.restore();
  }
  c.restore();
};

export const chat: Scene = ({ c, rect, disc, path, sky }, time, photo) => {
  const t = (time + 0.375) % 1;
  sky(t);
  disc("#aaa", 256, 150, 93);
  for (let i = 0; i < 16; i++) {
    const x = i * 34;
    const top = 151 + ((i * 43) % 70);
    rect("#555", x, top, 34, 160);
    for (let y = top + 8; y < 288; y += 14) rect(ink, x + 5, y, 23, 8);
  }
  for (let i = 0; i < 6; i++) {
    const x = i * 88;
    const top = [139, 218, 249, 246, 204, 139][i];
    rect(ink, x, top, 88, 160);
    rect(paper, x, top, 82, 4);
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 6; k++) {
        const lit = (i * 11 + 3 * j + k * 7 + Math.floor(4 * t)) % 4 === 0;
        rect(lit ? paper : "#666", x + 9 + j * 24, top + 16 + k * 24, 13, 16);
      }
    }
  }

  const reply = t >= 0.5;
  const phase = (t * 2) % 1;
  const flight = ease(phase, 0.18, 0.65);
  const show = 1 - ease(phase, 0.08, 0.24) + ease(phase, 0.56, 0.7);
  const x = 119 + 274 * flight;
  const y = 93 - Math.sin(Math.PI * flight) * 49;
  c.save();
  if (reply) {
    c.translate(512, 0);
    c.scale(-1, 1);
  }
  if (flight > 0 && flight < 1) {
    c.setLineDash([8, 9]);
    path(paper, "M55 139Q230 -54 455 139", 3);
    c.setLineDash([]);
  }
  c.translate(x, y);
  if (show < 1) {
    c.save();
    c.rotate(0.9 * (flight - 0.5));
    const plane = "M-45 -25L60 0L-45 33L-22 2Z";
    path(ink, plane, 7);
    path(paper, plane);
    path(ink, "M-22 2L58 0L-25 11Z");
    c.restore();
  }
  if (show > 0) {
    c.scale(show, show);
    const tail = flight > 0.5 ? "M42 43L85 77L73 41Z" : "M-42 43L-85 77L-73 41Z";
    rect(ink, -104, -67, 208, 126, 16);
    path(ink, tail, 9);
    path(paper, tail);
    rect(paper, -99, -62, 198, 116, 12);
    if (phase > 0.88 || (!reply && !photo)) {
      for (const dx of [-38, 0, 38]) {
        disc(ink, dx, -4 - 9 * Math.sin(t * tau * 8 + dx / 20), 11);
      }
    } else if (reply) {
      const beat = 1 + 0.08 * Math.sin(phase * tau * 6);
      c.scale(beat, beat);
      path(ink, "M0 40C-96 -19 -28 -68 0 -33C30 -68 96 -19 0 40Z");
    } else if (photo) {
      c.drawImage(photo, -91, -55, 182, 102);
    }
  }
  c.restore();
};

export const kanban: Scene = ({ c, rect, disc, path, sparkle }, t, avatar) => {
  rect("#999", 0, 0, 512, 288);
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * 166;
    rect(ink, x, 96, 156, 182, 9);
    rect(paper, x + 4, 100, 148, 174, 6);
    rect("#ddd", x + 4, 100, 148, 136);
    rect(ink, x + 4, 236, 148, 5);
    c.fillStyle = ink;
    c.font = "bold 23px ChiKareGo2, monospace";
    c.textAlign = "center";
    c.fillText(["To do", "Doing", "Done"][i], x + 78, 265, 134);
    rect(ink, x + 12, 179, 132, 44, 6);
    rect(paper, x + 15, 182, 126, 38, 4);
    disc(ink, x + 34, 201, 10);
    if (i === 2) path(paper, "M" + (x + 29) + " 201l4 4 7 -8", 3);
    else disc(paper, x + 34, 201, 7);
    rect(ink, x + 54, 194, 75, 4);
    rect(ink, x + 54, 204, 53, 4);
  }
  rect(ink, 0, 0, 512, 28);
  for (let i = 0; i < 512; i += 28) path(paper, "M" + i + " 24l14 -20 14 20", 4);
  const move = ease(t, 0.1, 0.35) + ease(t, 0.49, 0.75);
  const reset = ease(t, 0.86, 0.99);
  const lift = Math.sin(Math.PI * (ease(t, 0, 0.44) + ease(t, 0.41, 0.83)));
  const x = 90 + move * 166 - reset * 332;
  const y = 139 - Math.abs(lift) * 69;
  rect(ink, x - 35, 3, 70, 32, 5);
  rect(paper, x - 30, 8, 60, 22, 3);
  for (let i = -22; i <= 22; i += 11) path(ink, "M" + (x + i) + " 25l8 -12", 6);
  c.save();
  c.translate(x, 34);
  c.rotate(Math.sin(move * tau) * 0.15);
  const retract = ease(t, 0.82, 0.87) - ease(t, 0.97, 1);
  path(ink, "M-17 0V" + (y - 63 - 70 * retract) + "h34V0", 5);
  c.restore();
  const incoming = t >= 0.935;
  const size = incoming ? ease(t, 0.935, 1) : 1 - ease(t, 0.87, 0.935);
  c.save();
  c.translate(incoming ? 90 : 90 + move * 166, 34);
  c.rotate(Math.sin(move * tau) * 0.15);
  c.translate(0, y - 34);
  c.scale(size, size);
  rect(ink, -72, -31, 144, 62, 6);
  rect(paper, -68, -27, 136, 54, 4);
  disc(ink, -43, 0, 16);
  if (t >= 0.8 && !incoming) path(paper, "M-51 -1l6 8 11 -14", 5);
  else disc(paper, -43, 0, 12);
  rect(ink, -17, -9, 41, 7);
  rect(ink, -17, 4, 28, 6);
  if (avatar) c.drawImage(avatar, 28, -15, 35, 30);
  else disc("#888", 45, 0, 14);
  c.restore();
  if (t > 0.77 && t < 0.9) {
    const r = 24 * Math.sin(((t - 0.77) * Math.PI) / 0.13);
    sparkle(351, 113, r, ink);
    sparkle(481, 165, r, ink);
  }
};
