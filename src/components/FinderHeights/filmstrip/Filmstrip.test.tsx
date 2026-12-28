import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { copyToScrapbook } from "../../../features/scrapbook/useScrapbook";
import { usePictureDisk } from "../../../features/scrapbook/usePictureDisk";
import { useSystemDialogs } from "../../../store/useSystemDialogs";
import FinderHeights from "../FinderHeights";

vi.mock("../CitySelection", () => ({ useCitySelection: () => [] }));
vi.mock("../../../features/scrapbook/useScrapbook", () => ({ copyToScrapbook: vi.fn() }));
vi.mock("../../../hooks/useFocusedAppMenu", () => ({ useFocusedAppMenu: vi.fn() }));
vi.mock("../../../store/useWindowManager", () => ({
  useWindowManager: { getState: () => ({ focusedWindowId: "city" }) },
}));
vi.mock("../camera", async (importOriginal) => ({
  ...await importOriginal<typeof import("../camera")>(),
  start: (canvas: HTMLCanvasElement) => ({ postcard: () => canvas, refresh: vi.fn(), dispose: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  useSystemDialogs.getState().confirmShutDown();
  useSystemDialogs.getState().restart();
  usePictureDisk.getState().eject();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function mount() {
  const draws = vi.fn();
  const labels = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement, type) {
    if (type !== "2d") return null;
    return { canvas: this, drawImage: draws, fillText: labels, fillRect: vi.fn(), strokeRect: vi.fn() } as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AA==");
  const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const onOpen = vi.fn();
  function openWindow() {
    const city = render(<FinderHeights active windowId="city" onClose={vi.fn()} onOpen={onOpen} onRouteChange={vi.fn()} />);
    fireEvent.click(button("Filmstrip"));
    return city;
  }
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const city = openWindow();
  const canvas = screen.getByRole("img");
  const snap = () => fireEvent.keyDown(screen.getByRole("img"), { key: "p" });
  const edit = (value: string) => fireEvent.change(screen.getByRole("combobox", { name: "Edit filmstrip" }), { target: { value } });
  return { button, snap, canvas, draws, labels, download, onOpen, edit, openWindow, city };
}

test("the strip keeps three independent city views and replaces just the selected exposure", async () => {
  const { button, snap, canvas, draws, labels, download, onOpen } = mount();
  const save = button("Save strip as PNG");
  expect(save).toBeDisabled();
  snap();
  expect(draws.mock.calls[0][0]).toBe(canvas);
  const firstFrame = draws.mock.calls[1][0];
  expect(firstFrame).not.toBe(canvas);
  fireEvent.keyDown(canvas, { key: "p", repeat: true });
  fireEvent.click(button("Walk"));
  fireEvent.click(button("Snap 2/3"));
  fireEvent.click(button("Ferry"));
  snap();
  expect(save).toBeEnabled();
  snap();
  expect(draws).toHaveBeenCalledTimes(6);
  fireEvent.click(button("Filmstrip"));
  fireEvent.click(button("Night"));
  fireEvent.click(button("Filmstrip"));
  fireEvent.click(button("Tram"));
  fireEvent.click(button(/Retake frame 2/));
  fireEvent.click(button("Retake 2"));
  fireEvent.click(button("Save strip as PNG"));
  expect(download.mock.instances[0]).toHaveProperty("download", "Finder-Heights-Filmstrip.png");
  const printed = draws.mock.calls.slice(-3).map(([image]) => image);
  expect(printed[0]).toBe(firstFrame);
  expect(printed[1]).toBe(draws.mock.calls[7][0]);
  expect(printed[2]).toBe(draws.mock.calls[5][0]);
  expect(new Set(printed).size).toBe(3);
  expect(labels.mock.calls.map(([text]) => text)).toEqual([
    "Finder Heights", "B/W   01-03", "01   MAP", "DAY", "02   TRAM", "NIGHT", "03   FERRY", "DAY",
  ]);
  fireEvent.click(button("Copy strip to Scrapbook"));
  expect(copyToScrapbook).toHaveBeenCalledWith(expect.any(HTMLCanvasElement), "Finder Heights - Filmstrip.png", { requireSave: true });
  await waitFor(() => expect(onOpen).toHaveBeenCalledWith("scrapbook"));
  fireEvent.click(button("Save postcard"));
  expect(download.mock.instances[1]).toHaveProperty("download", "Finder-Heights.png");
});

test("a full Scrapbook leaves the strip available and the city focused after dismissal", async () => {
  vi.mocked(copyToScrapbook).mockRejectedValueOnce(new Error("Scrapbook is full"));
  const { button, snap, canvas, onOpen } = mount();
  snap();
  snap();
  snap();
  fireEvent.click(button("Copy strip to Scrapbook"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Scrapbook is full");
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(button("OK"));
  expect(canvas).toHaveFocus();
  expect(button("Save strip as PNG")).toBeEnabled();
});

test("reopening restores the actual exposures, and PNG and Scrapbook print the rotated order", async () => {
  const { button, snap, draws, labels, edit, city, openWindow, onOpen } = mount();
  snap();
  fireEvent.click(button("Ferry"));
  snap();
  fireEvent.click(button("Tram"));
  snap();
  const originals = [1, 3, 5].map((i) => draws.mock.calls[i][0]);
  city.unmount();
  openWindow();
  edit("rotate");
  expect(button(/Retake frame 1, Ferry/)).toBeVisible();
  expect(button(/Retake frame 3, Map/)).toBeVisible();
  const rotated = [originals[1], originals[2], originals[0]];
  const checkPrint = () => {
    const images = draws.mock.calls.slice(-3).map(([image]) => image);
    images.forEach((image, i) => expect(image).toBe(rotated[i]));
    expect(labels.mock.calls.slice(-6).map(([label]) => label)).toEqual([
      "01   FERRY", "DAY", "02   TRAM", "DAY", "03   MAP", "DAY",
    ]);
  };
  fireEvent.click(button("Save strip as PNG"));
  checkPrint();
  fireEvent.click(button("Copy strip to Scrapbook"));
  await waitFor(() => expect(onOpen).toHaveBeenCalledWith("scrapbook"));
  checkPrint();
});

test("undo restores the exact frame after a retake and the entire strip after clearing", () => {
  const { button, snap, draws, edit, city, openWindow } = mount();
  snap();
  snap();
  snap();
  const original = draws.mock.calls[3][0];
  fireEvent.click(button(/Retake frame 2/));
  fireEvent.click(button("Night"));
  fireEvent.click(button("Retake 2"));
  expect(button(/Retake frame 2, Map at night/)).toBeVisible();
  expect(screen.getByRole("option", { name: "Undo retake" })).toBeEnabled();
  edit("undo");
  fireEvent.click(button("Save strip as PNG"));
  expect(draws.mock.calls.at(-2)?.[0]).toBe(original);
  edit("clear");
  expect(button("Snap 1/3")).toBeEnabled();
  city.unmount();
  openWindow();
  expect(screen.getByRole("option", { name: "Undo clear" })).toBeEnabled();
  edit("undo");
  fireEvent.click(button("Save strip as PNG"));
  expect(draws.mock.calls.at(-2)?.[0]).toBe(original);
  expect(screen.getByRole("option", { name: "Undo" })).toBeDisabled();
});

test("ejecting a guest exhibition from another app drops its frames and undo while preserving the desktop roll", () => {
  const { button, snap, edit, city, openWindow } = mount();
  const disk = usePictureDisk.getState();
  const pictures = [{ name: "Visitor.png", dataUrl: "data:image/png;base64,AA==" }];
  snap();
  act(() => { disk.insert(pictures); disk.exhibit(); });
  expect(button("Snap 1/3")).toBeEnabled();
  snap();
  snap();
  edit("clear");
  city.unmount();
  const reopened = openWindow();
  expect(screen.getByRole("option", { name: "Undo clear" })).toBeEnabled();
  edit("undo");
  expect(button("Snap 3/3")).toBeEnabled();
  reopened.unmount();
  disk.eject();
  openWindow();
  expect(button(/Retake frame 1, Map by day/)).toBeVisible();
  expect(button("Snap 2/3")).toBeEnabled();
  act(() => { disk.insert(pictures); disk.exhibit(); });
  expect(button("Snap 1/3")).toBeEnabled();
  expect(screen.getByRole("combobox", { name: "Edit filmstrip" })).toBeDisabled();
});

test("restarting the Macintosh clears a closed city's roll and undo", () => {
  const { button, snap, city, openWindow } = mount();
  snap();
  city.unmount();
  const system = useSystemDialogs.getState();
  system.confirmShutDown();
  system.restart();
  openWindow();
  expect(button("Snap 1/3")).toBeEnabled();
  expect(screen.getByRole("combobox", { name: "Edit filmstrip" })).toBeDisabled();
});
