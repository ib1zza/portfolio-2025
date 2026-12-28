import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`Show in City hands the keyboard to the print tour (${reducedMotion})`, async ({ page }) => {
    await skipOnboarding(page);
    await page.emulateMedia({ reducedMotion });
    await page.goto("/scrapbook");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const file = button("File");
    await file.click();
    const chooser = page.waitForEvent("filechooser");
    await button("Import Photos…").click();
    await (await chooser).setFiles(["public/apple-touch-icon-dark.png", "public/apple-touch-icon-light.png"]);
    await button("Show in City").click();

    const city = page.getByRole("region", { name: "Finder Heights" });
    const print = city.getByRole("combobox", { name: "Choose a print" });
    const canvas = city.locator('canvas[data-scene="city"]');
    await expect(city.getByRole("button", { name: "Done" })).toBeVisible({ timeout: 15000 });
    await expect(print).toHaveValue("0");
    await page.keyboard.press("ArrowRight");
    await expect(print).toHaveValue("1");
    await page.keyboard.press("Escape");
    await expect(print).not.toBeAttached();
    await expect(canvas).toBeFocused();

    await button("Prints (2)").click();
    await file.click();
    await expect(file).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(file).toBeFocused();
    await expect(file).toHaveAttribute("aria-expanded", "false");
    await expect(print).toHaveValue("0");

    await button("Eject disk").click();
    await expect(print).not.toBeAttached();
    await expect(canvas).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/finder-heights\?stop=print-lab$/);
  });
}
