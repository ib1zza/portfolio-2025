import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scrapbook");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Light Table…").waitFor();
  await button("File").click();
  const chooser = page.waitForEvent("filechooser");
  await button("Import Photos…").click();
  await (await chooser).setFiles(["public/apple-touch-icon-dark.png", "public/apple-touch-icon-light.png"]);
  await expect(button("Show in City")).toBeVisible();
});

test("arranging two guest pictures saves only their new order, not the extra storefront", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const save = async (label: string) => {
    const file = page.waitForEvent("download");
    await button(label).click();
    return JSON.parse(await readFile(await (await file).path(), "utf8")).pictures;
  };
  const initial = await save("Save Disk");
  await button("Show in City").click();
  await button("Arrange").click();
  const reel = page.getByRole("group", { name: "Arrange prints" });
  await expect(reel.locator("img")).toHaveCount(2);
  await expect(button("Apply to Light Table")).toHaveCount(0);
  await reel.getByRole("button", { name: /^Swap with print 2/ }).press("Enter");
  await expect(button("Reset")).toBeEnabled();
  expect(await save("Save a copy")).toEqual([initial[1], initial[0]]);
  await button("Reset").click();
  await expect(button("Reset")).toBeDisabled();
  expect(await save("Save a copy")).toEqual(initial);
  await page.keyboard.press("Escape");
  await expect(reel).not.toBeAttached();
  await expect(button("Arrange")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Prints (2)")).toBeVisible();
});

test("a local order survives loading another postcard without adding it to the tray", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (let i = 0; i < 2; i++) {
    if (i) await button("Next picture").click();
    await button("Copy to Scrapbook").click();
    await expect(button("In Scrapbook")).toBeVisible();
  }
  await button("Eject").click();
  await page.goto("/finder-heights?ride=Walk&stop=print-lab");
  const reel = page.getByRole("group", { name: "Arrange prints" });
  const current = reel.getByRole("button", { name: /^Current print 1/ });
  const swap = reel.getByRole("button", { name: /^Swap with print 2/ });
  await button("Prints (2)").click();
  await button("Arrange").click();
  const one = await current.getAttribute("aria-label");
  await swap.click();
  await button("Apply to Light Table").click();
  await expect(reel.getByRole("status")).toHaveText("Order applied to Light Table.");
  const two = await current.getAttribute("aria-label");
  expect(one).not.toBe(two);
  await swap.click();
  await expect(button("Reset")).toBeEnabled();
  await button("Copy postcard to Scrapbook").click();
  const scrapbook = page.locator('[data-window-id="scrapbook"]');
  await scrapbook.getByRole("button", { name: /^Close / }).click();
  await expect(current).toHaveAttribute("aria-label", one!);
  await expect(page).toHaveURL(/finder-heights\?ride=Walk&stop=print-lab/);
  await page.reload();
  await button("Prints (2)").click();
  await button("Arrange").click();
  await expect(current).toHaveAttribute("aria-label", two!);
});
