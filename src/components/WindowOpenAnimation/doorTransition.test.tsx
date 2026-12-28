import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useWindowManager } from "../../store/useWindowManager";
import { useWindowOpenAnimation, WindowOpenAnimationProvider } from "./index";

vi.mock("../../contexts/cursor", () => ({
  useCursor: () => ({ startCursorOverride: () => () => {} }),
}));
vi.mock("../../utils/soundManager", () => ({
  soundManager: { playOpenSound: vi.fn(), playCloseSound: vi.fn() },
}));

function Street() {
  const { openWindowAnimated, closeWindowAnimated } = useWindowOpenAnimation();
  const focused = useWindowManager((state) => state.focusedWindowId);
  return focused === "about" ? (
    <button onClick={() => closeWindowAnimated("about")}>Close</button>
  ) : (
    <button onClick={() => openWindowAnimated({
      id: "about", title: "About Me", openerWindowId: "finderHeights",
      sourceRect: () => new DOMRect(345, 251, 35, 75),
    })}>Enter</button>
  );
}

it("completes both Motion animations and hands focus back to Finder Heights", async () => {
  useWindowManager.getState().openWindow("finderHeights", "Finder Heights");
  const { container } = render(
    <StrictMode><WindowOpenAnimationProvider><Street /></WindowOpenAnimationProvider></StrictMode>,
  );
  fireEvent.click(screen.getByText("Enter"));
  expect(container.querySelector("div")).toBeInTheDocument();
  const close = await screen.findByText("Close", {}, { timeout: 3000 });
  expect(container.querySelector("div")).toBeNull();
  fireEvent.click(close);
  expect(useWindowManager.getState().focusedWindowId).toBe("finderHeights");
  expect(container.querySelector("div")).toBeInTheDocument();
  await waitFor(() => expect(container.querySelector("div")).toBeNull(), { timeout: 3000 });
});
