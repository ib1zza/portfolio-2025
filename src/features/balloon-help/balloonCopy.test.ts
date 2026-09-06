import { describe, expect, it } from "vitest";

import { getBalloonCopy } from "./balloonCopy";

describe("getBalloonCopy", () => {
  it("returns a dictionary line for known icons", () => {
    expect(getBalloonCopy("projects", "Projects")).toContain("Commercial work");
    expect(getBalloonCopy("trash", "Trash")).toContain("generated files");
  });

  it("falls back to the item name", () => {
    expect(getBalloonCopy("unknown-id", "Mystery")).toBe("Mystery");
  });
});
