import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSystemDialogs } from "../../store/useSystemDialogs";
import { SystemDialogHost } from "./SystemDialogHost";

describe("SystemDialogHost", () => {
  beforeEach(() => {
    useSystemDialogs.setState({ dialog: null, isShutDown: false });
  });

  it("renders shut-down dialog and handles cancel", async () => {
    useSystemDialogs.setState({ dialog: "shut-down", isShutDown: false });
    render(<SystemDialogHost />);

    expect(
      screen.getByText(/Are you sure you want to shut down this Macintosh\?/i),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(useSystemDialogs.getState().dialog).toBeNull();
  });

  it("renders shut-down dialog and handles confirm", async () => {
    useSystemDialogs.setState({ dialog: "shut-down", isShutDown: false });
    render(<SystemDialogHost />);

    await userEvent.click(screen.getByRole("button", { name: "Shut Down" }));
    expect(useSystemDialogs.getState().isShutDown).toBe(true);
  });

  it("renders print dialog and handles cancel", async () => {
    useSystemDialogs.setState({ dialog: "print", isShutDown: false });
    render(<SystemDialogHost />);

    expect(
      screen.getByText(/Chooser: LaserWriter Select 360/i),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(useSystemDialogs.getState().dialog).toBeNull();
  });
});
