import { describe, expect, it } from "vitest";

import { crc32, createStoredZip } from "./storedZip";

describe("storedZip", () => {
  it("builds a PK zip with the given file names", () => {
    const zip = createStoredZip([
      { name: "Mikhail.txt", data: new TextEncoder().encode("hello") },
    ]);
    const text = new TextDecoder().decode(zip);

    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(text).toContain("Mikhail.txt");
    expect(crc32(new TextEncoder().encode("hello"))).toBeGreaterThan(0);
  });
});
