import { describe, expect, it } from "vitest";

import {
  RESEDIT_KINDS,
  RESEDIT_RESOURCES,
} from "./resEditCatalog";

describe("resEditCatalog", () => {
  it("gives every resource Get Info fields and unique ids", () => {
    const ids = RESEDIT_RESOURCES.map((item) => item.id);

    expect(new Set(ids).size).toBe(ids.length);

    for (const item of RESEDIT_RESOURCES) {
      expect(RESEDIT_KINDS).toContain(item.kind);
      expect(item.size.length).toBeGreaterThan(0);
      expect(item.location.length).toBeGreaterThan(0);
      expect(item.attributes.length).toBeGreaterThan(0);
      expect(item.detail.length).toBeGreaterThan(0);
    }
  });

  it("covers live DITL and ICN# previews", () => {
    const ditl = RESEDIT_RESOURCES.filter((item) => item.kind === "DITL");
    const icons = RESEDIT_RESOURCES.filter((item) => item.kind === "ICN#");

    expect(ditl.every((item) => item.dialogTitle && item.dialogBody)).toBe(true);
    expect(ditl.some((item) => item.action?.type === "dialog")).toBe(true);
    expect(icons.every((item) => item.icon)).toBe(true);
    expect(icons.some((item) => item.icon === "app-resEdit")).toBe(true);
  });
});
