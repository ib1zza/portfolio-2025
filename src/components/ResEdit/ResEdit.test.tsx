import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const startCursorOverride = vi.fn(() => vi.fn());

vi.mock("../../contexts/cursor", () => ({
  useCursor: () => ({
    cursor: "arrow",
    setCursor: vi.fn(),
    resetCursor: vi.fn(),
    startCursorOverride,
  }),
}));

vi.mock("../../constants/responsive", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../constants/responsive")>();
  return {
    ...actual,
    isCoarsePointerMode: () => false,
  };
});

import { useSystemDialogs } from "../../store/useSystemDialogs";
import { useWindowManager } from "../../store/useWindowManager";
import { ResEdit } from "./ResEdit";

describe("ResEdit", () => {
  afterEach(() => {
    useWindowManager.getState().resetWindows();
    useSystemDialogs.setState({ dialog: null, isShutDown: false });
    vi.clearAllMocks();
  });

  it("overrides the cursor from a CURS resource", async () => {
    render(<ResEdit />);

    await userEvent.click(screen.getByRole("button", { name: /watch/i }));
    expect(startCursorOverride).toHaveBeenCalledWith("watch");
    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("System Folder:Cursors")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "FONT" }));
    expect(screen.getByRole("button", { name: "ChiKareGo2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "FONT" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "ChiKareGo2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/9 pt/)).toBeInTheDocument();
  });

  it("opens a live DITL from Get Info", async () => {
    const openDialog = vi.spyOn(useSystemDialogs.getState(), "openDialog");
    render(<ResEdit />);

    await userEvent.click(screen.getByRole("button", { name: "DITL" }));
    await userEvent.click(
      screen.getByRole("button", { name: "About This Macintosh" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Try dialog" }));

    expect(openDialog).toHaveBeenCalledWith("about-mac");
    expect(screen.getByText(/Memory:/)).toBeInTheDocument();
  });

  it("opens Dither Studio from a CODE resource", async () => {
    const openWindow = vi.spyOn(useWindowManager.getState(), "openWindow");
    render(<ResEdit />);

    await userEvent.click(screen.getByRole("button", { name: "CODE" }));
    await userEvent.click(screen.getByRole("button", { name: "Bayer" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Open Dither Studio" }),
    );

    expect(openWindow).toHaveBeenCalledWith(
      "ditherStudio",
      "Dither Studio",
      "ditherStudio",
      undefined,
      expect.anything(),
      undefined,
      undefined,
    );
    expect(screen.getByText(/bayerThreshold/)).toBeInTheDocument();
  });

  it("shows inverted ICN# preview", async () => {
    render(<ResEdit />);

    await userEvent.click(screen.getByRole("button", { name: "ICN#" }));
    await userEvent.click(screen.getByRole("button", { name: "Trash" }));

    expect(screen.getByText("normal")).toBeInTheDocument();
    expect(screen.getByText("selected")).toBeInTheDocument();
    expect(screen.getByText("Desktop")).toBeInTheDocument();
  });
});
