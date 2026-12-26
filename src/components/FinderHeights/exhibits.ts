import { portfolio } from "../../data/portfolio";
import { places } from "./island";
import { tramStops } from "./world/tramPath";

const works: Record<number, string> = {
  4: "portfolio-2025",
  3: "simplex",
  6: "kanban",
  7: "silkworm",
  8: "realtime-chat",
  5: "3d-outlet",
};

export const exhibits = places.map(({ id, name, url }) => {
  const film = portfolio.projects.find((project) => project.id === works[id]);
  const title = film?.title ?? (id === 1 ? "Project Cinema" : name);
  return { id, title, film: film?.id, target: film ? "project-" + film.id : url };
});

export const lineNine = tramStops.map((id) => exhibits[id]);
