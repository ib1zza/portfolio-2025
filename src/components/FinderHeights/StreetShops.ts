import { places } from "./island";
import { landmark } from "./landmarks";

type Pen = CanvasRenderingContext2D;

const black = "#000";
const white = "#fff";
const art = new Map<number, HTMLCanvasElement>();
export const shopWidth = 400;
export const shopHeight = 356;
export const shopDoor = { x: 82, y: 230, width: 85, height: 114 };

const symbols = [
  "M3 21L5 15L17 3L21 7L9 19ZM6 14L10 18M14 6L18 10",
  "M2 5H22V19H2ZM10 9L15 12L10 15ZM5 5V19M19 5V19",
  "M12 2A10 10 0 1 1 11.99 2ZM12 5V12L17 15",
  "M6 9V2H18V9M6 17H2V9H22V17H18M6 14H18V22H6ZM17 11H20",
  "M3 3H21V21H3ZM7 7V11M17 7V11M6 15Q12 21 18 15",
  "M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22",
  "M2 4Q8 3 12 6Q16 3 22 4V20Q16 18 12 21Q8 18 2 20ZM12 6V21",
  "M2 7H7L9 4H15L17 7H22V20H2ZM12 9A4.5 4.5 0 1 1 11.99 9",
  "M2 5H22V19H2ZM2 5L12 13L22 5M2 19L9 11M22 19L15 11",
];

function hatch(c: Pen, x: number, y: number, w: number, h: number, step = 4) {
  for (let j = 0; j < h; j += step / 2)
    for (let i = j % step; i < w; i += step) c.fillRect(x + i, y + j, 1, 1);
}

function windows(c: Pen, id: number, night: boolean) {
  const count = [5, 4, 6, 4, 5, 3, 5, 4, 6][id];
  const bay = 360 / count;
  const wall = night ? black : white;
  const ink = night ? white : black;
  c.fillStyle = wall;
  c.fillRect(0, 29, shopWidth, 120);
  c.fillStyle = ink;
  if (id % 3 === 1) hatch(c, 0, 34, 400, 103);
  else {
    for (let j = 0; j < 10; j++) {
      if (id % 3 === 0) c.fillRect(0, 36 + j * 10, 400, 1);
      else
        for (let k = j % 2; k < 23; k += 2)
          c.fillRect(k * 18, 35 + j * 10, 12, 1);
    }
  }
  for (let i = 0; i < count; i++) {
    const x = 20 + bay * i + 12;
    const w = bay - 24;
    c.fillStyle = ink;
    c.fillRect(x - 5, 55, w + 10, 74);
    c.fillRect(x - 10, 125, w + 20, 6);
    c.fillRect(x - 10, 51, w + 20, 5);
    c.fillStyle = wall;
    c.fillRect(x - 3, 57, w + 6, 69);
    c.fillStyle = ink;
    c.fillRect(x, 58, w, 65);
    c.fillStyle = wall;
    if (night && (i + id) % 3 === 0) c.fillRect(x + 2, 60, w - 4, 61);
    c.fillRect(x + w * 0.5 - 1, 58, 2, 66);
    c.fillRect(x, 74, w, 3);
    if ((i + id) % 2 === 0) {
      c.fillRect(x + 3, 61, w - 6, 10);
      c.fillRect(x + 4, 77, 3, 37);
    }
    if (id % 2 === 0) {
      c.fillStyle = wall;
      c.fillRect(x - 7, 104, w + 14, 20);
      c.fillStyle = ink;
      c.fillRect(x - 9, 104, w + 18, 3);
      for (let j = -6; j < w + 9; j += 6) c.fillRect(x + j, 106, 2, 19);
    }
  }
  c.fillStyle = ink;
  for (const x of [3, 388]) c.fillRect(x, 38, 9, 100);
  for (const y of [28, 33, 41, 136]) c.fillRect(0, y, 400, 3);
  for (let x = 4; x < 400; x += 10) c.fillRect(x, 35, 6, 4);
}

function door(c: Pen, id: number, hot: boolean) {
  c.fillStyle = white;
  c.fillRect(74, 199, 101, 151);
  c.fillStyle = black;
  c.fillRect(77, 201, 95, 148);
  c.fillStyle = white;
  c.fillRect(81, 204, 87, 22);
  c.fillStyle = black;
  c.textAlign = "center";
  c.font = "bold 17px monospace";
  c.fillText(String(id + 1).padStart(2, "0"), 125, 221);
  c.fillStyle = white;
  c.fillRect(shopDoor.x, shopDoor.y, shopDoor.width, shopDoor.height);
  c.fillStyle = black;
  c.fillRect(85, 233, 79, 108);
  if (hot) {
    c.fillStyle = white;
    c.fillRect(86, 233, 78, 109);
    c.fillStyle = black;
    c.beginPath();
    c.moveTo(84, 232);
    c.lineTo(114, 239);
    c.lineTo(114, 334);
    c.lineTo(84, 342);
    c.fill();
    c.fillRect(124, 283, 26, 4);
    for (let i = 0; i <= 8; i++) c.fillRect(150 - i, 284 - i, 3, i * 2 + 2);
    c.fillStyle = white;
    c.fillRect(105, 282, 5, 8);
  } else {
    c.fillStyle = white;
    c.fillRect(90, 237, 69, 64);
    c.fillRect(90, 308, 69, 28);
    c.fillStyle = black;
    c.fillRect(92, 310, 65, 24);
    c.fillRect(124, 237, 2, 64);
    c.fillRect(89, 254, 71, 2);
    c.fillRect(98, 261, 53, 24);
    c.fillStyle = white;
    c.font = "bold 16px monospace";
    c.fillText("OPEN", 124, 279, 46);
    c.fillRect(156, 286, 6, 10);
  }
  c.fillStyle = white;
  c.fillRect(65, 347, 116, 3);
  c.fillRect(56, 353, 135, 3);
}

export function storefront(id: number, night: boolean, hot: boolean) {
  const key = id * 4 + Number(night) * 2 + Number(hot);
  const old = art.get(key);
  if (old) return old;
  const sheet = document.createElement("canvas");
  sheet.width = shopWidth;
  sheet.height = shopHeight;
  const c = sheet.getContext("2d")!;
  c.fillStyle = black;
  c.fillRect(0, 28, 400, 328);
  c.fillRect(34 + (id % 4) * 80, 5, 28, 25);
  c.fillRect(30 + (id % 4) * 80, 3, 36, 5);
  windows(c, id, night);
  c.fillStyle = white;
  c.fillRect(7, 141, 386, 43);
  const dark = night || id % 2 === 0;
  c.fillStyle = dark ? black : white;
  c.fillRect(10, 144, 380, 37);
  c.fillStyle = dark ? white : black;
  c.font = "bold 36px monospace";
  c.textAlign = "center";
  c.fillText(places[id].name.toUpperCase(), 200, 175, 314);
  for (const x of [20, 375])
    for (let y = 150; y <= 174; y += 12) c.fillRect(x, y, 5, 5);
  for (const x of [6, 57, 178, 384]) {
    c.fillStyle = white;
    c.fillRect(x, 195, 4, 148);
    c.fillRect(x + 6, 195, 2, 148);
    c.fillRect(x - 2, 327, 12, 3);
    c.fillRect(x - 2, 341, 12, 3);
  }
  c.fillStyle = white;
  c.fillRect(18, 205, 30, 95);
  c.fillStyle = black;
  hatch(c, 18, 205, 30, 95);
  c.fillRect(18, 230, 30, 34);
  c.fillStyle = white;
  c.fillRect(18, 232, 30, 30);
  c.save();
  c.translate(21, 235);
  c.lineWidth = 2;
  c.stroke(new Path2D(symbols[id]));
  c.restore();
  door(c, id, hot);
  c.fillStyle = white;
  c.fillRect(194, 202, 183, 127);
  c.fillRect(192, 335, 186, 4);
  c.fillStyle = black;
  c.fillRect(197, 205, 177, 121);
  if (!night) {
    c.fillStyle = white;
    c.fillRect(199, 207, 173, 117);
    c.fillStyle = black;
    hatch(c, 199, 207, 173, 117, 6);
  }
  c.save();
  c.translate(285, 297);
  c.scale(0.83, 0.72);
  landmark(c, id, 0, night);
  c.restore();
  c.fillStyle = night ? white : black;
  for (const x of [208, 350]) {
    c.fillRect(x, 214, 3, 27);
    c.fillRect(x + 5, 214, 2, 14);
  }
  c.fillStyle = white;
  for (let i = 0; i < 20; i++) {
    if ((id + i) % 2 === 0) c.fillRect(i * 20, 187, 20, 12);
    else c.fillRect(i * 20, 198, 20, 2);
  }
  art.set(key, sheet);
  return sheet;
}
