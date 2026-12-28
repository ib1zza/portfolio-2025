import { act, render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { captureDesktopSnapshot } from "./captureDesktopSnapshot";
import { ExitExperienceHost } from "./ExitExperienceHost";

vi.mock("./captureDesktopSnapshot", () => ({ captureDesktopSnapshot: vi.fn() }));
vi.mock("./macintoshModelLoader", () => ({ preloadMacintoshModel: vi.fn() }));
vi.mock("./ExitSceneOverlay", () => ({ ExitSceneOverlay: () => null }));

it("ignores a failed snapshot after a new projector has taken over the desktop", async () => {
  const desktop = document.createElement("main");
  desktop.setAttribute("data-desktop", "");
  document.body.appendChild(desktop);
  let rejectOld!: (reason: Error) => void;
  vi.mocked(captureDesktopSnapshot)
    .mockReturnValueOnce(new Promise((_, reject) => { rejectOld = reject; }))
    .mockResolvedValueOnce(document.createElement("canvas"));
  const props = { onFailure: vi.fn(), onComplete: vi.fn(), onReady: vi.fn() };
  const host = render(<ExitExperienceHost key="first" {...props} />);

  try {
    await waitFor(() => expect(captureDesktopSnapshot).toHaveBeenCalledTimes(1));
    host.rerender(<ExitExperienceHost key="second" {...props} />);
    await waitFor(() => expect(captureDesktopSnapshot).toHaveBeenCalledTimes(2));
    await act(async () => rejectOld(new Error("Cancelled capture")));

    expect(props.onFailure).not.toHaveBeenCalled();
    expect(desktop.inert).toBe(true);
    expect(document.body).toHaveClass("exit-scene-active");
  } finally {
    host.unmount();
    desktop.remove();
  }
  expect(document.body).not.toHaveClass("exit-scene-active");
});
