import { portfolio, type PortfolioProject } from "../../data/portfolio";

export interface MacWebPage {
  id: string;
  title: string;
  address: string;
  liveUrl: string;
  snapshotSrcs: string[];
}

export const MACWEB_DITHER_ERROR = -400;

export const getMacWebPages = (): MacWebPage[] =>
  portfolio.projects.flatMap((project: PortfolioProject) => {
    if (project.kind === "legacy") return [];
    const live = project.links.find((link) => link.label === "Live");
    if (!live) return [];

    try {
      const host = new URL(live.href).host;
      const snapshotSrcs = (
        project.macWebSnapshots ??
        project.images ??
        []
      ).map((image) => image.src);

      return [
        {
          id: project.id,
          title: project.title,
          address: host,
          liveUrl: live.href,
          snapshotSrcs,
        },
      ];
    } catch {
      return [];
    }
  });
