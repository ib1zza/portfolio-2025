import { describe, expect, it } from "vitest";

import { getMacWebPages, MACWEB_DITHER_ERROR } from "./macWebPages";

describe("macWebPages", () => {
  it("bookmarks live sites and uses project snapshots", () => {
    const pages = getMacWebPages();
    const simplex = pages.find((page) => page.id === "simplex");
    const outlet = pages.find((page) => page.id === "3d-outlet");
    const silkworm = pages.find((page) => page.id === "silkworm");

    expect(MACWEB_DITHER_ERROR).toBe(-400);
    expect(simplex?.liveUrl).toContain("simplexclinic.ru");
    expect(simplex?.snapshotSrcs[0]).toContain("/projects/simplex/macweb-home.png");
    expect(outlet?.liveUrl).toContain("3d-outlet.ru");
    expect(outlet?.snapshotSrcs[0]).toContain("/projects/3d-outlet/macweb-home.png");
    expect(silkworm?.snapshotSrcs[0]).toContain("preview.webp");
  });
});
