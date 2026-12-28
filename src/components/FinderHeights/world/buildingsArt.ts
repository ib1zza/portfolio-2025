import * as THREE from "three";
import { places } from "../island";
import { landmark } from "../landmarks";

export type Tile = readonly [x: number, y: number, w: number, h: number];
export const atlasSize = 2048;
export const faces = {
  hatch: [4, 1770, 512, 256],
} as const;

export function tiles(id: number) {
  const y = 4 + id * 196;
  return {
    sign: [4, y, 700, 98],
    display: [712, y, 316, 182],
    poster: [1036, y, 316, 182],
    door: [1360, y, 126, 182],
    panes: [1494, y, 142, 182],
    print: [1648, y, 182, 182],
    number: [1844, y, 182, 182],
  } as const;
}

// Six larger plates fit beside the hatch. The remaining prints sit beside the windows.
export function printTile(index: number): Tile {
  return index < 6
    ? [526 + index * 253, 1774, 244, 244]
    : tiles(index - 6).print;
}

export function paintAtlas(night: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = atlasSize;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const ink = "#000";
  const paper = "#fff";
  const glass = night ? paper : ink;
  const reflection = night ? ink : paper;
  function tile([x, y, w, h]: Tile, fill: string, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.fillStyle = fill;
    c.fillRect(-2, -2, w + 4, h + 4);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw();
    c.restore();
  }
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function label(
    color: string,
    text: string,
    size: number,
    x: number,
    y: number,
    width: number,
  ) {
    c.fillStyle = color;
    c.font = "bold " + size + "px 'ChiKareGo2', monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, x, y, width);
  }
  function stroke(color: string, width: number, path: string) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  }
  function stipple(w: number, h: number, step: number, dense = false) {
    c.fillStyle = ink;
    for (let y = 0; y < h; y += step * 2)
      for (let x = (y / 2) % (step * 2); x < w; x += step * (dense ? 2 : 4))
        c.fillRect(x, y, step, step);
  }

  for (const { id, name } of places) {
    const t = tiles(id);
    const number = String(id + 1).padStart(2, "0");
    const reverse = id % 3 === 0;
    const dark = reverse ? ink : paper;
    const light = reverse ? paper : ink;
    tile(t.sign, light, () => {
      rect(dark, 4, 4, 692, 90);
      rect(light, 7, 7, 686, 84);
      label(dark, name.toUpperCase(), 70, 350, 51, 604);
      for (const x of [22, 669])
        for (let i = 0; i < 3; i++) rect(dark, x, 24 + i * 21, 8, 8);
    });
    tile(t.display, paper, () => {
      stipple(316, 182, 2);
      c.translate(158, 139);
      if (id === 4) c.scale(0.88, 0.88);
      landmark(c, id, 0, night);
    });
    tile(t.poster, paper, () => {
      for (let x = -182; x < 316; x += 10)
        stroke(ink, 2, "M" + x + " 182l182 -182");
      rect(ink, 25, 17, 273, 160);
      rect(paper, 19, 11, 273, 160);
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.strokeRect(19, 11, 273, 160);
      for (let i = 0; i < 5; i++) rect(ink, 23, 17 + i * 4, 264, 2);
      rect(paper, 32, 14, 24, 24);
      rect(ink, 36, 16, 16, 19);
      rect(paper, 39, 19, 10, 13);
      rect(ink, 19, 40, 273, 4);
      rect(ink, 32, 54, 102, 102);
      c.save();
      c.translate(44, 66);
      c.scale(3.2, 3.2);
      stroke(
        paper,
        1.75,
        [
          "M3 21L5 15L17 3L21 7L9 19ZM6 14L10 18M14 6L18 10",
          "M2 5H22V19H2ZM10 9L15 12L10 15ZM5 5V19M19 5V19",
          "M12 2A10 10 0 1 1 11.99 2ZM12 5V12L17 15",
          "M6 9V2H18V9M6 17H2V9H22V17H18M6 14H18V22H6ZM17 11H20",
          "M3 3H21V21H3ZM7 7V11M17 7V11M6 15Q12 21 18 15",
          "M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22",
          "M2 4Q8 3 12 6Q16 3 22 4V20Q16 18 12 21Q8 18 2 20ZM12 6V21",
          "M2 7H7L9 4H15L17 7H22V20H2ZM12 9A4.5 4.5 0 1 1 11.99 9",
          "M2 5H22V19H2ZM2 5L12 13L22 5M2 19L9 11M22 19L15 11",
        ][id],
      );
      c.restore();
      label(ink, name, 29, 212, 86, 129);
      rect(ink, 154, 112, 118, 4);
      rect(ink, 154, 125, 94, 4);
      rect(ink, 154, 138, 68, 4);
    });
    tile(t.door, ink, () => {
      rect(paper, 3, 3, 120, 176);
      rect(ink, 6, 6, 114, 170);
      rect(glass, 10, 10, 106, 119);
      stroke(reflection, 3, "M16 53L40 14M17 66L50 14M81 125L110 77");
      rect(reflection, 10, 32, 106, 3);
      rect(reflection, 61, 10, 4, 119);
      stroke(reflection, 2, "M24 68L63 41L102 68");
      rect(ink, 12, 65, 102, 36);
      rect(paper, 14, 67, 98, 32);
      label(ink, name, 20, 57, 84, 80);
      rect(paper, 10, 135, 106, 36);
      rect(ink, 26, 145, 74, 11);
      stroke(ink, 2, "M26 160h74");
      rect(paper, 99, 108, 11, 16);
      rect(ink, 101, 110, 7, 7);
      rect(ink, 103, 116, 3, 5);
    });
    tile(t.panes, ink, () => {
      for (let j = 0; j < 2; j++) {
        const x = 5 + j * 67;
        rect(glass, x, 4, 62, 174);
        rect(reflection, x, 50, 62, 5);
        rect(reflection, x + 28, 4, 5, 174);
        if ((j + id) % 3 === 0)
          for (let i = 0; i < 5; i++) rect(reflection, x, 5 + i * 9, 62, 4);
        stroke(reflection, 3, "M" + (x + 6) + " 98l15 -25m-15 39l15 -25");
      }
    });
    tile(t.number, ink, () => {
      rect(paper, 4, 4, 174, 174);
      rect(ink, 8, 8, 166, 166);
      label(paper, number, 100, 91, 93, 135);
    });
  }
  tile(faces.hatch, paper, () => stipple(512, 256, 4, night));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapLinearFilter;
  return map;
}
