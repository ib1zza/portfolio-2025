import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import { onboardingSeenValue, ONBOARDING_STORAGE_KEY } from "./helpers";

test.use({ serviceWorkers: "allow" });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(([key,value]) => {
    if (self === top) localStorage.setItem(key,value);
  }, [ONBOARDING_STORAGE_KEY,onboardingSeenValue] as const);
  await page.emulateMedia({ reducedMotion:"reduce" });
});

test("Night Line: a pocket exhibition works as one offline page without file names", async ({ page, context }, testInfo) => {
  await page.goto("/scrapbook");
  const button = (name:string) => page.getByRole("button",{ name, exact:true });
  await button("File").click();
  const chooser = page.waitForEvent("filechooser");
  await button("Import Photos…").click();
  await (await chooser).setFiles(["public/apple-touch-icon-dark.png","public/apple-touch-icon-light.png"]);
  await button("Show in City").waitFor();
  await button("Night Line…").click();
  await expect(button("Save HTML")).toBeEnabled();
  await expect(page.getByRole("combobox",{ name:"Pictures" })).toHaveValue("disk");
  const title = "Black & white <#9>";
  const caption = 'Print "B" <i>two moons</i>';
  const field = page.getByLabel("Exhibition title");
  await field.fill(title);
  await field.selectText();
  await page.keyboard.insertText("Чёрное и белое");
  await expect(field).toHaveValue(title);
  const frame = page.frameLocator('iframe[title="Night Line preview"]');
  await frame.getByLabel("Next print").click();
  await page.getByLabel("Caption 2 of 2").fill("Кадр" + caption);
  await expect(frame.locator("#plate")).toHaveText(caption);
  const save = page.waitForEvent("download");
  await button("Save HTML").click();
  const path = testInfo.outputPath("Night Line.html");
  await (await save).saveAs(path);
  const file = await readFile(path, "utf8");
  expect(file).not.toContain("apple-touch-icon");
  expect(file).not.toContain("<i>two moons</i>");
  expect(file).not.toContain("Кадр");
  await frame.locator("#next").press("Escape");
  await expect(button("Night Line…")).toBeFocused();
  await expect(button("Show in City")).toBeVisible();

  const local = await context.newPage();
  const visited: string[] = [];
  local.on("request", r => { if (/^https?:/.test(r.url())) visited.push(r.url()); });
  await context.setOffline(true);
  try {
    await local.emulateMedia({ reducedMotion:"reduce" });
    await local.goto(pathToFileURL(path).href);
    await expect(local.locator("#status")).toBeHidden();
    await expect(local.getByRole("heading")).toHaveText(title);
    await local.keyboard.press("ArrowRight");
    await expect(local.locator("#plate")).toHaveText(caption);
    await local.locator("#pane").click();
    await expect(local.locator("#detail")).toBeVisible();
    await local.keyboard.press("Escape");
    await expect(local.locator("#city")).toBeVisible();
    await local.keyboard.press("ArrowRight");
    await expect(local.locator("#counter")).toHaveText("01 / 02");
    expect(visited).toEqual([]);
  } finally { await context.setOffline(false); }
});

test("Night Line: a small preview uses the same controls and restores the tray", async ({ page }) => {
  await page.setViewportSize({ width:320, height:568 });
  await page.goto("/scrapbook?night=1");
  const editor = page.getByRole("region", { name:"Night Line" });
  const frame = page.frameLocator('iframe[title="Night Line preview"]');
  await expect(editor.getByRole("button",{name:"Save HTML"})).toBeEnabled();
  await frame.getByLabel("Previous print").click();
  await expect(frame.locator("#counter")).toHaveText("03 / 03");
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await editor.getByRole("button",{name:"Back"}).click();
  await expect(page.getByRole("button",{name:"Light Table…"})).toBeFocused();
  await page.getByRole("button",{name:"Light Table…"}).click();
  const night = page.getByRole("button",{name:"Night Line…"});
  await night.click();
  await expect(editor).toBeVisible();
  await editor.getByRole("button",{name:"Back"}).click();
  await expect(night).toBeFocused();
});

test("captions follow the target while the tram is still moving", async ({ page }) => {
  await page.emulateMedia({ reducedMotion:"no-preference" });
  await page.goto("/scrapbook?night=1");
  const frame = page.frameLocator('iframe[title="Night Line preview"]');
  const save = page.getByRole("button",{ name:"Save HTML" });
  await expect(save).toBeEnabled();
  await frame.getByRole("button", { name:"Next print" }).click();
  const caption = page.getByLabel(/^Caption \d of 3$/);
  await caption.fill("Tram #9");
  await expect(page.getByLabel("Caption 2 of 3")).toHaveValue("Tram #9");
  await expect(frame.locator("#plate")).toHaveText("Tram #9");
  const download = page.waitForEvent("download");
  await save.click();
  const file = await readFile(await (await download).path(), "utf8");
  expect(file.match(/alt="[^"]*"/g)?.slice(-3)).toEqual([
    'alt="Tidal Atlas"', 'alt="Tram #9"', 'alt="Soft Orbit"',
  ]);
});

test("Night Line takes the actual street order and returns to the same window", async ({ page }) => {
  await page.goto("/scrapbook");
  const button = (name:string) => page.getByRole("button", { name, exact:true });
  await button("File").click();
  const chooser = page.waitForEvent("filechooser");
  await button("Import Photos…").click();
  await (await chooser).setFiles(["public/apple-touch-icon-dark.png","public/apple-touch-icon-light.png"]);
  await button("Show in City").click();
  await button("Arrange").click();
  const row = page.getByRole("group", { name:"Arrange prints" });
  await row.getByRole("button", { name:/^Swap with print 2/ }).click();
  await expect(button("Reset")).toBeEnabled();
  const fingerprint = (images: Element[]) => Promise.all((images as HTMLImageElement[]).map(async img => {
    await img.decode();
    const sheet = document.createElement("canvas");
    // Keep source pixels: downsampling can differ between GPU and software canvases.
    sheet.width = img.naturalWidth;
    sheet.height = img.naturalHeight;
    const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    return sheet.toDataURL();
  }));
  const shown = await row.locator("img").evaluateAll(fingerprint);
  expect(shown[0]).not.toBe(shown[1]);
  await page.setViewportSize({ width:568, height:320 });
  await page.getByRole("region", { name:"Finder Heights" }).evaluate(el => {
    el.parentElement!.scrollTop = 5000;
  });
  await row.getByRole("button", { name:"Night Line…" }).press("Enter");
  await expect(button("Save HTML")).toBeEnabled();
  await expect(page.getByRole("combobox",{ name:"Pictures" })).toHaveValue("street");
  const frame = page.frameLocator('iframe[title="Night Line preview"]');
  await page.getByLabel("Exhibition title").fill("Along the river");
  for (const name of ["Back", "Save HTML"]) {
    await expect(button(name)).toBeInViewport({ ratio:0.98 });
    expect(await button(name).evaluate(el => {
      const area = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(area.x + area.width/2, area.y + area.height/2));
    })).toBe(true);
  }
  expect(await frame.locator("#works img").evaluateAll(fingerprint).then(list => list.slice(1))).toEqual(shown);
  await button("Back").click();
  await expect(row.getByRole("button", { name:"Night Line…" })).toBeFocused();
  expect(await row.locator("img").evaluateAll(fingerprint)).toEqual(shown);
  await expect(button("Reset")).toBeEnabled();
});

test("replacing a caption keeps the selection while the station message is in flight", async ({ page }) => {
  await page.addInitScript(() => {
    if (self !== top) return;
    let once = true;
    addEventListener("message", e => {
      if (!once || e.data?.nightLine !== "station" || e.data.index !== 1) return;
      once = false;
      e.stopImmediatePropagation();
      window.addEventListener("resume-station", () => {
        dispatchEvent(new MessageEvent("message", { data:e.data, source:e.source }));
      }, { once:true });
      document.documentElement.dataset.held = "next";
    }, true);
  });
  await page.goto("/scrapbook?night=1");
  const frame = page.frameLocator('iframe[title="Night Line preview"]');
  await expect(page.getByRole("button", { name:"Save HTML" })).toBeEnabled();
  await frame.getByRole("button", { name:"Next print" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-held","next");
  await page.getByLabel("Caption 1 of 3").evaluate((el: HTMLInputElement) => {
    el.focus();
    el.select();
    dispatchEvent(new Event("resume-station"));
  });
  await expect(page.getByLabel("Caption 2 of 3")).toBeFocused();
  await page.keyboard.insertText("Tram #9");
  await expect(frame.locator("#plate")).toHaveText("Tram #9");
  await frame.getByRole("button", {name:"Previous print"}).click();
  await expect(page.getByLabel("Caption 1 of 3")).toHaveValue("Tidal Atlas");
});
