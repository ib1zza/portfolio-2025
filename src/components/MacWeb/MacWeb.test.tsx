import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MacWeb } from "./MacWeb";

describe("MacWeb", () => {
  it("shows a snapshot image for Simplex", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Simplex Clinic" }));

    const page = screen.getByLabelText("Page");
    expect(page.querySelector("img")).toBeTruthy();
    expect(page.querySelector("canvas")).toBeNull();
  });

  it("shows the missing-snapshot error for the portfolio bookmark and can switch to Live", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(
      screen.getByRole("button", { name: "Classic Macintosh Portfolio" }),
    );

    expect(screen.getByText("No snapshot for this bookmark.")).toBeInTheDocument();
    expect(screen.getByText("Error: -400")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try Live" }));
    expect(screen.getByTitle("Classic Macintosh Portfolio")).toBeInTheDocument();
    expect(screen.getByText(/iframe/i)).toBeInTheDocument();
  });

  it("scrolls snapshot sheets for Silkworm", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Silkworm" }));
    expect(screen.getByLabelText("Page").querySelector("img")).toBeTruthy();
    expect(screen.getByText(/macWebSnapshots/i)).toBeInTheDocument();
  });
});
