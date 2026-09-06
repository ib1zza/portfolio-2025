import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Balloon } from "./Balloon";
import { BEAK_IDS } from "./balloonMetrics";

describe("Balloon", () => {
  it("renders copy inside the chrome", () => {
    render(<Balloon beak="bottomLeft">Drop saved icons here.</Balloon>);
    expect(screen.getByText("Drop saved icons here.")).toBeInTheDocument();
  });

  it.each(BEAK_IDS)("exposes data-beak=%s", (beak) => {
    const { container } = render(<Balloon beak={beak}>Hi</Balloon>);
    expect(container.querySelector(`[data-beak="${beak}"]`)).not.toBeNull();
  });

  it("draws four corner slices and a beak", () => {
    const { container } = render(<Balloon beak="topLeft">OK</Balloon>);
    expect(container.querySelectorAll("svg")).toHaveLength(5);
  });
});
