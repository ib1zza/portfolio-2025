import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test("Tab skips background windows and Window restores their last control", async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/print-lab?plate=type&n=998");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const print = page.getByRole("dialog", { name: "Print Lab" });
  const word = print.getByRole("textbox");
  await word.fill("PRINT");
  await button("Apple menu").press("ArrowDown");
  await button("Clockwork").press("Enter");
  await expect(button("Orrery")).toBeVisible();

  const time = button("Current time");
  await time.press("Tab");
  await expect(button("Close Clockwork")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(time).toBeFocused();
  await expect(page).toHaveURL(/\/clockwork/);

  await button("Window").press("ArrowDown");
  await button("Print Lab").press("Enter");
  await expect(word).toBeFocused();
  await expect(word).toHaveValue("PRINT");
  await expect(page).toHaveURL(/\/print-lab\?plate=type&n=998$/);
  await time.press("Tab");
  await expect(button("Close Print Lab")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button("Fit Print Lab to window")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(print.locator("canvas")).toBeFocused();

  await page.locator("[data-desktop]").click({ position: { x: 2, y: 380 } });
  await button("Window").press("ArrowDown");
  await button("Print Lab").press("Enter");
  await word.focus();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(word).not.toBeFocused();
  await page.goForward();
  await expect(word).toBeFocused();
});

test("opening a popup in an exposed window transfers keyboard shortcuts to it", async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1600, height: 940 });
  await page.goto("/model-viewer");
  const project = page.getByRole("button", { name: /^Project:/ });
  await expect(project).toBeVisible();
  await page.getByRole("button", { name: "Apple menu" }).press("ArrowDown");
  await page.getByRole("button", { name: "Clockwork", exact: true }).press("Enter");
  const clock = page.getByRole("dialog", { name: "Clockwork" });
  const balls = clock.getByRole("button", { name: /Ball/ });
  const count = await balls.innerText();
  const historyLength = await page.evaluate(() => history.length);

  // The right edge of Project is exposed beside Clockwork.
  const box = (await project.boundingBox())!;
  await project.click({ position: { x: box.width - 16, y: box.height / 2 } });
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(project).toBeFocused();
  await expect(page).toHaveURL(/\/model-viewer/);
  expect(await page.evaluate(() => history.length)).toBe(historyLength + 1);
  await page.keyboard.press("b");
  await expect(balls).toHaveText(count);
});
