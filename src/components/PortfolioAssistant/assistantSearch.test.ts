import { describe, expect, test } from "vitest";

import { localAssistantProvider } from "./assistantSearch";

describe("assistantSearch", () => {
  test("indexes desktop apps for a desktop question", async () => {
    const answer = await localAssistantProvider.generateAnswer({
      question: "What's on this desktop?",
      language: "en",
      hits: [],
      portfolioContext: {} as never,
    });

    expect(answer.hits.some((hit) => hit.kind === "app")).toBe(true);
    expect(answer.text).toMatch(/Icon Painter/);
    expect(answer.suggestedQuestions).toContain("What's on this desktop?");
  });

  test("indexes easter eggs for a secret question", async () => {
    const answer = await localAssistantProvider.generateAnswer({
      question: "hidden easter eggs",
      language: "en",
      hits: [],
      portfolioContext: {} as never,
    });

    expect(answer.hits.some((hit) => hit.kind === "secret")).toBe(true);
    expect(answer.text).toMatch(/HyperCard Stack/);
    expect(answer.text).toMatch(/Terminal Matrix/);
  });

  test("still answers Simplex from portfolio data", async () => {
    const answer = await localAssistantProvider.generateAnswer({
      question: "What did you do in Simplex",
      language: "en",
      hits: [],
      portfolioContext: {} as never,
    });

    expect(answer.hits.some((hit) => hit.id === "simplex")).toBe(true);
    expect(answer.text).toMatch(/Nuxt/);
  });
});
