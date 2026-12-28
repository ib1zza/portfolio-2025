import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "@storybook/test";
import { MacSelect } from "./MacSelect";
import s from "./PopupSelect.module.scss";

const meta = {
  title: "UIKit/MacSelect",
  component: MacSelect,
  parameters: { layout: "centered" },
  args: { style: { width: "9.75em" } },
  tags: ["autodocs"],
  render: (args) => (
    <label className={s.popup}>
      <span className={s.popupLabel}>Units:</span>
      <MacSelect {...args}>
        <option>pixels</option>
        <option>inches</option>
        <option>cm</option>
        <option>points</option>
        <option>picas</option>
        <option disabled>columns</option>
      </MacSelect>
    </label>
  ),
} satisfies Meta<typeof MacSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { defaultValue: "inches" },
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole("combobox", { name: "Units:" });
    await userEvent.selectOptions(select, "cm");
    await expect(select).toHaveValue("cm");
  },
};

export const Disabled: Story = {
  args: { defaultValue: "inches", disabled: true },
};
