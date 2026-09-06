import { expect, test } from "@playwright/test";

test.describe("First-visit onboarding", () => {
  test("shows welcome once and opens Mikhail.cv", async ({ page }) => {
    await page.goto("/");

    const dialog = page.getByRole("dialog", {
      name: "Welcome to This Macintosh",
    });
    await expect(dialog).toBeVisible({ timeout: 15000 });

    await dialog.getByRole("button", { name: "System sounds" }).click();
    await dialog.getByRole("button", { name: "Open Mikhail.cv" }).click();

    await expect(dialog).not.toBeVisible();
    await expect(page.locator('[data-window-id="mikhailCv"]')).toBeVisible();

    await page.reload();

    await expect(
      page.locator('[data-finder-item-id="projects"]'),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("dialog", { name: "Welcome to This Macintosh" }),
    ).toHaveCount(0);
  });
});
