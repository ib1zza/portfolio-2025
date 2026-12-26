import { expect, test, type Page } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function pointedImage(page: Page) {
  return page.locator("[data-tour-controls]").evaluate((dock) => {
    const pointer = dock.previousElementSibling!;
    const box = pointer.getBoundingClientRect();
    const image = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return image?.getAttribute("alt");
  });
}

test("the project tour keeps existing windows and one history entry", async ({ page }) => {
  await page.goto("/file-3d-outlet-readme");
  const existing = page.locator('[data-window-id="file-3d-outlet-readme"]');
  await expect(existing).toBeVisible();
  const content = existing.locator("[data-window-scroll]");
  await content.evaluate((node) => { node.scrollTop = 137; });
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: "Open Projects", exact: true }).click();
  const origin = page.locator('[data-window-id="projects"]');
  await expect(origin).toBeVisible();
  const tour = page.getByRole("region", { name: "Desktop tour" });
  await expect(tour).not.toBeAttached();
  await origin.getByRole("button", { name: "Project tour" }).click();
  await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
  await page.goBack();
  await expect(tour).not.toBeAttached();
  expect(await content.evaluate((node) => node.scrollTop)).toBe(137);
  await expect(origin.getByRole("button", { name: "Project tour" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
  const length = await page.evaluate(() => history.length);
  await expect(tour.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => pointedImage(page)).toBe("Simplex Clinic services page");
  await expect(existing).toBeAttached();
  expect(await content.evaluate((node) => node.scrollTop)).toBe(137);
  await tour.getByRole("button", { name: "Next", exact: true }).click();
  await expect.poll(() => pointedImage(page)).toBe("Silkworm product page");
  expect(await page.evaluate(() => history.length)).toBe(length);
  await page.goBack();
  await expect(tour).not.toBeAttached();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(origin).toHaveCSS("z-index", "100");
  await expect(page.locator('[data-window-id="file-silkworm-readme"]')).not.toBeAttached();
  await expect(existing).toBeAttached();
});

test("keyboard relaunch from a background Projects window restores that launcher", async ({ page }) => {
  await page.goto("/projects");
  const launch = page.getByRole("button", { name: "Project tour" });
  await launch.press("Enter");
  await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
  await page.getByRole("button", { name: "Explore", exact: true }).press("Enter");
  await expect(page.locator("[data-tour-controls]")).not.toBeAttached();
  await launch.press("Enter");
  await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => pointedImage(page)).toBe("Simplex Clinic services page");
  await page.goBack();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(launch).toBeFocused();
  await expect(page.locator('[data-window-id="file-simplex-readme"]')).not.toBeAttached();
  await expect(page.locator('[data-window-id="file-3d-outlet-readme"]')).toBeAttached();
});

test.describe("touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("exploring a stop hands focus to its document and preserves browser navigation", async ({ page }) => {
    await page.goto("/projects");
    await page.getByRole("button", { name: "Project tour" }).tap();
    await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
    await page.getByRole("button", { name: "Explore", exact: true }).tap();
    const readme = page.locator('[data-window-id="file-3d-outlet-readme"]');
    await expect(readme.locator("[data-window-scroll]")).toBeFocused();
    await page.goBack();
    await expect(page.locator('[data-window-id="projects"]')).toHaveCSS("z-index", "100");
    await page.goForward();
    await expect(readme).toHaveCSS("z-index", "100");
    await expect(page.locator("[data-tour-controls]")).not.toBeAttached();
  });

  test("welcome tour follows rotation and yields to the first real touch", async ({ page }) => {
    await page.goto("/welcome");
    const welcome = page.locator('[data-window-id="welcome"]');
    const tour = page.getByRole("region", { name: "Desktop tour" });
    await welcome.getByRole("button", { name: "Project tour" }).tap();
    await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
    await tour.getByRole("button", { name: "Next", exact: true }).tap();
    await expect.poll(() => pointedImage(page)).toBe("Simplex Clinic services page");
    await page.setViewportSize({ width: 568, height: 320 });
    await expect.poll(() => pointedImage(page)).toBe("Simplex Clinic services page");
    await page.getByRole("button", { name: /Close Simplex Clinic/ }).tap();
    await expect(tour).not.toBeAttached();
    await expect(page.locator('[data-window-id="file-simplex-readme"]')).not.toBeAttached();
    await expect(welcome).toBeVisible();
  });
});


test("the keyboard starts the tour from Welcome and leaves it for a native control", async ({ page }) => {
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Project tour" }).press("Enter");
  const tour = page.getByRole("region", { name: "Desktop tour" });
  await expect.poll(() => pointedImage(page)).toBe("3D Outlet catalog");
  await expect(tour.getByRole("button", { name: "Play", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Apple menu" }).focus();
  await expect(tour).not.toBeAttached();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Apple menu" })).toHaveAttribute("aria-expanded", "true");
});
