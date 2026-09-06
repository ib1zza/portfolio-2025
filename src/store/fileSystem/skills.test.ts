import { describe, expect, it } from "vitest";

import {
  extensionFileName,
  extensionItemId,
  projectsUsingSkill,
  skillMatchesStackItem,
} from "./skills";
import { portfolio } from "../../data/portfolio";

describe("skills", () => {
  it("matches versioned stack tokens without swallowing GitHub as Git", () => {
    expect(skillMatchesStackItem("React", "React 19")).toBe(true);
    expect(skillMatchesStackItem("Nuxt", "Nuxt 4")).toBe(true);
    expect(skillMatchesStackItem("Git", "GitHub")).toBe(false);
    expect(skillMatchesStackItem("TypeScript", "TypeScript")).toBe(true);
  });

  it("lists Simplex under Nuxt and not under Jest", () => {
    const nuxtProjects = projectsUsingSkill("Nuxt", portfolio.projects);
    expect(nuxtProjects.map((project) => project.id)).toContain("simplex");
    expect(
      projectsUsingSkill("Jest", portfolio.projects).map((project) => project.id),
    ).not.toContain("simplex");
  });

  it("builds Finder names for extensions", () => {
    expect(extensionItemId("Redux Toolkit")).toBe("ext-reduxtoolkit");
    expect(extensionFileName("Nuxt")).toBe("Nuxt.ext");
  });
});
