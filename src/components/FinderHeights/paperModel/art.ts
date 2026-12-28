import type { Appearance, FaceId } from "./types";

function ink(d: string, color = "black") {
  return `<path d="${d}" fill="${color}"/>`;
}

function line(d: string, width = 0.7, color = "black") {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
}

function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join("");
}

function stipple(x: number, y: number, width: number, rows: number) {
  const dots = repeat(rows, (i) => `M${x + (i % 2)} ${y + i}h${width}`);
  return `<path d="${dots}" stroke="black" stroke-width=".5" stroke-dasharray=".5 1.5"/>`;
}

function pixelBadge(pixels: readonly boolean[], night: boolean) {
  const color = night ? "white" : "black";
  let path = "";
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (!pixels[y * 32 + x]) continue;
      const start = x;
      while (x < 31 && pixels[y * 32 + x + 1]) x++;
      const span = x - start + 1;
      path += `M${start} ${y}h${span}v1h-${span}Z`;
    }
  }
  const bg = night ? "" : ink("M18 16H52L57 21V53L52 58H18L13 53V21Z", "white");
  return bg + `<g transform="translate(15 17) scale(1.25)">${ink(path, color)}</g>`;
}

function streetcar(night: boolean) {
  const stroke = night ? "black" : "white";
  const fill = night ? "white" : "black";
  return [
    night ? ink("M18 16H52L57 21V53L52 58H18L13 53V21Z", fill) : "",
    line("M17 21h36M29 27l6-6 7 6M28 49l-8 7M42 49l8 7", 1.4, stroke),
    ink("M24 28l3-2h16l3 2v19l-2 2H26l-2-2Z", stroke),
    ink("M26 32h8v8h-8zM36 32h8v8h-8zM26 41h18v1H26zM33 27h4v4h-1v-1h-3z", fill),
    ink("M34 28h2v1h-2z", stroke),
    line("M25 51h20M30 54h10M17 29v15M53 29v15", .8, stroke),
    `<circle cx="28.5" cy="45.5" r="1.7" fill="${fill}"/><circle cx="41.5" cy="45.5" r="1.7" fill="${fill}"/>`,
  ].join("");
}

function display({ night, screen, symbol }: Appearance) {
  if (symbol === "tram") return streetcar(night);
  if (symbol?.length === 32 * 32) return pixelBadge(symbol, night);
  if (
    typeof screen === "string" &&
    screen.length <= 256 * 1024 &&
    (screen.length - "data:image/png;base64,".length) % 4 === 0 &&
    /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(screen)
  ) {
    return `<image x="15" y="17" width="40" height="40" preserveAspectRatio="xMidYMid meet" href="${screen}"/>`;
  }
  const face = night ? "black" : "white";
  return [
    night ? ink("M18 16H52L57 21V53L52 58H18L13 53V21Z", "white") : "",
    ink("M25 28h4v7h-4zM41 28h4v7h-4zM33 36h2v3h-2z", face),
    line("M28 42l3 3h7l4-4M16 26v-5l6-2", 1.25, face),
    night ? ink("M49 19l.8 2.2L52 22l-2.2.8L49 25l-.8-2.2L46 22l2.2-.8zM41 20h1v1h-1zM52 29h1v1h-1z") : "",
  ].join("");
}

function front(appearance: Appearance) {
  return [
    line("M11 9H59L64 14V62L59 67H11L6 62V14Z"),
    stipple(13, 63, 44, 4),
    ink("M14 12H56L61 17V57L56 62H14L9 57V17Z"),
    display(appearance),
    line("M2 70H68M2 98H68M33 77H60L62 79V84L60 86H33L31 84V79Z"),
    ink("M33 80h26v3H33zM8 77h2v2H8z"),
    '<circle cx="60.4" cy="82" r=".65" fill="black"/>',
    line(repeat(4, (i) => `M${8 + i * 4} 87v6`), 1.2),
    ink("M39 87h15v11H39zM37 99h19v1H37zM35 101h23v1H35z"),
    appearance.night
      ? ink("M41 89h5v7h-5zM47 89h5v7h-5z", "white")
      : line("M41 96v-7h11v7M46.5 89v7", 0.65, "white"),
    line("M58 93h2v-4h-2v2h2", 0.85),
  ].join("");
}

function side(left: boolean, night: boolean) {
  const vents = repeat(10, (i) => `M16 ${27 + i * 4}h27v2H16z`);
  const windows = repeat(5, (i) => {
    const x = 8 + 7 * i;
    return ink(`M${x} 83h5v8h-5z`) + (night && i !== (left ? 3 : 1)
      ? ink(`M${x + 1} 84h3v2h-3zM${x + 1} 87h3v3h-3z`, "white")
      : "");
  });
  const panel = [
    line("M3 1V94M54 1V94M1 94H59"),
    stipple(5, 3, 48, 20),
    stipple(5, 24, 6, 43),
    stipple(48, 24, 4, 43),
    stipple(5, 68, 48, 12),
    line("M13 24h33v42H13z"),
    ink(vents),
    windows,
    ink("M42 82h7v12h-7z"),
    line("M43 84h5M43 89h1", 0.7, "white"),
  ].join("");
  return left ? `<g transform="translate(60 0) scale(-1 1)">${panel}</g>` : panel;
}

function skyline(night: boolean) {
  const sky = night ? "black" : "white";
  const city = night ? "white" : "black";
  return [
    ink("M8 33h54v37H8z", sky),
    night
      ? ink("M21 37a5 5 0 1 0 4 7Q18 45 21 37M36 40h1v1h-1zM54 36h1v1h-1zM12 47h1v1h-1zM30 46h1v1h-1z", city)
      : '<circle cx="20" cy="42" r="4.5" fill="black"/>',
    line("M45 37V47M27 48V54M12 52h5M14.5 52v4M56 47h5M58 47v9", 0.75, city),
    ink("M8 70V58h4v-3h6v8h4V52h10v8h4V50h4v-5h3v-3h4v3h3v5h3v11h3V54h6v16Z", city),
    ink("M14 58h2v2h-2zM24 55h2v2h-2zM28 55h2v2h-2zM24 60h2v2h-2zM28 64h2v2h-2zM58 57h2v6h-2z", sky),
    line("M39 53v13M42 53v8M45 53v13M48 53v8M51 53v13", 1.1, sky),
    line("M8 33h54v37H8z"),
  ].join("");
}

function back(night: boolean) {
  return [
    line("M8 6h54l4 4v88H4V10zM18 15h34v13H18z"),
    ink("M21 19.5h28v5H21z"),
    stipple(20, 16, 30, 3),
    skyline(night),
    line("M4 76H66M9 81h52v15H9z"),
    line(repeat(15, (i) => `M${14 + i * 3} 85.5v9`), 1.4),
  ].join("");
}

function roof() {
  return [
    line("M1 54H63M1 6H63M20 8H44L47 11V16L44 19H20L17 16V11Z"),
    ink("M22 10h20v5H22z"),
    stipple(21, 16, 22, 3),
    line(repeat(17, (i) => `M${8 + i * 3} 29v17`), 1.2),
  ].join("");
}

function underside() {
  return [
    ink("M5 5h10v6H5zM55 5h10v6H55zM5 49h10v6H5zM55 49h10v6H55z"),
    line("M9 13H61V45H9z"),
    ink("M28 20v17l5-4 4 8 4-2-4-8h8z"),
    line("M25 20h-5M28 17v-3M25 17l-3-3"),
  ].join("");
}

export function faceArt(id: FaceId, appearance: Appearance): string {
  switch (id) {
    case "front": return front(appearance);
    case "back": return back(appearance.night);
    case "left":
    case "right": return side(id === "left", appearance.night);
    case "top": return roof();
    case "bottom": return underside();
    case "bevelLeft":
    case "bevelRight": return stipple(1, 1, 58, 4);
  }
}
