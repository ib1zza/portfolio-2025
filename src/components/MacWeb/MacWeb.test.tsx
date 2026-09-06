import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("../DitherStudio/ditherCanvas", () => ({
  drawDitheredImage: vi.fn(),
  drawDitheredImageToSize: vi.fn(),
}));

import { MacWeb } from "./MacWeb";

describe("MacWeb", () => {
  it("shows the dither error for Simplex and can switch to Live", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Simplex Clinic" }));

    expect(screen.getByText("The page could not be dithered.")).toBeInTheDocument();
    expect(screen.getByText("Error: -400")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try Live" }));
    expect(screen.getByTitle("Simplex Clinic")).toBeInTheDocument();
    expect(screen.getByText(/iframe/i)).toBeInTheDocument();
  });

  it("scrolls snapshot sheets for Silkworm", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Silkworm" }));
    expect(screen.getByLabelText("Page").querySelector("canvas")).toBeTruthy();
    expect(screen.getByText(/macWebSnapshots/i)).toBeInTheDocument();
  });
});
