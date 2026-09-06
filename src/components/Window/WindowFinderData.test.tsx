import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { WindowFinderData } from "./WindowFinderData";

describe("WindowFinderData", () => {
  test("shows disk stats for folder windows", () => {
    render(<WindowFinderData files={3} />);
    expect(screen.getByText("3 items")).toBeInTheDocument();
    expect(screen.getByText("64 MB in disk")).toBeInTheDocument();
    expect(screen.getByText("128 MB available")).toBeInTheDocument();
  });

  test("shows a trash icon and count without disk stats", () => {
    render(<WindowFinderData files={1} variant="trash" />);
    expect(screen.getByText("1 item")).toBeInTheDocument();
    expect(screen.queryByText(/in disk/)).not.toBeInTheDocument();
    expect(document.querySelector("svg")).toBeInTheDocument();
  });
});
