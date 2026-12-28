import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { MacSelect } from "./MacSelect";

it("keeps a picker's Escape separate from the enclosing dialog shortcut", () => {
  const dialogKey = vi.fn();
  const selectKey = vi.fn();
  render(
    <div onKeyDown={dialogKey}>
      <MacSelect aria-label="Pictures" onKeyDown={selectKey}>
        <option>Neva</option>
      </MacSelect>
    </div>,
  );
  expect(fireEvent.keyDown(screen.getByRole("option"), { key: "Escape" })).toBe(true);
  expect(selectKey).toHaveBeenCalledTimes(1);
  expect(dialogKey).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
  expect(dialogKey).toHaveBeenCalledTimes(1);
});

it("preserves native selection, option states and form submission", async () => {
  const user = userEvent.setup();
  const ref = createRef<HTMLSelectElement>();
  const change = vi.fn();
  render(
    <form>
      <label>
        Pictures
        <MacSelect name="pictures" ref={ref} onChange={event => change(event.currentTarget.value)}>
          <option value="sample">Neva</option>
          <option value="tray" disabled>Tray</option>
          <option value="disk">Disk</option>
        </MacSelect>
      </label>
    </form>,
  );
  const select = screen.getByRole("combobox", { name: "Pictures" });
  expect(ref.current).toBe(select);
  await user.selectOptions(select, "tray");
  expect(select).toHaveValue("sample");
  await user.selectOptions(select, "disk");
  expect(change).toHaveBeenCalledExactlyOnceWith("disk");
  expect(select).toHaveValue("disk");
  expect(new FormData(ref.current!.form!).get("pictures")).toBe("disk");
});

it("supports a command list that resets to a hidden placeholder and respects fieldset locks", async () => {
  const change = vi.fn();
  const user = userEvent.setup();
  const menu = (
    <MacSelect aria-label="Edit filmstrip" value="" onChange={event => change(event.currentTarget.value)}>
      <option value="" disabled hidden>Edit…</option>
      <option value="clear">Clear strip</option>
    </MacSelect>
  );
  const { rerender } = render(<fieldset disabled>{menu}</fieldset>);
  const select = screen.getByRole("combobox", { name: "Edit filmstrip" });
  expect(select).toBeDisabled();
  rerender(<fieldset>{menu}</fieldset>);
  await user.selectOptions(select, "clear");
  expect(change).toHaveBeenCalledExactlyOnceWith("clear");
  expect(select).toHaveValue("");
});
