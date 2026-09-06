import { describe, expect, it } from "vitest";

import { placeBalloon, type Rect, type Viewport } from "./placeBalloon";

const viewport: Viewport = {
  width: 800,
  height: 600,
  minTop: 42,
  margin: 8,
};

const body = { width: 120, height: 48 };

const place = (target: Rect) =>
  placeBalloon({
    target,
    body,
    viewport,
    gap: 8,
    scale: 1,
  });

describe("placeBalloon", () => {
  it("places the balloon above a centered target with a bottom beak", () => {
    const result = place({ left: 360, top: 280, width: 80, height: 64 });
    expect(result.beak).toMatch(/^bottom/);
    expect(result.top + body.height).toBeLessThan(280);
    expect(result.left).toBeGreaterThanOrEqual(viewport.margin);
    expect(result.left + body.width).toBeLessThanOrEqual(
      viewport.width - viewport.margin,
    );
  });

  it("flips below the target when there is no room under the topbar", () => {
    const result = place({ left: 360, top: 50, width: 80, height: 32 });
    expect(result.beak).toMatch(/^top/);
    expect(result.top).toBeGreaterThanOrEqual(50 + 32);
  });

  it("uses a left beak when vertical sides are blocked on the left edge", () => {
    const result = place({ left: 8, top: 80, width: 48, height: 480 });
    expect(result.beak).toMatch(/^left/);
    expect(result.left).toBeGreaterThanOrEqual(8 + 48);
  });

  it("uses a right beak when vertical sides are blocked on the right edge", () => {
    const result = place({ left: 740, top: 80, width: 48, height: 480 });
    expect(result.beak).toMatch(/^right/);
    expect(result.left + body.width).toBeLessThanOrEqual(740);
  });

  it("picks the left-sided top beak when the target is in the top-left corner", () => {
    const result = place({ left: 12, top: 48, width: 40, height: 40 });
    expect(result.beak).toBe("topLeft");
  });

  it("picks the right-sided top beak when the target is in the top-right corner", () => {
    const result = place({ left: 748, top: 48, width: 40, height: 40 });
    expect(result.beak).toBe("topRight");
  });

  it("picks a bottom-left beak in the bottom-left corner", () => {
    const result = place({ left: 12, top: 520, width: 40, height: 40 });
    expect(result.beak).toBe("bottomLeft");
  });

  it("picks a bottom-right beak in the bottom-right corner", () => {
    const result = place({ left: 748, top: 520, width: 40, height: 40 });
    expect(result.beak).toBe("bottomRight");
  });

  it("clamps into the viewport instead of overflowing", () => {
    const result = placeBalloon({
      target: { left: 790, top: 10, width: 20, height: 20 },
      body: { width: 220, height: 80 },
      viewport,
      gap: 8,
      scale: 1,
    });
    expect(result.left).toBeGreaterThanOrEqual(viewport.margin);
    expect(result.top).toBeGreaterThanOrEqual(viewport.minTop);
    expect(result.left).toBeLessThanOrEqual(viewport.width - viewport.margin);
  });
});
