import { describe, expect, it } from "vitest";

import { getCvBlocks } from "./cvContent";

describe("getCvBlocks", () => {
  it("builds a one-page English resume", () => {
    const blocks = getCvBlocks("en");
    const title = blocks.find((block) => block.type === "title");
    const headings = blocks
      .filter((block) => block.type === "heading")
      .map((block) => block.text);

    expect(title).toEqual({ type: "title", text: "Mikhail Pshenichny" });
    expect(headings).toEqual(["Focus", "Experience", "Featured", "Contact"]);
  });

  it("builds a Russian copy with the same sections", () => {
    const blocks = getCvBlocks("ru");
    const headings = blocks
      .filter((block) => block.type === "heading")
      .map((block) => block.text);

    expect(headings).toEqual(["Фокус", "Опыт", "Проекты", "Контакты"]);
  });
});
