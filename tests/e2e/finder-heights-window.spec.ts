import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce", viewport: { width: 1366, height: 850 } });

test("Finder Heights retains the desktop, window bounds and the previous stop in history", async ({ page }) => {
  await page.goto("/applications");
  const applications = page.getByRole("dialog", { name: "Applications" });
  await applications.locator('[data-finder-item-id="finderHeights"]').dblclick();
  const city = page.getByRole("dialog", { name: "Finder Heights" });
  const canvas = city.locator("canvas:visible");
  await expect(canvas).toBeVisible();
  await expect(applications).toBeAttached();
  const before = (await city.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + 14);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 - 100, before.y + 14, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await city.boundingBox())?.x).toBeLessThan(before.x - 50);
  const position = await city.boundingBox();

  await city.getByRole("button", { name: "Walk" }).click();
  await expect(page).toHaveURL(/ride=Walk&stop=about$/);
  await expect(city.locator('[data-scene="city"]')).toBeVisible({ timeout: 15000 });
  await expect(city.getByRole("button", { name: /Open About Me/ })).toBeVisible();
  await canvas.press("Enter");
  await expect(page).toHaveURL(/\/about$/);
  await expect(canvas).not.toBeFocused();
  await page.getByRole("button", { name: "Close About Me" }).click();
  await expect(page).toHaveURL(/ride=Walk&stop=about$/);
  await expect(canvas).toBeFocused();
  await city.getByRole("button", { name: "Next stop" }).click();
  await expect(page).toHaveURL(/ride=Walk&stop=model-viewer$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
  await page.goBack();
  await expect(canvas).toBeFocused();
  await expect(city.getByRole("combobox")).toHaveValue("4");
  await expect(page).toHaveURL(/ride=Walk&stop=about$/);
  expect(await city.boundingBox()).toEqual(position);

  await canvas.press("Enter");
  await page.getByRole("button", { name: "Close About Me" }).click();
  await expect(canvas).toBeFocused();
  await expect(page).toHaveURL(/ride=Walk&stop=about$/);
});

test("returning from Print Lab restores the night walk", async ({ page }) => {
  const path = "/finder-heights?ride=Walk&stop=print-lab&night=1";
  await page.goto(path);
  const world = page.locator('canvas[data-scene="city"]');
  await expect(world).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Print Lab" })).toBeVisible();
  await expect(world).toBeAttached();
  await page.getByRole("button", { name: "Close Print Lab" }).click();
  await expect(world).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("button", { name: "Walk" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Day" })).toBeVisible();
  await expect(page).toHaveURL(path);
});

test("a postcard goes to Scrapbook and returns to the same walk", async ({ page }) => {
  const path = "/finder-heights?ride=Walk&stop=about";
  await page.goto(path);
  const city = page.getByRole("dialog", { name: "Finder Heights" });
  const canvas = city.locator('canvas[data-scene="city"]');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(city.getByRole("button", { name: "Open About Me" })).toBeVisible();
  const copy = city.getByRole("button", { name: "Copy postcard to Scrapbook" });
  await copy.click();
  const book = page.getByRole("dialog", { name: "Scrapbook" });
  await expect(book).toBeVisible();
  const key = "portfolio-2025-scrapbook";
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).data.at(-1), key);
  expect(saved.name).toBe("Finder Heights - About Me.png");
  expect(saved.dataUrl).toMatch(/^data:image\/png/);
  await book.getByRole("button", { name: "Close Scrapbook" }).click();
  await expect(page).toHaveURL(path);
  await expect(canvas).toBeFocused();
  await page.evaluate((k) => {
    const store = JSON.parse(localStorage.getItem(k)!);
    store.data = Array.from({ length: 12 }, (_, i) => ({ ...store.data.at(-1), id: "clip-" + i }));
    localStorage.setItem(k, JSON.stringify(store));
  }, key);
  const full = await page.evaluate((k) => localStorage.getItem(k), key);
  await copy.click();
  await expect(city.getByRole("alert")).toContainText("Scrapbook is full");
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toEqual(full);
  await city.getByRole("button", { name: "OK", exact: true }).click();
  await expect(canvas).toBeFocused();
});

test("the walk pin follows the map and returns to the same viewpoint", async ({ page }) => {
  await page.goto("/finder-heights?ride=Walk&stop=about");
  const city = page.getByRole("dialog", { name: "Finder Heights" });
  const canvas = city.locator('canvas[data-scene="city"]');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(city.getByRole("button", { name: "Open About Me" })).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 75, y + 34, { steps: 4 });
  await page.mouse.up();
  const length = await page.evaluate(() => history.length);
  const map = city.getByRole("button", { name: "Map", exact: true });
  const pin = city.getByRole("button", { name: "Return to my position" });
  await map.click();
  await expect(pin).toBeVisible();
  const firstHeading = await pin.evaluate(el => el.style.getPropertyValue("--heading"));
  expect(firstHeading).not.toBe("");
  const first = (await pin.boundingBox())!;
  await page.mouse.move(x - 100, y);
  await page.mouse.down();
  await page.mouse.move(x - 40, y + 50, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await pin.boundingBox())!.x).toBeGreaterThan(first.x + 50);
  await pin.click();
  await expect(canvas).toHaveAccessibleName("Finder Heights street");
  await map.click();
  await expect(pin).toBeVisible();
  expect(await pin.evaluate(el => el.style.getPropertyValue("--heading"))).toBe(firstHeading);
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test("a failed city download leaves the desktop available", async ({ page }) => {
  const cityModule = /\/FinderHeightsWindow(?:\.tsx|-[\w-]+\.js)(?:\?.*)?$/;
  await page.route(cityModule, (route) => route.abort());
  await page.goto("/finder-heights");
  const city = page.getByRole("dialog", { name: "Finder Heights" });
  await expect(city.getByRole("alert")).toContainText("could not load");
  await page.unroute(cityModule);
  await city.getByRole("button", { name: "Reload desktop" }).click();
  await expect(city.locator("canvas:visible")).toBeVisible();
});

test("Back during ascent restores the door and releases the paused camera", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const path = "/finder-heights?ride=Walk&stop=about";
  await page.goto(path);
  const city = page.getByRole("dialog", { name: "Finder Heights" });
  const canvas = city.locator('canvas[data-scene="city"]');
  const door = city.getByRole("button", { name: "Open About Me" });
  await expect(door).toBeVisible({ timeout: 15000 });
  await canvas.press("Enter");
  await page.getByRole("button", { name: "Close About Me" }).click();
  await city.getByRole("button", { name: "Next stop" }).click();
  await expect(page).toHaveURL(/stop=model-viewer$/);
  await city.getByRole("button", { name: "Pause", exact: true }).click();
  await city.getByRole("button", { name: "Map", exact: true }).click();
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(path);
  await expect(door).toBeVisible();
  await canvas.press("Enter");
  await expect(page).toHaveURL(/\/about$/);
});
