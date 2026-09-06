import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOnboarding } from "../../features/onboarding/useOnboarding";
import { useSystemDialogs } from "../../store/useSystemDialogs";
import { SystemDialogHost } from "./SystemDialogHost";

const openWindow = vi.fn();

vi.mock("../../store/useWindowManager", () => ({
  useWindowManager: (
    selector: (state: { openWindow: typeof openWindow }) => unknown,
  ) => selector({ openWindow }),
}));

describe("SystemDialogHost", () => {
  beforeEach(() => {
    openWindow.mockClear();
    useOnboarding.setState({ seen: false });
    useSystemDialogs.setState({ dialog: "welcome", isShutDown: false });
  });

  it("opens Mikhail.cv from the welcome dialog", async () => {
    render(<SystemDialogHost />);

    await userEvent.click(screen.getByRole("button", { name: "Open Mikhail.cv" }));

    expect(useSystemDialogs.getState().dialog).toBeNull();
    expect(openWindow).toHaveBeenCalledWith(
      "mikhailCv",
      "Mikhail.cv",
      "mikhailCv",
    );
    expect(useOnboarding.getState().seen).toBe(true);
  });
});
