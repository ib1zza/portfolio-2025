import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ONBOARDING_STORAGE_KEY,
  useOnboarding,
} from "./useOnboarding";

describe("useOnboarding", () => {
  beforeEach(() => {
    window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    useOnboarding.setState({ seen: false });
  });

  it("starts unseen by default", () => {
    expect(useOnboarding.getState().seen).toBe(false);
  });

  it("marks seen once and writes versioned storage", async () => {
    useOnboarding.getState().markSeen();
    expect(useOnboarding.getState().seen).toBe(true);

    useOnboarding.getState().markSeen();

    await vi.waitFor(() => {
      expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBe(
        JSON.stringify({ version: 1, data: { seen: true } }),
      );
    });
  });
});
