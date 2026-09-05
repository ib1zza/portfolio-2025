import { afterEach, describe, expect, test } from "vitest";

import { HIGH_SCORE_KEY, readHighScore, recordHighScore, writeHighScore } from "./highScore";

describe("space invaders high score", () => {
  afterEach(() => {
    window.localStorage.removeItem(HIGH_SCORE_KEY);
  });

  test("reads zero when nothing is stored", () => {
    expect(readHighScore()).toBe(0);
  });

  test("persists and reads a high score", () => {
    writeHighScore(420);
    expect(readHighScore()).toBe(420);
  });

  test("only replaces the stored high score when beaten", () => {
    writeHighScore(100);
    expect(recordHighScore(80)).toBe(100);
    expect(recordHighScore(250)).toBe(250);
    expect(readHighScore()).toBe(250);
  });
});
