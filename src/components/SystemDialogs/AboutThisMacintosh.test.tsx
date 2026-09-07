import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../store/useWindowManager", () => ({
  useWindowManager: (selector: (state: { windowIds: string[]; windows: Record<string, { title: string }> }) => unknown) =>
    selector({
      windowIds: ["projects"],
      windows: { projects: { title: "Projects" } },
    }),
}));

vi.mock("../../features/disk-copy/diskCopy", () => ({
  downloadMikhailDisk: vi.fn(),
}));

vi.mock("../../features/easter-eggs/EasterEggContext", () => ({
  useEasterEggs: () => ({
    isPirateMacRevealed: false,
    recordAboutHappyMacClick: mocks.recordAboutHappyMacClick,
  }),
}));

const mocks = vi.hoisted(() => ({
  recordAboutHappyMacClick: vi.fn(),
}));

import { AboutThisMacintosh } from "./AboutThisMacintosh";

describe("AboutThisMacintosh", () => {
  it("lists open windows and hires through Contact", async () => {
    const onClose = vi.fn();
    const onHire = vi.fn();
    render(<AboutThisMacintosh onClose={onClose} onHire={onHire} />);

    expect(screen.getByText("System Software 7.5.3")).toBeInTheDocument();
    expect(screen.getByText("Projects")).toBeInTheDocument();
    expect(screen.getByText("Download Disk")).toBeInTheDocument();

    await userEvent.click(
      screen.getByText("This Macintosh is available for hire"),
    );
    expect(onHire).toHaveBeenCalled();
  });

  it("calls recordAboutHappyMacClick when clicking the Happy Mac icon", async () => {
    const onClose = vi.fn();
    const onHire = vi.fn();
    render(<AboutThisMacintosh onClose={onClose} onHire={onHire} />);

    const icon = screen.getByAltText("Macintosh Icon");
    await userEvent.click(icon);

    expect(mocks.recordAboutHappyMacClick).toHaveBeenCalled();
  });
});
