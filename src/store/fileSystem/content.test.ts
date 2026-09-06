import { describe, expect, it } from "vitest";

import {
  formatExtension,
  formatProject,
  formatWorkDiskReadme,
} from "./content";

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

describe("formatWorkDiskReadme", () => {
  it("formats GROKHOTOV readme with office experience and teamwork details", () => {
    const blocks = formatWorkDiskReadme(
      "GROKHOTOV",
      "Sep 2025 - Mar 2026",
      "Nuxt developer",
      "grokhotovHd",
    );

    const paragraphs = blocks
      .filter((b) => b.type === "paragraph")
      .map((b) => b.text);

    expect(paragraphs.some((p) => p.includes("first on-site office experience"))).toBe(
      true,
    );
    expect(paragraphs.some((p) => p.includes("Simplex"))).toBe(true);

    const listBlock = blocks.find((b) => b.type === "list");
    expect(listBlock?.type).toBe("list");
    if (listBlock?.type === "list") {
      expect(listBlock.items).toContain("Big Data House");
      expect(listBlock.items).toContain("Cosmostom");
    }
  });

  it("formats ApexNovaTech readme with remote junior experience details", () => {
    const blocks = formatWorkDiskReadme(
      "ApexNovaTech",
      "Jan 2025 - Aug 2025",
      "React + TypeScript developer",
      "apexHd",
    );

    const paragraphs = blocks
      .filter((b) => b.type === "paragraph")
      .map((b) => b.text);

    expect(
      paragraphs.some((p) => p.includes("first commercial experience")),
    ).toBe(true);
    expect(paragraphs.some((p) => p.includes("remotely"))).toBe(true);
    expect(paragraphs.some((p) => p.includes("dating platform"))).toBe(true);
  });

  it("formats 3D Outlet readme with lead frontend and leadership details", () => {
    const blocks = formatWorkDiskReadme(
      "3D Outlet",
      "Mar 2026 - Present",
      "Lead Frontend developer",
      "outletHd",
    );

    const paragraphs = blocks
      .filter((b) => b.type === "paragraph")
      .map((b) => b.text);

    expect(
      paragraphs.some((p) => p.includes("Lead Frontend Developer")),
    ).toBe(true);
    expect(paragraphs.some((p) => p.includes("3D printers"))).toBe(true);
    expect(paragraphs.some((p) => p.includes("AI-assisted"))).toBe(true);
  });
});
