import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as diskFiles from "../../features/scrapbook/disk";
import { STORAGE } from "../../features/scrapbook/selection";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { useWindowManager } from "../../store/useWindowManager";
import { useCitySelection } from "../FinderHeights/CitySelection";
import FinderHeights from "../FinderHeights/FinderHeights";
import { Scrapbook } from "./Scrapbook";

const openWindowAnimated = vi.hoisted(() => vi.fn());
vi.mock("../WindowOpenAnimation", () => ({
  useWindowOpenAnimation: () => ({ openWindowAnimated }),
}));
vi.mock("../FinderHeights/WorldCanvas", () => ({ default: () => null }));

const dataUrl =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4//8/AAX+Av5Y8msOAAAAAElFTkSuQmCC";
const clips = ["fern", "sky"].map((id) => ({
  id,
  name: id + ".png",
  dataUrl,
  createdAt: 123,
}));
const file = new File([diskFiles.createDisk(clips)], "album.macdisk");
const button = (name: string) => screen.getByRole("button", { name });

async function openDrive() {
  const user = userEvent.setup();
  render(<Scrapbook />);
  await user.click(button("Light Table…"));
  await user.click(button("Disk…"));
  expect(button("Open Disk…")).toHaveFocus();
  return user;
}

function insert(disk: File) {
  fireEvent.change(screen.getByLabelText("Choose a picture disk"), {
    target: { files: [disk] },
  });
}

describe("Picture Disk in Light Table", () => {
  beforeEach(() => {
    openWindowAnimated.mockClear();
    usePictureDisk.getState().eject();
    vi.stubGlobal(
      "Image",
      class {
        naturalWidth = 1;
        naturalHeight = 1;
        decode = async () => {};
      },
    );
    useScrapbook.setState({ clips: [], index: 0 });
  });

  it("exhibits the entire disk at Print Lab and ejects it from either window", async () => {
    const own = useScrapbook.getState().addClip({ name: "own.png", dataUrl });
    const stored = localStorage.getItem("portfolio-2025-scrapbook");
    localStorage.setItem(STORAGE, JSON.stringify([own.id]));
    const city = renderHook(() => useCitySelection());
    const user = await openDrive();
    insert(file);
    await screen.findByText("fern.png");
    await user.click(button("Next picture"));
    expect(city.result.current).toEqual([own]);
    await user.click(button("Show in City"));
    expect(openWindowAnimated).toHaveBeenCalledWith(
      expect.objectContaining({ id: "finderHeights", openerWindowId: "scrapbook" }),
    );
    expect(city.result.current.map(({ name }) => name)).toEqual(["fern.png", "sky.png"]);
    await user.click(button("Eject"));
    expect(city.result.current).toEqual([own]);
    const onRouteChange = vi.fn();
    render(
      <FinderHeights
        active
        windowId="finderHeights"
        onOpen={vi.fn()}
        onClose={vi.fn()}
        onRouteChange={onRouteChange}
      />,
    );
    expect(screen.queryByRole("button", { name: "Eject disk" })).toBeNull();
    insert(file);
    await screen.findByText("fern.png");
    await user.click(button("Show in City"));
    expect(onRouteChange).toHaveBeenLastCalledWith("?ride=Walk&stop=print-lab");
    await user.click(button("Eject disk"));
    expect(city.result.current).toEqual([own]);
    expect(button("Open Disk…")).toBeEnabled();
    expect(localStorage.getItem(STORAGE)).toBe(JSON.stringify([own.id]));
    expect(localStorage.getItem("portfolio-2025-scrapbook")).toBe(stored);
  });

  it("clears the previous exhibition as soon as a replacement disk is inserted", () => {
    const { insert, exhibit } = usePictureDisk.getState();
    const city = renderHook(() => useCitySelection());
    act(() => {
      insert(clips);
      exhibit();
    });
    expect(city.result.current).toHaveLength(2);
    act(() => insert([clips[1]]));
    expect(city.result.current).toEqual([]);
    act(() => exhibit());
    expect(city.result.current.map(({ name }) => name)).toEqual(["sky.png"]);
  });

  it("opens a desktop insertion on the first picture and resets a previous preview only once", async () => {
    const user = userEvent.setup();
    render(<Scrapbook />);
    act(() => usePictureDisk.getState().insert(clips, true));
    expect(button("Show in City")).toHaveFocus();
    await user.click(button("Next picture"));
    expect(screen.getByRole("img", { name: "sky.png" })).toBeVisible();
    act(() => usePictureDisk.getState().insert(clips.slice(0, 1), true));
    expect(screen.getByRole("img", { name: "fern.png" })).toBeVisible();
    expect(screen.getByText("1 / 1")).toBeVisible();
    expect(useScrapbook.getState().clips).toEqual([]);
    expect(usePictureDisk.getState().exhibition).toBeNull();
    await user.keyboard("{Escape}{Escape}");
    expect(button("Light Table…")).toHaveFocus();
  });

  it("shows each incoming picture and returns to the same disk page without ejecting", async () => {
    const user = userEvent.setup();
    const focus = (id: string) =>
      act(() => useWindowManager.setState({ focusedWindowId: id }));
    focus("scrapbook");
    render(<Scrapbook windowId="scrapbook" />);
    await user.click(button("Light Table…"));
    await user.click(button("Disk…"));
    insert(file);
    await screen.findByText("fern.png");
    await user.click(button("Next picture"));
    await user.click(button("Show in City"));
    for (const name of ["Filmstrip.png", "Postcard.png"]) {
      focus("finderHeights");
      act(() => {
        useScrapbook.getState().addClip({ name, dataUrl }, { requireSave: true });
      });
      focus("scrapbook");
      expect(screen.getByRole("status")).toHaveTextContent("Added to Scrapbook");
      expect(screen.getByRole("img", { name })).toBeVisible();
      expect(screen.queryByRole("button", { name: "Copy to Scrapbook" })).toBeNull();
      await user.click(button("Back to Disk"));
      expect(screen.getByRole("img", { name: "sky.png" })).toBeVisible();
      expect(usePictureDisk.getState().exhibition).toHaveLength(2);
    }
    expect(useScrapbook.getState().clips.map(({ name }) => name)).toEqual([
      "Filmstrip.png",
      "Postcard.png",
    ]);
  });

  it("consumes Show in City once, restores Ferry on remount and accepts another visit", async () => {
    const user = userEvent.setup();
    const { insert, exhibit } = usePictureDisk.getState();
    insert(clips);
    exhibit();
    const show = () =>
      render(
        <FinderHeights
          active
          windowId="finderHeights"
          onOpen={vi.fn()}
          onClose={vi.fn()}
          onRouteChange={vi.fn()}
        />,
      );
    const city = show();
    expect(button("Walk")).toHaveAttribute("aria-pressed", "true");
    await user.click(button("Ferry"));
    city.unmount();
    history.replaceState(null, "", "/finder-heights?ride=Ferry");
    show();
    expect(button("Ferry")).toHaveAttribute("aria-pressed", "true");
    expect(button("Eject disk")).toBeVisible();
    act(() => exhibit());
    expect(button("Walk")).toHaveAttribute("aria-pressed", "true");
  });

  afterEach(() => {
    history.replaceState(null, "", "/");
    useWindowManager.setState(useWindowManager.getInitialState(), true);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.removeItem("portfolio-2025-scrapbook");
    localStorage.removeItem(STORAGE);
  });

  it("downloads a portable copy of the exact tray without changing the album", async () => {
    const createObjectURL = vi.fn<(blob: Blob | MediaSource) => string>(() => "blob:disk");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
      "URL",
      class extends URL {
        static createObjectURL = createObjectURL;
        static revokeObjectURL = revokeObjectURL;
      },
    );
    const download = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("Light Table.macdisk");
        expect(this.href).toBe("blob:disk");
        expect(this).toBeInTheDocument();
      });
    useScrapbook.setState({ clips, index: 0 });
    localStorage.setItem(STORAGE, '["sky", "fern"]');
    await openDrive();
    const strip = screen.getByRole("list", { name: "Pictures in disk order" });
    expect(
      within(strip)
        .getAllByRole("img")
        .map((image) => image.getAttribute("alt")),
    ).toEqual(["sky.png", "fern.png"]);
    vi.useFakeTimers();
    fireEvent.click(button("Save Disk"));
    expect(download).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:disk");
    vi.useRealTimers();
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(JSON.parse(await blob.text()).pictures).toEqual([
      { name: "sky.png", dataUrl },
      { name: "fern.png", dataUrl },
    ]);
    expect(document.querySelector("a[download]")).toBeNull();
    expect(useScrapbook.getState().clips).toEqual(clips);
  });

  it("saves all pictures on a guest disk while keeping the personal tray private", async () => {
    const save = vi.spyOn(diskFiles, "downloadPictures").mockImplementation(() => {});
    const own = useScrapbook.getState().addClip({ name: "own.png", dataUrl });
    const user = await openDrive();
    insert(file);
    await screen.findByText("fern.png");
    await user.click(button("Next picture"));
    expect(save).not.toHaveBeenCalled();
    await user.click(button("Save Disk"));
    expect(save).toHaveBeenCalledWith([
      { name: "fern.png", dataUrl },
      { name: "sky.png", dataUrl },
    ]);
    expect(useScrapbook.getState().clips).toEqual([own]);
  });

  it("opens a disk with an empty tray and copies only the chosen picture", async () => {
    localStorage.setItem(STORAGE, "[]");
    const original = useScrapbook.getState().addClip({ name: "own.png", dataUrl });
    const user = await openDrive();
    expect(button("Save Disk")).toBeDisabled();
    insert(file);
    await screen.findByText("fern.png");
    await user.click(button("Next picture"));
    expect(screen.getByText("sky.png")).toBeVisible();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("fern.png")).toBeVisible();
    expect(useScrapbook.getState().clips).toEqual([original]);
    await user.click(button("Copy to Scrapbook"));
    expect(button("In Scrapbook")).toHaveAttribute("aria-disabled", "true");
    expect(useScrapbook.getState().clips).toEqual([
      original,
      expect.objectContaining({ name: "fern.png" }),
    ]);
    expect(localStorage.getItem(STORAGE)).toBe("[]");
    await user.click(button("Eject"));
    expect(button("Open Disk…")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(button("Disk…")).toHaveFocus();
  });

  it("can retry a bad disk and view pictures with a full album without replacing any clip", async () => {
    const full = Array.from({ length: 12 }, (_, i) => ({
      ...clips[0],
      id: String(i),
      name: i + ".png",
    }));
    useScrapbook.setState({ clips: full, index: 4 });
    const user = await openDrive();
    insert(new File(["broken"], "bad.macdisk"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot read");
    insert(file);
    await screen.findByText("fern.png");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(button("Copy to Scrapbook")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Copy to Scrapbook"));
    await user.click(button("Previous picture"));
    expect(screen.getByText("sky.png")).toBeVisible();
    expect(useScrapbook.getState()).toMatchObject({ clips: full, index: 4 });
  });

  it("leaves the album intact if storage rejects the copy", async () => {
    const user = await openDrive();
    insert(file);
    await screen.findByText("fern.png");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Quota exceeded");
    });
    await user.click(button("Copy to Scrapbook"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot copy");
    expect(useScrapbook.getState().clips).toEqual([]);
    expect(screen.getByText("fern.png")).toBeVisible();
  });
});
