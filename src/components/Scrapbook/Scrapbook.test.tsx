import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { Scrapbook } from "./Scrapbook";

describe("Scrapbook", () => {
  beforeEach(() => {
    useScrapbook.setState({ clips: [], index: 0 });
  });

  it("renders empty message when no clips exist", () => {
    render(<Scrapbook />);
    expect(screen.getByText("The Scrapbook is empty.")).toBeInTheDocument();
    expect(screen.getByText("0 / 0")).toBeInTheDocument();
    expect(screen.getByText("PICT")).toBeInTheDocument();
  });

  it("renders current clip and allows navigation", async () => {
    const user = userEvent.setup();

    useScrapbook.setState({
      clips: [
        {
          id: "clip-1",
          name: "first.png",
          dataUrl: "data:image/png;base64,clip1",
          createdAt: 1000,
        },
        {
          id: "clip-2",
          name: "second.png",
          dataUrl: "data:image/png;base64,clip2",
          createdAt: 2000,
        },
      ],
      index: 0,
    });

    render(<Scrapbook />);

    expect(screen.getByRole("img", { name: "first.png" })).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText("PICT")).toBeInTheDocument();

    const nextBtn = screen.getByRole("button", { name: ">" });
    await user.click(nextBtn);

    expect(screen.getByRole("img", { name: "second.png" })).toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    const prevBtn = screen.getByRole("button", { name: "<" });
    await user.click(prevBtn);

    expect(screen.getByRole("img", { name: "first.png" })).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });
});
