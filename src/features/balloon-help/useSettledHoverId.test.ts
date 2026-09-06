import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BALLOON_HOVER_DELAY_MS,
  useSettledHoverId,
} from "./useSettledHoverId";

describe("useSettledHoverId", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not expose a hover id until the delay elapses", () => {
    const { result } = renderHook(() => useSettledHoverId("projects"));
    expect(result.current).toBeNull();

    act(() => {
      vi.advanceTimersByTime(BALLOON_HOVER_DELAY_MS - 1);
    });
    expect(result.current).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("projects");
  });

  it("keeps the previous id while crossing a gap between icons", () => {
    const { result, rerender } = renderHook(
      ({ id }: { id: string | null }) => useSettledHoverId(id),
      { initialProps: { id: "projects" as string | null } },
    );

    act(() => {
      vi.advanceTimersByTime(BALLOON_HOVER_DELAY_MS);
    });
    expect(result.current).toBe("projects");

    rerender({ id: null });
    rerender({ id: "trash" });

    expect(result.current).toBe("projects");

    act(() => {
      vi.advanceTimersByTime(BALLOON_HOVER_DELAY_MS);
    });
    expect(result.current).toBe("trash");
  });
});
