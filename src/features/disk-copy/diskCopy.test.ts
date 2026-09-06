import { describe, expect, it } from "vitest";

import { getDiskPreviewEntries, getMikhailTxt, getReadMeFirstTxt } from "./diskCopy";

describe("diskCopy", () => {
  it("writes a plaintext resume and skips models", () => {
    const resume = getMikhailTxt();
    const readme = getReadMeFirstTxt();

    expect(resume).toContain("Mikhail");
    expect(resume).toContain("Frontend");
    expect(readme).toContain("Read Me First");
    expect(readme).not.toContain(".glb");
    expect(getDiskPreviewEntries().every((entry) => entry.src.includes("/projects/"))).toBe(
      true,
    );
  });
});
