import { describe, expect, it } from "vitest";

import { formatExtension, formatProject } from "./content";

describe("formatProject", () => {
  it("uses MacWrite page headings for case studies", () => {
    const blocks = formatProject({
      id: "demo",
      title: "Demo",
      year: "2026",
      status: "Live",
      role: "Frontend developer",
      stack: ["Nuxt"],
      summary: "A clinic site.",
      highlights: ["Shipped"],
      caseStudy: {
        problem: "Needed a site.",
        solution: "Built a UI kit.",
        result: "It shipped.",
      },
      images: [{ src: "/projects/demo/preview.webp", alt: "Home" }],
      links: [],
    });

    const headings = blocks
      .filter((block) => block.type === "heading")
      .map((block) => block.text);

    expect(headings).toEqual(
      expect.arrayContaining(["Problem", "Solution", "Result", "Screens"]),
    );
    expect(headings).not.toContain("Case Study");
  });
});

describe("formatExtension", () => {
  it("lists Simplex on Nuxt.ext", () => {
    const blocks = formatExtension("Nuxt");
    const used = blocks.find((block) => block.type === "list");
    expect(used?.type).toBe("list");
    if (used?.type === "list") {
      expect(used.items.some((item) => item.includes("Simplex Clinic"))).toBe(
        true,
      );
    }
  });
});
