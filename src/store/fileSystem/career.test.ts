import { describe, expect, it } from "vitest";

import { WORK_DISKS, workDiskAliasId } from "./career";

describe("career disks", () => {
  it("keeps GROKHOTOV aliases pointed at studio cases", () => {
    const grokhotov = WORK_DISKS.find((disk) => disk.id === "grokhotovHd");
    expect(grokhotov?.projectIds).toEqual(["simplex"]);
    expect(workDiskAliasId("grokhotovHd", "simplex")).toBe(
      "alias-grokhotovHd-simplex",
    );
  });

  it("mounts 3D Outlet on its own disk", () => {
    const outlet = WORK_DISKS.find((disk) => disk.id === "outletHd");
    expect(outlet?.projectIds).toEqual(["3d-outlet"]);
    expect(workDiskAliasId("outletHd", "3d-outlet")).toBe(
      "alias-outletHd-3d-outlet",
    );
  });

  it("leaves Apex without copied project folders", () => {
    const apex = WORK_DISKS.find((disk) => disk.id === "apexHd");
    expect(apex?.projectIds).toEqual([]);
  });
});
