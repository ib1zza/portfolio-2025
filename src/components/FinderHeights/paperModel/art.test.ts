import { expect, it } from "vitest";
import { faceArt } from "./art";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

it("places the embedded PNG on the front only", () => {
  const appearance = { screen: png, night: true };
  expect(faceArt("front", appearance)).toContain(`href="${png}"`);
  expect(faceArt("back", appearance)).not.toContain(png);
});

it("falls back to the smile for external, malformed or oversized image sources", () => {
  const smile = faceArt("front", { night: false });
  for (const screen of [
    "https://example.com/image.png",
    png.replace("image/png", "image/svg+xml"),
    "data:image/png;base64,PHN2Zy8+",
    `${png}" onload="alert(1)`,
    png.replace("AAAANS", "A".repeat(256 * 1024 + 2)),
  ]) {
    expect(faceArt("front", { screen, night: false })).toBe(smile);
  }
});

it("prints the selected desktop icon as vector runs, with no icon title or URL", () => {
  const symbol = Array<boolean>(32 * 32).fill(false);
  symbol.fill(true, 23, 33);
  const art = faceArt("front", { night: true, symbol });
  expect(art).toContain("M23 0h9v1h-9ZM0 1h1v1h-1Z");
  expect(art).not.toContain("<image");
  expect(art).not.toBe(faceArt("front", { night: true, symbol: "tram" }));
  expect(faceArt("front", { night: true, symbol: [true] })).toBe(faceArt("front", { night: true }));
});
