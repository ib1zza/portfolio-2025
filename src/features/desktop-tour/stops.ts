import { portfolio } from "../../data/portfolio";

export const stops = [
  {
    id: "3d-outlet", image: "catalog.webp", x: .211, y: .884,
    caption: "I led the frontend team and built this price filter.",
  },
  {
    id: "simplex", image: "services.webp", x: .634, y: .752,
    caption: "I built the service pages and their interactive symptom maps.",
  },
  {
    id: "silkworm", image: "product-page.webp", x: .547, y: .298,
    caption: "I built reusable product views for phones and desktops.",
  },
].map((stop) => ({
  ...stop,
  title: portfolio.projects.find((project) => project.id === stop.id)!.title,
  windowId: "file-" + stop.id + "-readme",
}));

export function isTourReadme(id: string | null | undefined) {
  return stops.some((stop) => stop.windowId === id);
}
