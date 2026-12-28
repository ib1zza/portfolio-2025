import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("Neva Nights keeps the city and sky grain fixed while steering", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/print-lab?plate=neva&n=37");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const canvas = page.locator("canvas");
  const sample = () =>
    canvas.evaluate((element: HTMLCanvasElement) => {
      const ctx = element.getContext("2d")!;
      function pixels(x: number, y: number, width: number, height: number) {
        const { data } = ctx.getImageData(x, y, width, height);
        let bits = "";
        for (let i = 0; i < data.length; i += 4) bits += data[i] ? "1" : "0";
        return bits;
      }
      return {
        buildings: pixels(0, 151, 95, 34),
        sky: pixels(370, 75, 35, 40),
        bridge: pixels(140, 105, 100, 105),
        boat: pixels(0, 235, 480, 12),
      };
    });

  const initial = await sample();
  const bounds = (await canvas.boundingBox())!;
  const aim = (x: number, y: number) =>
    page.mouse.move(bounds.x + x * bounds.width, bounds.y + y * bounds.height);
  await aim(0.1, 0.85);
  expect(await sample()).toEqual(initial);
  await page.mouse.down();
  const left = await sample();
  await aim(0.9, 0.05);
  await page.mouse.up();
  const right = await sample();
  for (const frame of [left, right]) {
    expect(frame.buildings).toBe(initial.buildings);
    expect(frame.sky).toBe(initial.sky);
  }
  expect(left.boat).not.toBe(right.boat);
  expect(left.bridge).not.toBe(right.bridge);

  await page.getByRole("button", { name: "Auto" }).click();
  await expect.poll(sample).toEqual(initial);
  await page.getByRole("button", { name: "Next №" }).click();
  await expect.poll(async () => (await sample()).buildings).not.toBe(initial.buildings);
});

test("Neva Nights eases into a drag and back to Auto", async ({ page }) => {
  const start = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: start });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/print-lab?plate=neva&n=37");
  const canvas = page.locator("canvas");
  await canvas.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(new Date(+start + 60_000));
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.clock.runFor(64);

  const boat = () =>
    canvas.evaluate((surface: HTMLCanvasElement) => {
      // Only the hull spans 50 solid pixels on this scanline.
      const { data } = surface.getContext("2d")!.getImageData(0, 244, 480, 1);
      let row = "";
      for (let i = 0; i < data.length; i += 4) row += data[i] ? "." : "#";
      const hull = /#{50,}/.exec(row);
      if (!hull) throw new Error("Missing hull");
      return hull.index + hull[0].length / 2;
    });

  const { x, y, width, height } = (await canvas.boundingBox())!;
  await page.mouse.move(x + width * 0.05, y + height * 0.9);
  const before = await boat();
  await page.mouse.down();
  await page.clock.runFor(16);
  expect(Math.abs((await boat()) - before)).toBeLessThan(18);
  await page.clock.runFor(160);
  const steered = await boat();
  expect(steered).toBeLessThan(before - 60);
  await page.mouse.up();

  await page.getByRole("button", { name: "Auto" }).click();
  await page.clock.runFor(16);
  expect(Math.abs((await boat()) - steered)).toBeLessThan(18);
  await page.clock.runFor(240);
  expect(await boat()).toBeGreaterThan(steered + 60);
});

test("Type Echo keeps a long tilted word inside each one-bit print", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/print-lab?plate=type&n=998");
  await page.getByRole("textbox").fill("MACINTOSH!");
  await page.getByRole("button", { name: "Next №" }).click();
  await page.getByRole("button", { name: "Invert" }).click();
  const canvas = page.locator("canvas");
  await page.evaluate(() => document.fonts.ready);
  const { width, height } = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: width - 2, y: height - 2 } });

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save strip" }).press("Enter");
  const strip = await download;
  expect(strip.suggestedFilename()).toBe("type-999-strip.png");
  const png = await readFile(await strip.path());
  expect(png[24]).toBe(1);
  expect(png[25]).toBe(0);

  const prints = await canvas.evaluate(async (surface: HTMLCanvasElement, src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const sheet = document.createElement("canvas");
    sheet.width = image.width;
    sheet.height = image.height;
    const ctx = sheet.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const current = surface.getContext("2d")!.getImageData(0, 0, 480, 320).data;
    return [36, 540, 1044].map((left) => {
      const { data } = ctx.getImageData(left, 88, 480, 320);
      let marks = 0;
      let clipped = false;
      for (let i = 0; i < 480 * 320; i++) {
        if (data[i * 4] !== 0) continue;
        marks++;
        const x = i % 480, y = Math.floor(i / 480);
        if (x < 8 || x >= 472 || y < 8 || y >= 312) clipped = true;
      }
      return { marks, clipped, matches: data.every((v, i) => v === current[i]) };
    });
  }, "data:image/png;base64," + png.toString("base64"));
  expect(prints.map((print) => print.matches)).toEqual([false, true, false]);
  for (const print of prints) {
    expect(print.clipped).toBe(false);
    expect(print.marks).toBeGreaterThan(1000);
  }
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Auto" })).toBeEnabled();
});

test("Neva can save its first plate before animation starts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const save = Array.from(document.querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "Save PNG",
      );
      if (!save) return;
      observer.disconnect();
      save.click();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  const download = page.waitForEvent("download");
  await page.goto("/print-lab?plate=neva&n=37");
  const file = await download;
  expect(file.suggestedFilename()).toBe("neva-037.png");
  const png = await readFile(await file.path());
  const opaque = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 255) count++;
    }
    return count;
  }, "data:image/png;base64," + png.toString("base64"));
  expect(opaque).toBe(480 * 320);
});
