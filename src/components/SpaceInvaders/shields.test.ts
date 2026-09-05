import { describe, expect, test } from "vitest";

import { ENEMY_CRATER_RADIUS } from "./constants";
import { createShieldPixels, damageShield, findShieldHit } from "./shields";

describe("shield damage", () => {
  test("enemy bombs carve a larger crater than a single pixel", () => {
    const pixels = createShieldPixels();
    const before = pixels.flat().filter(Boolean).length;
    const impact = findShieldHit(pixels, 12, 8, 3, 5);

    expect(impact).not.toBeNull();
    damageShield(pixels, undefined, impact!.x, impact!.y, ENEMY_CRATER_RADIUS);

    const after = pixels.flat().filter(Boolean).length;
    expect(before - after).toBeGreaterThan(20);
  });
});
