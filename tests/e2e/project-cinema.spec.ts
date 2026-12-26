import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Project Cinema opens from File and returns from a project to the same paused film", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: "Project Cinema", exact: true }).click();
  const city = page.getByRole("region", { name: "Finder Heights" });
  const canvas = city.locator('[data-scene="city"]');
  await expect(canvas).toBeVisible();
  await expect(page).toHaveURL(/finder-heights\?show=portfolio-2025$/);
  const scene = await canvas.elementHandle();
  const length = await page.evaluate(() => history.length);
  const choose = city.getByRole("combobox", { name: "Choose a film" });
  await expect(choose.locator("option")).toHaveCount(6);
  await canvas.press("ArrowRight");
  await expect(page).toHaveURL(/show=simplex$/);
  await city.getByRole("button", { name: "Day", exact: true }).click();
  await expect(page).toHaveURL(/show=simplex&night=0$/);
  await city.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(300);
  await canvas.press("Space");
  await expect(city.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length);
  await canvas.press("Enter");
  await expect(page).toHaveURL(/project-simplex$/);
  await page.locator('[data-window-id="project-simplex"]').getByRole("button", { name: /^Close / }).click();
  await expect(page).toHaveURL(/show=simplex&night=0$/);
  await expect(canvas).toBeFocused();
  await expect(choose).toHaveValue("1");
  await canvas.press("Escape");
  await expect(page).toHaveURL(/finder-heights\?stop=video-player$/);
  expect(await scene!.evaluate((node) => node.isConnected)).toBe(true);
});

test("No. 9 follows the physical stops and opens the poster from the tram", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/finder-heights?show=kanban");
  const city = page.getByRole("region", { name: "Finder Heights" });
  const canvas = city.locator('[data-scene="city"]');
  await expect(canvas).toBeVisible();
  const scene = await canvas.elementHandle();
  await city.getByRole("button", { name: "No. 9 Projects" }).click();
  await expect(page).toHaveURL(/ride=Tram&stop=about&line=9&night=1$/);
  const selector = city.getByRole("combobox", { name: "Choose an exhibit" });
  await expect(selector).toHaveValue("4");
  await city.getByRole("button", { name: "Next stop" }).click();
  await expect(selector).toHaveValue("3");
  await expect(city.getByRole("button", { name: "Exit here" })).toBeVisible();
  await canvas.click();
  await expect(page).toHaveURL(/project-simplex$/);
  await page.goBack();
  await expect(page).toHaveURL(/ride=Tram&stop=print-lab&line=9&night=1$/);
  await expect(selector).toHaveValue("3");
  await canvas.press("e");
  await expect(page).toHaveURL(/ride=Walk&stop=print-lab&night=1$/);
  await expect(city.getByRole("button", { name: "Open Print Lab" })).toBeVisible();
  expect(await scene!.evaluate((node) => node.isConnected)).toBe(true);
});

test("two Back actions restore the exhibition stop even after another tram trip", async ({ page }) => {
  await page.goto("/finder-heights?ride=Tram&stop=print-lab&line=9");
  const city = page.getByRole("region", { name: "Finder Heights" });
  const canvas = city.locator('[data-scene="city"]');
  await expect(canvas).toBeVisible();
  await city.getByRole("button", { name: "Open Simplex Clinic" }).click();
  await expect(page).toHaveURL(/project-simplex$/);
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: "Project Cinema", exact: true }).click();
  await expect(page).toHaveURL(/show=portfolio-2025$/);
  await city.getByRole("button", { name: "No. 9 Projects" }).click();
  await expect(city.getByRole("combobox", { name: "Choose an exhibit" })).toHaveValue("4");
  await expect(city.getByRole("button", { name: "Exit here" })).toBeVisible();
  await city.getByRole("button", { name: "Cinema", exact: true }).click();
  await expect(page).toHaveURL(/show=portfolio-2025$/);
  await page.goBack();
  await expect(page).toHaveURL(/project-simplex$/);
  await page.goBack();
  await expect(city.getByRole("button", { name: "Exit here" })).toBeVisible();
  await expect(page).toHaveURL(/ride=Tram&stop=print-lab&line=9$/);
  await expect(city.getByRole("combobox", { name: "Choose an exhibit" })).toHaveValue("3");
});
