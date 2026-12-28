import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import { Scrapbook } from "./Scrapbook";

describe("Scrapbook", () => {
  beforeEach(() => {
    useScrapbook.setState({ clips: [], index: 0 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useWindowManager.setState(useWindowManager.getInitialState(), true);
  });

  it("keeps the original if Cut fails and removes it after a successful retry", async () => {
    userEvent.setup();
    useWindowManager.setState({ focusedWindowId: "scrapbook" });
    const clip = useScrapbook.getState().addClip({
      name: "original.png",
      dataUrl: "data:image/png;base64,abc",
    });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No image clipboard")));
    const write = vi.spyOn(navigator.clipboard, "writeText")
      .mockRejectedValueOnce(new Error("Denied"))
      .mockResolvedValueOnce(undefined);
    render(<Scrapbook windowId="scrapbook" />);
    const cut = useMenuStore.getState().fileMenuOverrides?.find(
      (item) => item?.title === "Cut",
    );
    if (!cut) throw new Error("Missing Cut menu item");
    await act(async () => cut.action());
    expect(screen.getByRole("alert")).toHaveTextContent("Allow clipboard access");
    expect(useScrapbook.getState().clips).toEqual([clip]);
    await act(async () => cut.action());
    expect(write).toHaveBeenCalledWith(clip.dataUrl);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(useScrapbook.getState().clips).toEqual([]);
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

    const nextBtn = screen.getByRole("button", { name: "Next clip" });
    await user.click(nextBtn);

    expect(screen.getByRole("img", { name: "second.png" })).toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    const prevBtn = screen.getByRole("button", { name: "Previous clip" });
    await user.click(prevBtn);

    expect(screen.getByRole("img", { name: "first.png" })).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    const slider = screen.getByRole("slider");
    await user.tab();
    expect(slider).toHaveFocus();
    await user.keyboard("{End}");
    expect(slider).toHaveAttribute("aria-valuenow", "2");
    await user.keyboard("{ArrowLeft}");
    expect(slider).toHaveAttribute("aria-valuenow", "1");
    await user.keyboard("{ArrowRight}{Home}");
    expect(slider).toHaveAttribute("aria-valuenow", "1");
  });
});
