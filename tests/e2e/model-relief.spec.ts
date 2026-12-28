import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Relief Press shows only the chosen landscape and exports a black and white light study", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const requests: string[] = [];
  page.on("request", (req) => {
    const path = new URL(req.url()).pathname;
    if (path.includes("/models/")) requests.push(path);
  });
  await page.goto("/model-viewer?terrain=mount-st-helens&width=100&lift=28");
  const save = button("Save PNG…");
  await expect(save).toBeEnabled();
  await expect(page.getByText("134,144 triangles", { exact:true })).toBeVisible();
  expect(requests).toEqual(["/models/terrain/mount-st-helens.bin"]);
  const canvas = page.getByRole("region", { name: "Model preview" }).locator("canvas");
  await canvas.press("ArrowRight");
  await page.getByRole("slider", { name: "Light direction" }).press("ArrowLeft");
  const download = page.waitForEvent("download");
  await save.click();
  const png = await readFile(await (await download).path());
  expect(png.readUInt32BE(16)).toBe(512);
  expect(png.readUInt32BE(20)).toBe(512);
  const animation = page.waitForEvent("download");
  await button("Light GIF…").click();
  const gif = await readFile(await (await animation).path());
  expect(gif.subarray(0, 6).toString()).toBe("GIF89a");
  expect(gif.readUInt16LE(6)).toBe(512);
  expect(gif[gif.length - 1]).toBe(0x3b);
  await button("Copy to Scrapbook").click();
  await expect(page.getByText("Copied to Scrapbook.")).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("portfolio-2025-scrapbook")!).data.at(-1));
  expect(png.equals(Buffer.from(saved.dataUrl.split(",")[1], "base64"))).toBeTruthy();
});

test("A bad import leaves the plate intact. City visits do not replace a disk silently", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact:true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/model-viewer");
  await button("Try a relief").click();
  const city = button("Show in City");
  await expect(city).toBeEnabled();
  await page.locator('input[accept*=".stl"]').setInputFiles({
    name:"text.stl", mimeType:"model/stl", buffer:Buffer.from("solid empty\nendsolid"),
  });
  await expect(page.getByText("This is an ASCII STL.", {exact:false})).toBeVisible();
  await city.click();
  await page.waitForURL(/finder-heights/);
  await expect(button("Eject disk")).toBeVisible();
  await page.goBack();
  await page.waitForURL(/model-viewer/);
  await expect(city).toBeEnabled();
  await page.getByRole("region", {name:"Model preview"}).locator("canvas").press("ArrowLeft");
  await city.click();
  const dialog = page.getByRole("dialog", { name: "Replace the picture disk?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", {name:"Cancel"}).click();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/model-viewer/);
});

test("Revisiting a custom terrain keeps the original dimensions, light and orientation", async ({page}) => {
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  let requests = 0;
  page.on("request", (req) => { if (req.url().endsWith("/mount-st-helens.bin")) requests++; });
  const url = "/model-viewer?terrain=mount-st-helens&width=140&lift=11";
  await page.goto(url);
  const city = button("Show in City");
  const lamp = page.getByRole("slider", {name:"Light direction"});
  const dimensions = page.getByText("140 × 140 × 13.4 units", {exact:true});
  await expect(city).toBeEnabled();
  await expect(dimensions).toBeVisible();
  await lamp.press("ArrowRight");
  await page.getByRole("region", {name:"Model preview"}).locator("canvas").press("ArrowLeft");
  await button("Model: Mount St. Helens").click();
  await page.getByRole("option", {name:"Mount St. Helens"}).click();
  await expect(lamp).toHaveAttribute("aria-valuenow", "316");
  await city.click();
  await page.waitForURL(/finder-heights/);
  await expect(button("Eject disk")).toBeVisible();
  await page.goBack();
  await page.waitForURL(/model-viewer/);
  await expect(city).toBeEnabled();
  await expect(lamp).toHaveAttribute("aria-valuenow", "316");
  await expect(dimensions).toBeVisible();
  expect(new URL(page.url()).search).toBe(url.slice(url.indexOf("?")));
  expect(requests).toBe(1);
});

test("Cancelling the first landscape clears its link, a failed import keeps the project canvas", async ({page}) => {
  let release: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/terrain/*.bin", async (route) => {
    await gate;
    await route.abort().catch(() => undefined);
  });
  await page.goto("/model-viewer?terrain=mount-st-helens&width=100&lift=28");
  try {
    await page.getByRole("button", {name:"Cancel", exact:true}).click();
    await expect(page).toHaveURL(/\/model-viewer$/);
  } finally { release!(); }
  const viewer = page.getByRole("region", {name:"Model preview"});
  const canvas = viewer.locator("canvas");
  await canvas.waitFor();
  await canvas.evaluate(el => el.setAttribute("data-existing", "true"));
  await page.locator('input[accept*=".stl"]').setInputFiles({
    name:"empty.stl", mimeType:"model/stl", buffer:Buffer.from("solid empty\nendsolid"),
  });
  await expect(page.getByText("This is an ASCII STL.", {exact:false})).toBeVisible();
  await expect(canvas).toHaveAttribute("data-existing", "true");
});
