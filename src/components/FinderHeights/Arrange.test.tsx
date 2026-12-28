import { useLayoutEffect } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { downloadPictures } from "../../features/scrapbook/disk";
import { saveTray, STORAGE } from "../../features/scrapbook/selection";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import FinderHeights from "./FinderHeights";
import type { WorldProps } from "./WorldCanvas";
import { shopWindows } from "./shopWindows";

let finish: () => void;
let view: WorldProps;
vi.mock("./WorldCanvas", () => ({
  default: function WorldCanvas(props: WorldProps) {
    view = props;
    const { pictures, onPrints, onReady } = props;
    useLayoutEffect(() => onReady(true), [onReady]);
    useLayoutEffect(() => {
      finish = () => {
        if (pictures) onPrints?.(pictures, pictures.filter((item) => item.dataUrl !== "broken"));
      };
    }, [pictures, onPrints]);
    return null;
  },
}));
vi.mock("../../features/scrapbook/disk", async (original) => ({
  ...await original<typeof import("../../features/scrapbook/disk")>(),
  downloadPictures: vi.fn(),
}));

const original = useScrapbook.getState().clips;
const clips = ["One", "Two"].map((name) => ({ id: name, name, createdAt: 0, dataUrl: name }));
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const key = (key: string) => fireEvent.keyDown(document.body, { key });
const panel = () => screen.getByRole("group", { name: "Arrange prints" });

function mount() {
  history.replaceState(null, "", "/finder-heights?ride=Walk");
  render(<FinderHeights windowId="city" active onOpen={vi.fn()} onClose={vi.fn()} onRouteChange={vi.fn()} />);
  act(finish);
  if (!usePictureDisk.getState().exhibition) click("Prints (2)");
  click("Arrange");
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  usePictureDisk.getState().eject();
  useScrapbook.setState({ clips: original });
  saveTray(null);
  history.replaceState(null, "", "/");
});

test("swapping on disk keeps the camera slot and the original disk, including during upload", () => {
  const disk = usePictureDisk.getState();
  disk.insert(clips);
  disk.exhibit();
  mount();
  expect(within(panel()).getAllByRole("button", { name: /^(Current print|Swap with print)/ })).toHaveLength(2);
  expect(screen.queryByText("Apply to Light Table")).toBeNull();
  click("Swap with print 2, Two");
  expect(view.print).toBe(0);
  expect(view.pictures?.map(({ name }) => name)).toEqual(["Two", "One"]);
  expect(button("Swap with print 2, One")).toBeDisabled();
  expect(button("Save a copy")).toBeDisabled();
  key("ArrowRight");
  expect(view.print).toBe(0);
  act(finish);
  click("Save a copy");
  expect(downloadPictures).toHaveBeenCalledWith(view.pictures, "Finder Heights.macdisk");
  expect(usePictureDisk.getState().pictures.map(({ name }) => name)).toEqual(["One", "Two"]);
  expect(usePictureDisk.getState().exhibition?.map(({ name }) => name)).toEqual(["One", "Two"]);
  key("ArrowRight");
  expect(view.print).toBe(1);
  click("Make first");
  expect(view.print).toBe(0);
  expect(view.stop).toBe(shopWindows[0][0]);
  act(finish);
  expect(button("Current print 1, One")).toBeDisabled();
  expect(button("Reset")).toBeDisabled();
});

test("the open print picker owns the arrow keys and Escape before Arrange", () => {
  useScrapbook.setState({ clips });
  mount();
  const picker = screen.getByRole("combobox", { name: "Choose a print" });
  const option = within(picker).getAllByRole("option")[0];
  expect(fireEvent.keyDown(option, { key: "ArrowRight" })).toBe(true);
  expect(view.print).toBe(0);
  expect(fireEvent.keyDown(option, { key: "Escape" })).toBe(true);
  expect(panel()).toBeInTheDocument();
  fireEvent.keyDown(picker, { key: "Escape" });
  expect(screen.queryByRole("group", { name: "Arrange prints" })).toBeNull();
  expect(view.print).toBe(0);
});

test("Escape keeps the draft for later visits, Reset clears it, a new disk with reused ids starts fresh", () => {
  const disk = usePictureDisk.getState();
  disk.insert(clips);
  disk.exhibit();
  mount();
  click("Swap with print 2, Two");
  act(finish);
  key("Escape");
  expect(screen.queryByRole("group", { name: "Arrange prints" })).toBeNull();
  expect(view.print).toBe(0);
  key("Escape");
  expect(view.print).toBeUndefined();
  click("Prints (2)");
  click("Arrange");
  expect(button("Current print 1, Two")).toBeDisabled();
  click("Reset");
  act(finish);
  expect(button("Current print 1, One")).toBeDisabled();
  click("Swap with print 2, Two");
  act(finish);
  act(() => {
    disk.insert([{ ...clips[0], name: "New" }, clips[1]]);
    disk.exhibit();
  });
  act(finish);
  expect(view.pictures?.[0].name).toBe("New");
  expect(button("Arrange")).toHaveAttribute("aria-pressed", "false");
  click("Eject disk");
  expect(view.print).toBeUndefined();
  expect(view.pictures).not.toContainEqual(expect.objectContaining({ id: "disk-0" }));
});

test.each([true, false])("only Apply changes the Light Table, persistent storage available = %s", (persistent) => {
  useScrapbook.setState({ clips });
  mount();
  click("Swap with print 2, Two");
  act(finish);
  expect(localStorage.getItem(STORAGE)).toBeNull();
  if (!persistent) {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Quota exceeded"); });
  }
  const uploaded = view.pictures;
  click("Apply to Light Table");
  expect(view.pictures).toBe(uploaded);
  expect(view.print).toBe(0);
  expect(button("Current print 1, Two")).toBeDisabled();
  expect(button("Reset")).toBeDisabled();
  expect(within(panel()).getByRole("status")).toHaveTextContent(persistent ? /applied/ : /until you reload/);
  expect(localStorage.getItem(STORAGE)).toBe(persistent ? '["Two","One"]' : null);
  expect(useScrapbook.getState().clips.map(({ id }) => id)).toEqual(["One", "Two"]);
});

test("adding a postcard to Scrapbook keeps the uncommitted order of pinned prints", () => {
  const storageKey = "portfolio-2025-scrapbook";
  const { index } = useScrapbook.getState();
  localStorage.setItem(storageKey, JSON.stringify({ version: 2, data: clips }));
  try {
    useScrapbook.setState({ clips });
    saveTray(clips.map(({ id }) => id));
    mount();
    click("Swap with print 2, Two");
    act(finish);
    const uploaded = view.pictures;
    act(() => {
      useScrapbook.getState().addClip({ name: "Postcard", dataUrl: "Postcard" }, { requireSave: true });
    });
    expect(view.pictures).toBe(uploaded);
    expect(button("Current print 1, Two")).toBeDisabled();
    expect(button("Apply to Light Table")).toBeEnabled();
    const updated = { ...clips[0], dataUrl: "updated picture" };
    act(() => useScrapbook.setState({ clips: [updated, clips[1]] }));
    expect(view.pictures?.[0]).toBe(updated);
  } finally {
    localStorage.removeItem(storageKey);
    act(() => useScrapbook.setState({ index }));
  }
});

test("a missing print keeps the city browsable but refuses to edit or export the partial catalog", () => {
  useScrapbook.setState({ clips: [...clips, { ...clips[0], id: "missing", dataUrl: "broken" }] });
  mount();
  expect(within(panel()).getByRole("status")).toHaveTextContent(/could not load/);
  expect(button("Swap with print 2, Two")).toBeDisabled();
  expect(button("Save a copy")).toBeDisabled();
  expect(button("Apply to Light Table")).toBeDisabled();
  key("ArrowRight");
  expect(view.print).toBe(1);
  expect(button("Make first")).toBeDisabled();
});

test("the keyboard reaches the reel, and switching to Filmstrip or night keeps the order", async () => {
  const user = userEvent.setup();
  useScrapbook.setState({ clips });
  mount();
  expect(panel()).toHaveFocus();
  await user.tab();
  expect(button("Swap with print 2, Two")).toHaveFocus();
  await user.keyboard("{Enter}");
  act(finish);
  expect(button("Current print 1, Two")).toBeDisabled();
  expect(panel()).toHaveFocus();
  click("Filmstrip");
  expect(button("Arrange")).toHaveAttribute("aria-pressed", "false");
  click("Arrange");
  expect(button("Filmstrip")).toHaveAttribute("aria-pressed", "false");
  await user.keyboard("n");
  expect(view.night).toBe(true);
  expect(button("Save a copy")).toBeDisabled();
  await user.keyboard("n");
  expect(view.night).toBe(false);
  expect(button("Save a copy")).toBeDisabled();
  act(finish);
  expect(button("Save a copy")).toBeEnabled();
  expect(button("Current print 1, Two")).toBeDisabled();
  await user.keyboard("{Escape}{Escape}");
  expect(view.print).toBeUndefined();
  expect(view.mode).toBe("Walk");
});
