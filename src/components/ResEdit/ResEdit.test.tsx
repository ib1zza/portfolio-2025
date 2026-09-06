import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const startCursorOverride = vi.fn(() => vi.fn());

vi.mock("../../contexts/cursor", () => ({
  useCursor: () => ({
    cursor: "arrow",
    setCursor: vi.fn(),
    resetCursor: vi.fn(),
    startCursorOverride,
  }),
}));

vi.mock("../../constants/responsive", () => ({
  isCoarsePointerMode: () => false,
}));

import { ResEdit } from "./ResEdit";

describe("ResEdit", () => {
  it("overrides the cursor from a CURS resource", async () => {
    render(<ResEdit />);

    await userEvent.click(screen.getByRole("button", { name: /watch/i }));
    expect(startCursorOverride).toHaveBeenCalledWith("watch");

    await userEvent.click(screen.getByRole("button", { name: "FONT" }));
    expect(screen.getByText("ChiKareGo2")).toBeInTheDocument();
  });
});
