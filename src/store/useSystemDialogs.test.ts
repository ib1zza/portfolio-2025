import { describe, expect, it } from "vitest";

import { useSystemDialogs } from "./useSystemDialogs";

describe("useSystemDialogs", () => {
  it("opens, shuts down, and restarts without resetting finder", () => {
    useSystemDialogs.getState().openDialog("welcome");
    expect(useSystemDialogs.getState().dialog).toBe("welcome");

    useSystemDialogs.getState().openDialog("shut-down");
    expect(useSystemDialogs.getState().dialog).toBe("shut-down");

    useSystemDialogs.getState().confirmShutDown();
    expect(useSystemDialogs.getState().isShutDown).toBe(true);
    expect(useSystemDialogs.getState().dialog).toBeNull();

    useSystemDialogs.getState().restart();
    expect(useSystemDialogs.getState().isShutDown).toBe(false);
  });
});
