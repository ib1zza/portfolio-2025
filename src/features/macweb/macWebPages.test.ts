import { describe, expect, it } from "vitest";

import { getMacWebPages, MACWEB_DITHER_ERROR } from "./macWebPages";

describe("macWebPages", () => {
  it("bookmarks live sites and leaves Simplex without a snapshot", () => {
    const pages = getMacWebPages();
    const simplex = pages.find((page) => page.id === "simplex");
    const silkworm = pages.find((page) => page.id === "silkworm");

    expect(MACWEB_DITHER_ERROR).toBe(-400);
    expect(simplex?.liveUrl).toContain("simplexclinic.ru");
    expect(simplex?.snapshotSrcs).toEqual([]);
    expect(silkworm?.snapshotSrcs[0]).toContain("preview.webp");
  });
});
