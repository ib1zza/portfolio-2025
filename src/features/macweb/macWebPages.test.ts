import { describe, expect, it } from "vitest";

import { getMacWebPages, MACWEB_DITHER_ERROR } from "./macWebPages";

describe("macWebPages", () => {
  it("bookmarks live sites and uses project snapshots", () => {
    const pages = getMacWebPages();
    const simplex = pages.find((page) => page.id === "simplex");
    const outlet = pages.find((page) => page.id === "3d-outlet");
    const silkworm = pages.find((page) => page.id === "silkworm");
    const portfolioPage = pages.find((page) => page.id === "portfolio-2025");

    expect(MACWEB_DITHER_ERROR).toBe(-400);
    expect(portfolioPage?.liveUrl).toContain("ib1zza.me");
    expect(portfolioPage?.snapshotSrcs[0]).toContain(
      "/projects/macintosh-portfolio/fullsize-mac.webp",
    );
    expect(simplex?.liveUrl).toContain("simplexclinic.ru");
    expect(simplex?.snapshotSrcs[0]).toContain("/projects/simplex/simplex-fullsize.webp");
    expect(outlet?.liveUrl).toContain("3d-outlet.ru");
    expect(outlet?.snapshotSrcs[0]).toContain("/projects/3d-outlet/fullsize.webp");
    expect(silkworm?.snapshotSrcs[0]).toContain("/projects/silkworm/fullsize.webp");
    expect(pages.some((page) => page.id === "realtime-chat")).toBe(false);
    expect(pages.some((page) => page.id === "kanban")).toBe(false);
  });
});
