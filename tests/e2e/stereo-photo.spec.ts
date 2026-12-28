import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Stereo photo records five viewpoints on a paused street, with a matching GIF and pair", async ({ page }) => {
  await page.goto("/finder-heights?ride=Walk&stop=about");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const scene = page.getByRole("region", { name: "Finder Heights" });
  await expect(button("Stereo photo")).toBeVisible();
  await expect(scene.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const street = scene.locator("canvas[data-scene=city]");
  await street.press("Shift+P");
  const dialog = page.getByRole("dialog", { name: "Stereo photo" });
  const lens = dialog.getByRole("slider", { name: "Viewpoint" });
  await expect(lens).toHaveAttribute("aria-valuenow", "3");
  const frames = new Set<string>();
  for (let i = 1; i <= 5; i++) {
    await lens.press(i === 1 ? "Home" : "ArrowRight");
    await expect(lens).toHaveAttribute("aria-valuenow", String(i));
    frames.add(await lens.evaluate((node: HTMLCanvasElement) => node.toDataURL()));
  }
  expect(frames.size).toBe(5);
  const pending = page.waitForEvent("download");
  await button("Save GIF").click();
  const gif = await readFile(await (await pending).path());
  expect(gif.subarray(0, 6).toString()).toBe("GIF89a");
  expect(gif.readUInt16LE(6)).toBe(512);
  expect(gif.readUInt16LE(8)).toBe(512);
  const pair = page.waitForEvent("download");
  await button("Pair").click();
  await expect(dialog.getByRole("img", { name: "Left and right camera views" })).toBeVisible();
  await button("Save pair PNG").click();
  const file = await readFile(await (await pair).path());
  expect(file.readUInt32BE(16)).toBe(1184);
  expect(file.readUInt32BE(20)).toBe(744);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(street).toBeFocused();
  await button("Next stop").click();
  await expect(page).toHaveURL(/stop=model-viewer/);
});

test("the camera works directly after leaving the map and returns to a narrow window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/finder-heights");
  const scene = page.getByRole("region", { name: "Finder Heights" });
  const door = scene.getByRole("button", { name: "Stereo photo" });
  await expect(scene.locator("canvas[data-scene=city]")).toBeVisible();
  await expect(door).toHaveCount(0);
  await scene.getByRole("button", { name: "Walk" }).click();
  await door.click();
  const dialog = page.getByRole("dialog", { name: "Stereo photo" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await dialog.getByRole("button", { name: "Pause" }).click();
  await expect(dialog.getByRole("button", { name: "Save pair PNG" })).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(door).toBeVisible();
  await expect(scene.locator("canvas[data-scene=city]")).toBeFocused();
});
