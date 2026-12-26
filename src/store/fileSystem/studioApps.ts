import type { AppItem, LinkItem } from "./types";

export const studioApps = [
  { id: "printLab", name: "Print Lab", app: "print-lab" },
  { id: "clockwork", name: "Clockwork", app: "clockwork" },
] as const satisfies readonly Pick<AppItem, "id" | "name" | "app">[];

export function openFinderLink({ href }: Pick<LinkItem, "href">) {
  window.open(href, "_blank", "noopener,noreferrer");
}
