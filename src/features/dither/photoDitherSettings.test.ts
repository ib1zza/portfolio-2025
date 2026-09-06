import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_PHOTO_DITHER_SETTINGS } from "../../components/DitherStudio/ditherTypes";
import {
  PHOTO_DITHER_CATALOG,
  clearPhotoDitherOverride,
  formatPhotoDitherCatalogSnippet,
  formatPhotoDitherSummary,
  resolvePhotoDitherSettings,
  resetPhotoDitherOverridesForTests,
  savePhotoDitherOverride,
} from "./photoDitherSettings";

describe("photoDitherSettings", () => {
  beforeEach(() => {
    resetPhotoDitherOverridesForTests();
  });

  it("resolves catalog settings per photo instead of one shared default", () => {
    expect(resolvePhotoDitherSettings(["media/photo/8.png"])).toEqual(
      PHOTO_DITHER_CATALOG["media/photo/8.png"],
    );
    expect(resolvePhotoDitherSettings(["media/photo/paul.jpg"])).toEqual(
      PHOTO_DITHER_CATALOG["media/photo/paul.jpg"],
    );
    expect(resolvePhotoDitherSettings(["unknown.png"])).toEqual(
      DEFAULT_PHOTO_DITHER_SETTINGS,
    );
  });

  it("prefers a saved override over the catalog entry", () => {
    const next = {
      ...PHOTO_DITHER_CATALOG["media/photo/8.png"],
      threshold: 200,
      mode: "threshold" as const,
    };

    savePhotoDitherOverride("media/photo/8.png", next);

    expect(resolvePhotoDitherSettings(["media/photo/8.png"])).toEqual(next);
    clearPhotoDitherOverride("media/photo/8.png");
    expect(resolvePhotoDitherSettings(["media/photo/8.png"])).toEqual(
      PHOTO_DITHER_CATALOG["media/photo/8.png"],
    );
  });

  it("formats a readable preset summary and a paste-ready catalog snippet", () => {
    const settings = PHOTO_DITHER_CATALOG["media/photo/torretto.jpg"];

    expect(formatPhotoDitherSummary({ ...settings, invert: true })).toBe(
      "atkinson · threshold 101 · contrast 3 · 512 px · invert",
    );
    expect(
      formatPhotoDitherCatalogSnippet("media/photo/torretto.jpg", settings),
    ).toContain('"media/photo/torretto.jpg"');
    expect(
      formatPhotoDitherCatalogSnippet("media/photo/torretto.jpg", settings),
    ).toContain('mode: "atkinson"');
  });
});
