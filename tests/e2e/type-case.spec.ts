import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { skipOnboarding } from "./helpers";
import { buildFont } from "../../src/features/typeCase/font";
import { draftKey, encodeFace, standard } from "../../src/features/typeCase/project";

const button = (page:Page, name:string) => page.getByRole("button",{name,exact:true});
const grid = (page:Page) => page.locator('canvas[role="button"]');
const open = (page:Page) => page.locator('input[accept*=".ttf"]');
const space = (page:Page) => page.locator('[aria-label="Type Case"]');

test.beforeEach(async ({page}) => {
  await skipOnboarding(page);
  await page.emulateMedia({reducedMotion:"reduce"});
});

test("Depot travels as a working font and an editable local alphabet", async ({page}) => {
  await page.goto("/icon-painter");
  await button(page,"Type Case").click();
  await button(page,"АБВ").click();
  await button(page,"Edit Н").click();
  await button(page,"Clear").click();
  await grid(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await button(page,"Save TTF").click();
  const family = page.getByRole("textbox",{name:/Font family/});
  await family.fill("ТрамвайTram");
  await expect(family).toHaveValue("Tram");
  await family.selectText();
  await page.keyboard.insertText("Трамвай");
  await expect(family).toHaveValue("Tram");
  const [download] = await Promise.all([page.waitForEvent("download"),button(page,"OK").click()]);
  const font = await readFile(await download.path());
  expect(download.suggestedFilename()).toBe("Tram.ttf");
  const output = await page.evaluate(async data => {
    const source = Uint8Array.from(atob(data),c => c.charCodeAt(0));
    const face = await new FontFace("Tram",source).load();
    document.fonts.add(face);
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d")!;
    pen.font = "64px Tram";
    return [face.status,pen.measureText("Ёё").width > 0];
  },font.toString("base64"));
  expect(output).toEqual(["loaded",true]);
  const before = await grid(page).evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await button(page,"Restore").click();
  await open(page).setInputFiles({name:"depot.ttf",mimeType:"font/ttf",buffer:font});
  await button(page,"Open").click();
  await expect.poll(() => grid(page).evaluate((el: HTMLCanvasElement) => el.toDataURL())).toBe(before);
  await open(page).setInputFiles({name:"truncated.ttf",mimeType:"font/ttf",buffer:font.subarray(0,200)});
  await expect(space(page)).toContainText("No letters changed.");
  await page.reload();
  await button(page,"Type Case").click();
  await expect(space(page)).toContainText("Tram");
});

test("swapping letters keeps keyboard shortcuts, the pen waits for a new file",async ({page}) => {
  await page.goto("/icon-painter?type=depot");
  await grid(page).click();
  await page.keyboard.press("a");
  await expect(grid(page)).toBeFocused();
  await page.keyboard.press("b");
  await expect(button(page,"Edit b")).toHaveAttribute("aria-pressed","true");
  await button(page,"Edit a").click();
  await page.keyboard.press("b");
  await expect(button(page,"Edit b")).toBeFocused();
  await page.keyboard.press("Control+z");
  await expect(button(page,"Edit N")).toHaveAttribute("aria-pressed","true");
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      await new Promise(resolve => window.addEventListener("finish-file",resolve,{once:true}));
      return read.call(this);
    };
  });
  const face = {...standard, family:"New Depot"};
  const file = buildFont(face.glyphs,face.family,new TextEncoder().encode(encodeFace(face)));
  await open(page).setInputFiles({name:"New Depot.ttf",mimeType:"font/ttf",buffer:Buffer.from(file)});
  await expect(grid(page)).toHaveAttribute("aria-disabled","true");
  await grid(page).click({force:true});
  await page.evaluate(() => window.dispatchEvent(new Event("finish-file")));
  await button(page,"Open").click();
  await expect(space(page)).toContainText("New Depot");
  await expect(grid(page)).toHaveAttribute("aria-disabled","false");
});

test("at 320px a newer local draft stays intact and the other window can save its edits",async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto("/icon-painter?type=depot");
  await button(page,"Wider").click();
  await page.evaluate(key => localStorage.setItem(key,"newer"),draftKey);
  await button(page,"Wider").click();
  await expect(space(page).getByRole("alert")).toContainText("Another window");
  await expect(space(page)).not.toContainText("Local draft");
  expect(await space(page).evaluate(node => node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1);
  await button(page,"Done").click();
  const dialog = page.getByRole("dialog",{name:"Keep this font?"});
  const [download] = await Promise.all([page.waitForEvent("download"),
    dialog.getByRole("button",{name:"Save TTF",exact:true}).click()]);
  expect(download.suggestedFilename()).toMatch(/ttf$/);
  await expect(button(page,"Type Case")).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key),draftKey)).toBe("newer");
});
