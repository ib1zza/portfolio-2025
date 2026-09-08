import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Chooser } from "./Chooser";
import s from "./Chooser.module.scss";

describe("Chooser", () => {
  it("renders all devices and initially selects the first device", () => {
    render(<Chooser />);

    const buttons = screen.getAllByRole("button");
    // Should render devices buttons + Create button
    expect(buttons.length).toBeGreaterThan(1);

    const firstDeviceButton = buttons[0];
    expect(firstDeviceButton).toHaveClass(s.selected);
  });

  it("updates selected device on click", () => {
    render(<Chooser />);

    const buttons = screen.getAllByRole("button");
    const firstDevice = buttons[0];
    const secondDevice = buttons[1];

    expect(firstDevice).toHaveClass(s.selected);
    expect(secondDevice).not.toHaveClass(s.selected);

    fireEvent.click(secondDevice);

    expect(firstDevice).not.toHaveClass(s.selected);
    expect(secondDevice).toHaveClass(s.selected);
  });

  it("opens link on double click or Create button click", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<Chooser />);

    const buttons = screen.getAllByRole("button");
    const firstDevice = buttons[0];

    fireEvent.doubleClick(firstDevice);
    expect(openSpy).toHaveBeenCalledWith(
      expect.any(String),
      "_blank",
      "noopener,noreferrer",
    );

    const createButton = screen.getByRole("button", { name: "Create" });
    fireEvent.click(createButton);
    expect(openSpy).toHaveBeenCalledTimes(2);

    openSpy.mockRestore();
  });
});
