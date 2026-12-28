import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test("the unprinted strip survives a closed city and Edit releases P to the camera", async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/applications");
  const apps = page.getByRole("dialog", { name: "Applications" });
  const city = page.getByRole("region", { name: "Finder Heights" });
  const showCamera = async () => {
    await apps.locator('[data-finder-item-id="finderHeights"]').dblclick();
    await city.getByRole("button", { name: "Filmstrip", exact: true }).click();
  };
  await showCamera();
  await city.getByRole("button", { name: "Snap 1/3" }).click();
  const next = city.getByRole("button", { name: "Snap 2/3" });
  const edit = city.getByRole("combobox", { name: "Edit filmstrip" });
  await expect(next).toBeVisible();
  await page.getByRole("button", { name: "Close Finder Heights" }).click();
  await expect(city).toHaveCount(0);
  await showCamera();
  await expect(next).toBeVisible();
  await edit.focus();
  await edit.selectOption("clear");
  await expect(city.getByRole("button", { name: "Snap 1/3" })).toBeVisible();
  await page.keyboard.press("p");
  await expect(next).toBeVisible();
  await edit.selectOption("undo");
  await expect(city.getByRole("button", { name: "Snap 1/3" })).toBeVisible();
});
