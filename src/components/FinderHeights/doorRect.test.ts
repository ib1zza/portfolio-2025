import { expect, it, vi } from "vitest";
import { canvasRect } from "./doorRect";
import { drawStreet } from "./Street";
import { shopDoor } from "./StreetShops";

vi.mock("./transit", () => ({ walker: () => {} }));
vi.mock("./StreetShops", async (original) => ({
  ...await original<typeof import("./StreetShops")>(),
  storefront: (id: number) => id,
}));

it("anchors the fallback outline to the same columns painted on the street", () => {
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 550;
  canvas.getBoundingClientRect = () => new DOMRect(100, 25, canvas.width, canvas.height);
  const columns: number[] = [];
  const context = new Proxy({
    canvas,
    drawImage(id: number, u: number, _v: number, _w: number, _h: number, x: number) {
      // The same stop repeats in the distance on the right half of the canvas.
      if (id !== 4 || x >= canvas.width / 2) return;
      if (u >= shopDoor.x && u < shopDoor.x + shopDoor.width) columns.push(x);
    },
  }, {
    get: (target, key) => Reflect.get(target, key) ?? (() => {}),
  }) as unknown as CanvasRenderingContext2D;
  const hits = drawStreet(context, 4, 0, false, 4, false);
  const { left, top, right, bottom } = hits.find((hit) => hit.index === 4)!.door;
  const rect = canvasRect(canvas, left, top, right, bottom);
  expect(rect?.left).toBe(100 + Math.min(...columns));
  expect(rect?.width).toBe(columns.length);
  expect(rect?.height).toBeGreaterThan(100);
});
