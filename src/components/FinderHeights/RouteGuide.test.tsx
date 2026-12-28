import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import FinderHeights from "./FinderHeights";

vi.mock("./CitySelection", () => ({ useCitySelection: () => [] }));
vi.mock("./camera", async (original) => ({
  ...await original<typeof import("./camera")>(),
  start: () => ({ refresh: vi.fn(), dispose: vi.fn() }),
}));

afterEach(() => {
  history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function mount(search = "") {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  history.replaceState(null, "", "/finder-heights" + search);
  useWindowManager.setState({ focusedWindowId: "city" });
  const onOpen = vi.fn(), onClose = vi.fn(), onRouteChange = vi.fn();
  const city = (active: boolean) => <FinderHeights windowId="city" active={active} onOpen={onOpen}
    onClose={onClose} onRouteChange={onRouteChange} />;
  const { rerender } = render(city(true));
  function focus(id: string) {
    act(() => useWindowManager.setState({ focusedWindowId: id }));
    rerender(city(id === "city"));
  }
  function menu() {
    const item = useMenuStore.getState().fileMenuOverrides?.find((item) => item?.title === "Route Guide…");
    act(() => item!.action());
  }
  return { focus, menu, onOpen, onClose, onRouteChange };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const key = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

test("the guide owns the arrow keys and Escape, then restores focus, pause and the original view", () => {
  const { onClose, onRouteChange } = mount();
  fireEvent.click(button("Pause"));
  const trigger = button("Route Guide");
  trigger.focus();
  fireEvent.click(trigger);
  const stops = screen.getByRole("group", { name: "Stops on line 9" });
  expect(within(stops).getAllByRole("button")).toHaveLength(9);
  expect(button(/About Me Macintosh Portfolio/)).toHaveFocus();
  key("ArrowDown");
  expect(button(/Print Lab Simplex Clinic/)).toHaveFocus();
  expect(screen.getByText(/2026 · Nuxt 4 · Vue 3/)).toBeVisible();
  key("End");
  expect(button(/Model Viewer 3D Outlet/)).toHaveFocus();
  key("9");
  key("n");
  key(" ");
  key("Escape");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onClose).not.toHaveBeenCalled();
  expect(trigger).toHaveFocus();
  expect(button("Play")).toBeVisible();
  expect(onRouteChange).toHaveBeenLastCalledWith("");
});

test("Enter on a directly focused stop opens only its own Readme", () => {
  const { menu, onOpen } = mount();
  menu();
  const target = button(/Print Lab Simplex Clinic/);
  act(() => target.focus());
  key("Enter");
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("file-simplex-readme");
  expect(target).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText(/2026 · Nuxt 4 · Vue 3/)).toBeVisible();
});

test("punches only a Readme opened from this ticket and retains its row on return", () => {
  const { focus, menu, onOpen } = mount();
  menu();
  key("ArrowDown");
  key("Enter");
  expect(onOpen).toHaveBeenCalledWith("file-simplex-readme");
  expect(screen.queryByLabelText("Readme opened")).toBeNull();
  focus("file-simplex-readme");
  focus("city");
  expect(button(/Print Lab Simplex Clinic Readme opened/)).toHaveFocus();
  key("ArrowDown");
  fireEvent.click(button("Readme"));
  expect(onOpen).toHaveBeenCalledWith("file-kanban-readme");
  focus("clockwork");
  focus("city");
  expect(button(/Scrapbook Kanban Unread/)).toHaveFocus();
  fireEvent.click(button("Done"));
  menu();
  expect(screen.getAllByLabelText("Readme opened")).toHaveLength(1);
});

test("copies the selected film under the deployment base and summons the tram from Cinema", async () => {
  vi.stubEnv("BASE_URL", "/pages/mac/");
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const { menu, onRouteChange } = mount("?show=simplex");
  menu();
  expect(button(/Print Lab Simplex Clinic/)).toHaveFocus();
  fireEvent.click(button("Copy link"));
  expect(await screen.findByText("Copied")).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(location.origin + "/pages/mac/finder-heights?show=simplex");
  fireEvent.click(button("Ride here"));
  expect(onRouteChange).toHaveBeenLastCalledWith("?ride=Tram&stop=print-lab&line=9&night=1");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a denied clipboard offers a selectable Cinema URL", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
  mount().menu();
  fireEvent.click(button("Copy link"));
  const link = await screen.findByRole("textbox", { name: "Copy Cinema link manually" });
  expect(link).toHaveFocus();
  expect(link).toHaveValue(location.origin + "/finder-heights?show=portfolio-2025");
});

test("the remaining stops open their own app or screen Project Cinema", () => {
  const { menu, onOpen, onRouteChange } = mount();
  menu();
  for (const [label, slug] of [["Icon Painter", "icon-painter"], ["Clockwork", "clockwork"]]) {
    fireEvent.click(button(new RegExp(label)));
    fireEvent.click(button("Open app"));
    expect(onOpen).toHaveBeenLastCalledWith(slug);
    expect(screen.queryByText("Copy link")).toBeNull();
  }
  fireEvent.click(button(/Video Player Project Cinema/));
  fireEvent.click(button("Open Cinema"));
  expect(onRouteChange).toHaveBeenLastCalledWith("?show=portfolio-2025");
  expect(screen.queryByRole("dialog")).toBeNull();
});
