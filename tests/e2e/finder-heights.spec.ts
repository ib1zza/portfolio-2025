import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
]) {
  test(`Finder Heights picks the visible building at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/finder-heights");
    const city = page.getByRole("region", { name: "Finder Heights" });
    const canvas = city.locator('canvas[data-scene="city"]');
    const stop = city.getByRole("combobox");
    await expect(city.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(canvas).toBeVisible({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const bounds = (await canvas.boundingBox())!;
    const scale = Math.min(bounds.width / 833, bounds.height / 550);
    const clickAt = (x: number, y: number) =>
      canvas.click({
        position: {
          x: bounds.width / 2 + x * scale,
          y: bounds.height / 2 + y * scale,
        },
      });

    // The Macintosh roof overlaps the lower part of the Icon Painter lot.
    await clickAt(0, -116);
    await expect(stop).toHaveValue("4");
    await city.getByRole("button", { name: "Map", exact: true }).click();
    await clickAt(4, -210);
    await expect(stop).toHaveValue("0");
    await city.getByRole("button", { name: "Walk" }).click();
    await expect(page).toHaveURL(/ride=Walk&stop=icon-painter/);
    await city.getByRole("button", { name: "Previous stop" }).click();
    await expect(stop).toHaveValue("8");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/finder-heights\?stop=contact$/);
    await expect(canvas).toBeFocused();
  });
}

test("boarding the tram uses its map position and preserves the paused scene", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/finder-heights");
  const city = page.getByRole("region", { name: "Finder Heights" });
  const map = city.locator('canvas[data-scene="city"]');
  await expect(map).toBeVisible({ timeout: 15000 });
  const stop = city.getByRole("combobox");
  const showMap = city.getByRole("button", { name: "Map", exact: true });
  await stop.selectOption("8");
  await showMap.click();
  await page.evaluate(() => document.fonts.ready);
  const before = await map.screenshot();
  const bounds = (await map.boundingBox())!;
  const scale = Math.min(bounds.width / 833, bounds.height / 550);
  // The paused tram is outside About Me even after inspecting Contact.
  await map.click({ position: { x: bounds.width / 2 - 60 * scale, y: bounds.height / 2 + 14 * scale } });
  await expect(page).toHaveURL(/ride=Tram&stop=about$/);
  await expect(map).toHaveAccessibleName("Tram interior");
  await showMap.click();
  await expect(map).toBeFocused();
  expect((await map.screenshot()).equals(before)).toBe(true);
});

test("dragging and zooming the 3D map keeps the same scene until reset", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/finder-heights");
  const city = page.getByRole("region", { name: "Finder Heights" });
  const map = city.locator('canvas[data-scene="city"]');
  await expect(map).toBeVisible({ timeout: 15000 });
  await expect(city.locator('canvas[data-scene="map"]')).toHaveCount(0);
  const reset = city.getByRole("button", { name: "Map", exact: true });
  await reset.click();
  const frame = () => map.screenshot({ style: "[data-custom-cursor] { visibility: hidden !important; }" });
  const before = await frame();
  const bounds = (await map.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2 - 40;
  await page.mouse.move(x, y);
  await expect(city.getByRole("combobox")).toHaveValue("");
  await expect(city.getByText("About Me", { exact: true }).filter({ visible: true })).toHaveCount(0);
  expect((await frame()).equals(before)).toBe(true);
  await page.mouse.wheel(0, -180);
  await expect.poll(async () => (await frame()).equals(before)).toBe(false);
  const zoomed = await frame();
  await page.mouse.down();
  await page.mouse.move(x + 65, y + 20, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await frame()).equals(zoomed)).toBe(false);
  await expect(page).toHaveURL(/\/finder-heights$/);
  await reset.click();
  await expect.poll(async () => (await frame()).equals(before)).toBe(true);
});

test("the 2D walk still opens doors and saves postcards without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, canvas, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.goto("/finder-heights?ride=Walk&stop=about&night=1");
  const city = page.getByRole("region", { name: "Finder Heights" });
  const canvas = city.locator('canvas[data-scene="map"]');
  await expect(canvas).toBeVisible();
  const download = page.waitForEvent("download");
  await city.getByRole("button", { name: "Save postcard" }).click();
  expect((await download).suggestedFilename()).toBe("Finder-Heights.png");
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: bounds.width * 0.3, y: bounds.height * 0.55 } });
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('[data-window-id="finderHeights"] section[inert]')).toBeAttached();
  await page.goBack();
  await expect(canvas).toBeFocused();
  await expect(city.getByRole("button", { name: "Walk" })).toHaveAttribute("aria-pressed", "true");
  await expect(city.getByRole("button", { name: "Day" })).toBeVisible();
  await expect(city.getByRole("combobox")).toHaveValue("4");
});
