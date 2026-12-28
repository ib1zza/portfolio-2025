import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("capture can be cancelled and a finished postcard survives losing focus until it is saved", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const scene = page.getByRole("region", { name: "Finder Heights" });
  await page.goto("/finder-heights?ride=Tram&stop=print-lab&line=9&night=1");
  await scene.getByRole("button", { name: "Play", exact: true }).click();
  await expect(scene).toHaveAttribute("aria-keyshortcuts", "R");

  await page.keyboard.press("r");
  await expect(button("Cancel recording")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Cancel recording")).toHaveCount(0);
  await expect(scene).toBeVisible();

  await button("File").first().press("ArrowDown");
  await button("Record postcard…").click();
  const dialog = page.getByRole("dialog", { name: "Moving postcard" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await dialog.getByRole("button", { name: "Play", exact: true }).click();
  await dialog.getByRole("button", { name: "Stop" }).click();

  const saved = page.waitForEvent("download");
  await button("Save GIF").click();
  const file = await saved;
  expect(file.suggestedFilename()).toMatch(/^Finder Heights - No\. 9 - .+\.gif$/);
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 6).toString()).toBe("GIF89a");
  expect(bytes.readUInt16LE(6)).toBe(512);
  expect(bytes.readUInt16LE(8)).toBe(512);
  expect(bytes.at(-1)).toBe(0x3b);
  await expect(dialog).toHaveCount(0);
  await expect(scene).toBeVisible();
});

test("the counter leaves room for the street controls in a narrow window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/finder-heights?ride=Walk&stop=about");
  const scene = page.getByRole("region", { name: "Finder Heights" });
  const button = (name: string) => scene.getByRole("button", { name, exact: true });
  await button("Play").click();
  await expect(scene).toHaveAttribute("aria-keyshortcuts", "R");
  await page.keyboard.press("r");
  await expect(button("Cancel recording")).toBeVisible();
  const controls = await scene.evaluate(region => {
    const row = Array.from(region.querySelectorAll("button")).filter(node =>
      node.ariaLabel === "Cancel recording" || node.textContent?.trim() === "Open",
    );
    return row.map(node => {
      const rect = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(rect.right - 4, rect.top + rect.height / 2));
    });
  });
  expect(controls).toEqual([true, true]);
  await button("Cancel recording").click();
  await expect(button("Cancel recording")).toHaveCount(0);
});
