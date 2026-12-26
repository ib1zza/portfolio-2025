import { fireEvent, render, screen, act } from "@testing-library/react";
import { expect, test, describe, vi, beforeEach } from "vitest";

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockReturnValue({ matches: false }),
});

// Mock ResizeObserver
class ResizeObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
vi.stubGlobal("ResizeObserver", ResizeObserverMock);

// Mock useThreeDither hook
vi.mock("../../hooks/useThreeDither", () => ({
  useThreeDither: vi.fn(),
}));

// Mock video element prototype
Object.defineProperty(HTMLMediaElement.prototype, "load", {
  value: vi.fn(),
  writable: true,
});
Object.defineProperty(HTMLMediaElement.prototype, "play", {
  value: vi.fn(() => Promise.resolve()),
  writable: true,
});
Object.defineProperty(HTMLMediaElement.prototype, "pause", {
  value: vi.fn(),
  writable: true,
});

// Mock mediaDevices API
const stopTrack = vi.fn();
const mockStream = {
  getTracks: () => [{ stop: stopTrack }],
  getVideoTracks: () => [{
    stop: vi.fn(),
    getSettings: () => ({ deviceId: "device-1" }),
  }],
};
const mockDevices = [
  { deviceId: "device-1", kind: "videoinput", label: "FaceTime HD Camera" },
  { deviceId: "device-2", kind: "videoinput", label: "Back Camera" },
];

Object.defineProperty(navigator, "mediaDevices", {
  value: {
    getUserMedia: vi.fn(() => Promise.resolve(mockStream)),
    enumerateDevices: vi.fn(() => Promise.resolve(mockDevices)),
  },
  writable: true,
  configurable: true,
});

import { DitherCamera } from "./DitherCamera";

describe("DitherCamera", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("stops a late stream after closing before permission resolves", async () => {
    let finish!: (stream: MediaStream) => void;
    vi.mocked(navigator.mediaDevices.getUserMedia).mockImplementationOnce(
      () => new Promise<MediaStream>((resolve) => { finish = resolve; }),
    );
    const { unmount } = render(<DitherCamera />);
    await act(async () => { await Promise.resolve(); });
    unmount();
    await act(async () => finish(mockStream as unknown as MediaStream));
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  test("releases the camera in the background without taking a snapshot on reactivation", async () => {
    const camera = (active: boolean) => <DitherCamera windowId="test-win" isActive={active} />;
    const { rerender, unmount } = render(camera(false));
    const volume = { key: "AudioVolumeUp", cancelable: true };
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(window, volume)).toBe(true);
    const shutter = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,123");
    const save = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const button = screen.getAllByText("Take Photo")[0].closest("button")!;
    fireEvent.pointerDown(button);
    await act(async () => rerender(camera(true)));
    fireEvent.click(button, { detail: 1 });
    expect(shutter).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(window, { ...volume, repeat: true })).toBe(true);
    const modal = document.createElement("dialog");
    modal.setAttribute("open", "");
    document.body.append(modal);
    expect(fireEvent.keyDown(window, volume)).toBe(true);
    modal.remove();
    expect(fireEvent.keyDown(window, volume)).toBe(false);
    expect(save).toHaveBeenCalledOnce();
    rerender(camera(false));
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(fireEvent.keyDown(window, volume)).toBe(true);
    await act(async () => rerender(camera(true)));
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(2);
    unmount();
    expect(stopTrack).toHaveBeenCalledTimes(2);
    expect(shutter).toHaveBeenCalledOnce();
    save.mockRestore();
    shutter.mockRestore();
  });

  test("renders placeholder requesting camera on initial mount", async () => {
    render(<DitherCamera windowId="test-win" />);
    expect(screen.getByText("Requesting Camera Stream...")).toBeInTheDocument();
  });

  test("shows canvas once camera access is granted", async () => {
    await act(async () => {
      render(<DitherCamera windowId="test-win" />);
    });
    
    // Wait for promises in useEffect
    await act(async () => {
      await Promise.resolve();
    });

    const canvas = document.querySelector("canvas");
    expect(canvas).toBeInTheDocument();
  });

  test("renders settings controls", async () => {
    await act(async () => {
      render(<DitherCamera windowId="test-win" />);
    });
    
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("Mode:")).toBeInTheDocument();
    expect(screen.getAllByText("Take Photo")[0]).toBeInTheDocument();
    expect(screen.getByText("Invert Colors")).toBeInTheDocument();
  });

  test("toggles invert state when button is clicked", async () => {
    await act(async () => {
      render(<DitherCamera windowId="test-win" />);
    });

    await act(async () => {
      await Promise.resolve();
    });

    const invertBtn = screen.getByText("Invert Colors");
    fireEvent.click(invertBtn);

    // No errors thrown
    expect(invertBtn).toBeInTheDocument();
  });

  test("triggers snapshot download on click", async () => {
    await act(async () => {
      render(<DitherCamera windowId="test-win" />);
    });

    await act(async () => {
      await Promise.resolve();
    });

    // Mock HTMLCanvasElement.prototype.toDataURL
    const toDataURLMock = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,123");
    
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const photoBtn = screen.getAllByText("Take Photo")[0];
    fireEvent.click(photoBtn);

    expect(toDataURLMock).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();

    toDataURLMock.mockRestore();
    clickSpy.mockRestore();
  });

  test("cancels a strip when the tab is hidden even if the camera reopens", async () => {
    vi.useFakeTimers();
    const save = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const changeVisibility = (value: boolean) => {
      hidden.mockReturnValue(value);
      return act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    };
    try {
      await act(async () => { render(<DitherCamera />); });
      fireEvent.click(screen.getAllByText("Take Strip")[0]);
      expect(screen.getByText("Shot 1 of 4")).toBeInTheDocument();
      expect(fireEvent.keyDown(window, { key: "AudioVolumeUp", cancelable: true })).toBe(true);
      await changeVisibility(true);
      expect(stopTrack).toHaveBeenCalledOnce();
      expect(screen.getByText("Camera paused")).toBeInTheDocument();
      await changeVisibility(false);
      await act(async () => { await vi.advanceTimersByTimeAsync(15000); });
      expect(save).not.toHaveBeenCalled();
      expect(screen.queryByText(/Shot 1 of/)).not.toBeInTheDocument();
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(2);
    } finally {
      hidden.mockRestore();
      save.mockRestore();
      vi.useRealTimers();
    }
  });

  test("triggers strip download after countdown sequence", async () => {
    vi.useFakeTimers();

    // Mock Image for stitchStrip
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _src = "";
      naturalWidth = 320;
      naturalHeight = 240;
      width = 320;
      height = 240;
      get src() {
        return this._src;
      }
      set src(val: string) {
        this._src = val;
        setTimeout(() => this.onload?.(), 0);
      }
    }
    vi.stubGlobal("Image", MockImage);

    await act(async () => {
      render(<DitherCamera windowId="test-win" />);
    });

    await act(async () => {
      await Promise.resolve();
    });

    const getContextMock = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
      imageSmoothingEnabled: false,
    } as unknown as CanvasRenderingContext2D);

    const toDataURLMock = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,123");
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const stripBtn = screen.getAllByText("Take Strip")[0];
    await act(async () => {
      fireEvent.click(stripBtn);
    });

    // Advance through the strip frames and countdowns (4 frames * ~3250ms)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000);
    });

    expect(clickSpy).toHaveBeenCalled();

    // Verify stitch preserves natural resolution (width 320 from mock image, not downscaled to 240)
    const mockCtx = getContextMock.mock.results[0]?.value as { drawImage: ReturnType<typeof vi.fn> };
    expect(mockCtx.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 320, 240);

    toDataURLMock.mockRestore();
    getContextMock.mockRestore();
    clickSpy.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});

