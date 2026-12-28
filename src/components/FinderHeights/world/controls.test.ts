import { createElement, createRef } from "react";
import { fireEvent, render } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Controls } from "./Controls";

function mount(action = "Board tram", riding = false) {
  const canvas = createRef<HTMLCanvasElement>();
  const input = { forward: 0, right: 0, turn: 0, lookX: 0, lookY: 0, sprint: false };
  const props = {
    canvas, input, active: true, riding, action,
    onAction: vi.fn(), onPick: vi.fn(), onInput: vi.fn(),
  };
  const ui = render(createElement("div", null,
    createElement("canvas", { tabIndex: 0, ref: canvas }),
    createElement(Controls, props),
  ));
  const view = canvas.current!;
  view.setPointerCapture = vi.fn();
  view.hasPointerCapture = () => false;
  view.getBoundingClientRect = () => new DOMRect(10, 20, 400, 200);
  return { ...props, view, ui };
}

test("movement stops when focus leaves the street and action does not auto-repeat", () => {
  const { input, view, ui, onAction } = mount();
  expect(view).not.toHaveFocus();
  view.focus();
  fireEvent.keyDown(view, { code: "KeyW", key: "ц" });
  fireEvent.keyDown(view, { code: "ArrowRight" });
  fireEvent.keyDown(view, { code: "KeyE" });
  fireEvent.keyDown(view, { code: "KeyE", repeat: true });
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(input).toMatchObject({ forward: 1, turn: 1 });
  ui.getByRole("button").focus();
  expect(input).toMatchObject({ forward: 0, turn: 0 });
});

test("dragging changes both look axes without picking, taps use local coordinates", () => {
  const { view, input, onPick, onInput } = mount();
  const start = { pointerId: 1, button: 0, clientX: 210, clientY: 70 };
  const end = { ...start, clientX: 250, clientY: 40 };
  fireEvent.pointerDown(view, start);
  fireEvent.pointerMove(view, end);
  expect(onInput).toHaveBeenCalled();
  fireEvent.pointerUp(view, end);
  expect(input.lookX).toBeGreaterThan(0);
  expect(input.lookY).toBeLessThan(0);
  expect(onPick).not.toHaveBeenCalled();
  fireEvent.pointerDown(view, start);
  fireEvent.pointerUp(view, start);
  expect(onPick).toHaveBeenCalledWith(0.5, 0.25);
});

test("the thumb stick and look gesture track independent fingers", () => {
  const { view, input, ui } = mount();
  const stick = ui.container.querySelector<HTMLDivElement>("div[aria-hidden=true]")!;
  stick.setPointerCapture = vi.fn();
  stick.hasPointerCapture = () => false;
  stick.getBoundingClientRect = () => new DOMRect(0, 0, 80, 80);
  const thumb = { pointerId: 1, button: 0, clientX: 40, clientY: 0 };
  const drag = { ...thumb, pointerId: 2, clientX: 250 };
  fireEvent.pointerDown(stick, thumb);
  fireEvent.pointerDown(view, drag);
  fireEvent.pointerMove(view, { ...drag, clientX: 270 });
  fireEvent.pointerUp(view, drag);
  expect(input.forward).toBe(1);
  expect(input.lookX).toBeGreaterThan(0);
  fireEvent.pointerCancel(stick, thumb);
  expect(input.forward).toBe(0);
});

test("a requested stop is status only and cannot be requested twice", () => {
  const { ui, view, onAction } = mount("Stop requested", true);
  expect(ui.getByRole("status")).toHaveTextContent("Stop requested");
  expect(ui.queryByRole("button")).toBeNull();
  fireEvent.keyDown(view, { code: "KeyE" });
  expect(onAction).not.toHaveBeenCalled();
});
