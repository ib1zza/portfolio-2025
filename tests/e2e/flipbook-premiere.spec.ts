import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/icon-painter");
  await page.getByRole("button", { name: "Flipbook", exact: true }).last().click();
});

test("a real PNG strip reopens, plays in the city, returns to its editor and can be forgotten", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const menu = async (item: string) => {
    await button("Flipbook").first().press("ArrowDown");
    await button(item).click();
  };
  const frame = button("Frame 8");

  await button("Try Bloom").click();
  const saved = page.waitForEvent("download");
  await button("PNG strip").click();
  const strip = await saved;
  await button("My flipbook").click();
  await expect(frame).toHaveCount(0);

  await menu("Open PNG Strip…");
  const picker = page.waitForEvent("filechooser");
  await button("Choose PNG…").click();
  await (await picker).setFiles(await strip.path());
  await expect(frame).toBeVisible();
  await frame.click();
  await expect(page.getByText("Local draft", { exact: true })).toBeVisible();

  await menu("Show in City");
  const screen = page.getByRole("img", { name: "Flipbook Cinema" });
  await expect(screen).toBeFocused();
  const postcard = page.waitForEvent("download");
  await button("Save postcard").click();
  expect((await postcard).suggestedFilename()).toMatch(/\.png$/i);
  await page.getByRole("region", { name: "Finder Heights" }).getByRole("button", { name: "Edit" }).click();
  await expect(frame).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await button("Flipbook").last().click();
  await expect(frame).toBeVisible();
  await menu("Forget Local Draft…");
  await button("Forget").click();
  await expect(frame).toBeVisible();
  await page.reload();
  await button("Flipbook").last().click();
  await expect(button("Frame 1")).toBeVisible();
  await expect(frame).toHaveCount(0);
});

test("returning to Flipbook retries a draft after temporary storage exhaustion", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Duplicate").click();
  await expect(page.getByText("Local draft", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith("-flipbook-v1")) throw new DOMException("Full", "QuotaExceededError");
      save.call(this, key, value);
    };
    window.addEventListener("restore-storage", () => { Storage.prototype.setItem = save; }, { once: true });
  });

  await button("Duplicate").click();
  await expect(page.getByText(/Local storage unavailable/)).toBeVisible();
  await button("Back to icon").click();
  await page.evaluate(() => { window.dispatchEvent(new Event("restore-storage")); });
  await button("Flipbook").last().click();
  await expect(page.getByText("Local draft", { exact: true })).toBeVisible();
  await page.reload();
  await button("Flipbook").last().click();
  await expect(button("Frame 3")).toBeVisible();
});
