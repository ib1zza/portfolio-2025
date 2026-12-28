import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { MacAlertDialog } from "./MacAlertDialog";

describe("MacAlertDialog", () => {
  const defaultProps = {
    title: "Shut Down",
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
  };

  it("renders title and message", () => {
    render(
      <MacAlertDialog {...defaultProps}>
        Are you sure you want to shut down this Macintosh?
      </MacAlertDialog>,
    );

    expect(screen.getByText("Shut Down")).toBeInTheDocument();
    expect(
      screen.getByText("Are you sure you want to shut down this Macintosh?"),
    ).toBeInTheDocument();
  });

  it("calls onConfirm when OK is clicked", async () => {
    const handleConfirm = vi.fn();
    render(
      <MacAlertDialog {...defaultProps} onConfirm={handleConfirm}>
        Confirm
      </MacAlertDialog>,
    );

    await userEvent.click(screen.getByText("OK"));
    expect(handleConfirm).toHaveBeenCalled();
  });

  it("calls onCancel when Cancel is clicked", async () => {
    const handleCancel = vi.fn();
    render(
      <MacAlertDialog {...defaultProps} onCancel={handleCancel}>
        Confirm
      </MacAlertDialog>,
    );

    await userEvent.click(screen.getByText("Cancel"));
    expect(handleCancel).toHaveBeenCalled();
  });

  it("calls onCancel when Escape is pressed", async () => {
    const handleCancel = vi.fn();
    render(
      <MacAlertDialog {...defaultProps} onCancel={handleCancel}>
        Confirm
      </MacAlertDialog>,
    );

    await userEvent.keyboard("[Escape]");
    expect(handleCancel).toHaveBeenCalled();
  });

  it("allows Escape to cancel an IME candidate without closing the dialog", () => {
    const onCancel = vi.fn();
    render(<MacAlertDialog {...defaultProps} onCancel={onCancel}><input /></MacAlertDialog>);
    const input = screen.getByRole("textbox");
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("renders a leading footer action", async () => {
    const handleLeading = vi.fn();
    render(
      <MacAlertDialog
        {...defaultProps}
        hideCancel
        leadingLabel="Open Mikhail.cv"
        onLeading={handleLeading}
      >
        Welcome
      </MacAlertDialog>,
    );

    await userEvent.click(screen.getByText("Open Mikhail.cv"));
    expect(handleLeading).toHaveBeenCalled();
  });

  it("hides Cancel when hideCancel is set", () => {
    render(
      <MacAlertDialog {...defaultProps} hideCancel>
        Done
      </MacAlertDialog>,
    );

    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    expect(screen.getByText("OK")).toBeInTheDocument();
  });

  it("renders with dialog role and aria-modal", () => {
    render(<MacAlertDialog {...defaultProps}>Hello</MacAlertDialog>);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });
});
