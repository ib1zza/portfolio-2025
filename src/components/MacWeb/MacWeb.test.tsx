import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { getMacWebPages } from "../../features/macweb/macWebPages";
import { MacWeb } from "./MacWeb";

describe("MacWeb", () => {
  it("highlights the current bookmark like ResEdit selection", async () => {
    const [first, second] = getMacWebPages();
    if (!first || !second) {
      throw new Error("expected at least two MacWeb bookmarks");
    }

    render(<MacWeb isActive />);

    expect(screen.getByRole("button", { name: first.title })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await userEvent.click(screen.getByRole("button", { name: second.title }));
    expect(screen.getByRole("button", { name: second.title })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: first.title })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows a snapshot image for Simplex", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Simplex Clinic" }));

    const page = screen.getByLabelText("Page");
    const snapshot = page.querySelector("img");
    expect(snapshot).toBeTruthy();
    expect(snapshot).not.toHaveAttribute("style");
    expect(page.querySelector("canvas")).toBeNull();
  });

  it("shows the missing-snapshot error for the portfolio bookmark and can switch to Live", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(
      screen.getByRole("button", { name: "Macintosh Portfolio" }),
    );

    expect(screen.getByText("No snapshot for this bookmark.")).toBeInTheDocument();
    expect(screen.getByText("Error: -400")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try Live" }));
    expect(screen.getByTitle("Macintosh Portfolio")).toBeInTheDocument();
    expect(screen.getByText(/iframe/i)).toBeInTheDocument();
  });

  it("keeps the Open Window action with a shorter mobile label", () => {
    render(<MacWeb isActive />);

    const open = screen.getByRole("button", { name: "Open Window" });
    expect(open.querySelector("[class*='mobileHidden']")).toHaveTextContent(
      "Window",
    );
  });

  it("scrolls snapshot sheets for Silkworm", async () => {
    render(<MacWeb isActive />);

    await userEvent.click(screen.getByRole("button", { name: "Silkworm" }));
    expect(screen.getByLabelText("Page").querySelector("img")).toBeTruthy();
    expect(screen.getByText(/macWebSnapshots/i)).toBeInTheDocument();
  });
});
