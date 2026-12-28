import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Walk Cycle plays a local Flipbook on the Neva and exports the same masked frame", async ({ page }) => {
  await page.goto("/icon-painter");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Flipbook").last().click();
  await button("Try Bloom").click();
  await button("Flipbook").first().press("ArrowDown");
  await button("Walk Cycle…").first().click();

  const walk = page.getByRole("region", { name: "Walk Cycle" });
  await expect(walk.getByLabel("Actor", { exact: true })).toHaveValue("Flipbook");
  const preview = walk.getByLabel("Walk Cycle preview");
  await expect(preview).toBeVisible();
  const timeline = walk.getByLabel("Frame", { exact: true });
  await timeline.press("Home");
  await timeline.press("ArrowRight");
  await expect(timeline).toHaveValue("1");
  const screen = await preview.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const saving = page.waitForEvent("download");
  await walk.getByRole("button", { name: "Save GIF" }).click();
  const file = await saving;
  const bytes = await readFile(await file.path());
  const info = await sharp(bytes, { animated: true }).metadata();
  expect(info.pages).toBe(121);
  expect(info.delay?.[0]).toBe(70);
  const still = await sharp(Buffer.from(screen.split(",")[1], "base64")).removeAlpha().raw().toBuffer();
  const shot = await sharp(bytes, { page: 1 }).removeAlpha().raw().toBuffer();
  expect(shot.equals(still)).toBe(true);
  await walk.getByRole("button", { name: "Copy Frame" }).click();
  await expect(walk.getByText("Frame copied to Scrapbook.")).toBeVisible();
  await walk.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("img", { name: "Flipbook 2.png" })).toBeVisible();
});

test("a photo, a keyboard route and foreground paint survive a return to the book", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scrapbook?walk=cat");
  const walk = page.getByRole("region", { name: "Walk Cycle" });
  const button = (name: string) => walk.getByRole("button", { name, exact: true });
  const preview = walk.getByLabel("Walk Cycle preview");
  await expect(walk.getByLabel("Actor", { exact: true })).toHaveValue("Cat");
  const scene = walk.getByLabel("Scene", { exact: true });
  const open = page.waitForEvent("filechooser");
  await scene.selectOption("open");
  const image = await sharp({ create: { width: 512, height: 512, channels: 3, background: "white" } }).png().toBuffer();
  await (await open).setFiles({ name: "not-shared.png", mimeType: "image/png", buffer: image });
  await expect(scene).toHaveValue("local");
  await button("Route").click();
  await preview.focus();
  await preview.press("Space");
  for (let i = 0; i < 6; i++) await preview.press("Shift+ArrowLeft");
  await preview.press("Enter");
  await expect(walk.getByLabel("Frame", { exact: true })).toHaveValue("0");
  await button("Mask").click();
  await preview.press("Space");
  await button("Undo").click();
  await button("Redo").click();
  await button("Play").click();
  await button("Pause").click();
  const scrub = walk.getByLabel("Frame", { exact: true });
  await scrub.press("Home");
  const frame = () => preview.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const masked = await frame();
  await button("Undo").click();
  expect(await frame()).not.toBe(masked);
  await button("Redo").click();
  expect(await frame()).toBe(masked);
  await button("Done").click();
  const reopen = page.getByRole("button", { name: "Walk Cycle…", exact: true });
  await expect(reopen).toBeVisible();
  await reopen.click();
  await expect(scene).toHaveValue("local");
  expect(await frame()).toBe(masked);
  await expect(button("Undo")).toBeEnabled();
  expect(await page.evaluate(() => JSON.stringify([location.href, history.state]).includes("not-shared.png"))).toBe(false);
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await walk.evaluate(node => node.clientWidth === node.scrollWidth)).toBe(true);
});

test("at capacity Copy Frame leaves every existing picture intact, including after reload", async ({ page }) => {
  await page.goto("/scrapbook?walk=cat");
  const walk = page.getByRole("region", { name: "Walk Cycle" });
  const button = walk.getByRole("button", { name: "Copy Frame" });
  const frame = walk.getByLabel("Frame", { exact: true });
  const snapshot = () => page.evaluate(() => localStorage.getItem("portfolio-2025-scrapbook"));
  for (let i = 0; i < 11; i++) {
    await frame.press("ArrowRight");
    await button.click();
    await expect(walk.getByRole("status").filter({ hasText: "Frame copied" })).toBeVisible();
  }
  const filled = await snapshot();
  expect(filled).toBeTruthy();
  await frame.press("ArrowRight");
  await button.click();
  await expect(walk.getByText(/Scrapbook is full/)).toBeVisible();
  expect(await snapshot()).toBe(filled);
  await page.reload();
  await expect(button).toBeVisible();
  expect(await snapshot()).toBe(filled);
});

test("cancel while a photo opens keeps Escape in the editor and restores Scene focus", async ({ page }) => {
  await page.goto("/scrapbook?walk=1");
  const walk = page.getByRole("region", { name: "Walk Cycle" });
  const selector = walk.getByLabel("Scene", { exact: true });
  await expect(selector).toBeVisible();
  await page.evaluate(() => {
    const decode = window.createImageBitmap.bind(window);
    window.createImageBitmap = (async (input: ImageBitmapSource) => {
      if (input instanceof Blob) await new Promise(resolve => setTimeout(resolve, 1200));
      return decode(input);
    }) as typeof createImageBitmap;
  });
  const open = page.waitForEvent("filechooser");
  await selector.focus();
  await selector.selectOption("open");
  const image = await sharp({ create: { width: 256, height: 256, channels: 3, background: "white" } }).png().toBuffer();
  await (await open).setFiles({ name: "cancel.png", mimeType: "image/png", buffer: image });
  await expect(walk.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(selector).toBeFocused();
  await expect(selector).toHaveValue("quay");
  await expect(page).toHaveURL(/\/scrapbook/);
  await expect(walk.getByLabel("Frame", { exact: true })).toBeVisible();
});
