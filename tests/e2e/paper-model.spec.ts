import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("folding never changes the A4 net and Done hands focus back to the map", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/finder-heights");
  const opener = page.getByRole("button", { name: "Paper Model", exact: true });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Paper Model" });
  const button = (name: string) => dialog.getByRole("button", { name, exact: true });
  const fold = dialog.getByRole("slider", { name: "Fold" });
  await expect(button("Unfold")).toBeFocused();
  await expect(button("Save SVG")).toBeInViewport({ ratio: 1 });
  await expect(fold).toHaveAttribute("aria-valuenow", "100");
  await dialog.getByRole("combobox").selectOption("tram");
  await button("Night").click();

  const svg = async () => {
    const saved = page.waitForEvent("download");
    await button("Save SVG").click();
    const sheet = await saved;
    expect(sheet.suggestedFilename()).toBe("Finder Heights - Paper Model.svg");
    return readFile(await sheet.path(), "utf8");
  };
  const full = await svg();
  expect(full).toContain('width="297mm"');
  expect(full.match(/data-tab=/g)).toHaveLength(7);
  await button("Unfold").press("Enter");
  await expect(fold).toHaveAttribute("aria-valuenow", "0");
  const model = dialog.locator('svg[role="button"]');
  await model.press("ArrowUp");
  await expect(fold).toHaveAttribute("aria-valuenow", "5");
  await model.press("Shift+ArrowLeft");
  expect(await svg()).toBe(full);
  await button("Done").click();
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("a saved Icon Painter design is printed on the screen without leaking its file name", async ({ page }) => {
  await page.addInitScript(() => {
    const pixels = Array(1024).fill(false);
    pixels.fill(true, 23, 33);
    localStorage.setItem("portfolio-2025-icon-painter-library", JSON.stringify({
      version: 1, data: [{ id: "sample", name: "A private drawing", pixels, updatedAt: 1 }],
    }));
  });
  await page.goto("/finder-heights?ride=Walk&stop=about");
  await expect(page.getByRole("region", { name: "Finder Heights" })).toBeVisible();
  await page.getByRole("button", { name: "File", exact: true }).first().press("ArrowDown");
  await page.getByRole("button", { name: "Paper Model…", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Paper Model" });
  await dialog.getByRole("combobox").selectOption({ label: "A private drawing" });
  const saved = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save SVG" }).click();
  const contents = await readFile(await (await saved).path(), "utf8");
  expect(contents).toContain("M23 0h9v1h-9ZM0 1h1v1h-1Z");
  expect(contents).not.toContain("A private drawing");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Finder Heights" })).toBeVisible();
});
