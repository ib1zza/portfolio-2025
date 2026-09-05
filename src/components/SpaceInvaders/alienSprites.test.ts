import { describe, expect, test } from "vitest";

import { isDarkOnWhite, isMajorityInk } from "./alienSprites";

describe("alienSprites", () => {
  test("treats solid black as ink and gray or faint pixels as paper", () => {
    expect(isDarkOnWhite(0, 0, 0, 255)).toBe(true);
    expect(isDarkOnWhite(160, 160, 160, 255)).toBe(false);
    expect(isDarkOnWhite(0, 0, 0, 80)).toBe(false);
  });

  test("keeps a cell only when most samples are ink", () => {
    expect(isMajorityInk(8, 16)).toBe(true);
    expect(isMajorityInk(7, 16)).toBe(false);
  });
});
