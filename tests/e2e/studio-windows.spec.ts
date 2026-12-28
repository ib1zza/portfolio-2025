import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("studio windows keep their documents and only the active one handles keys", async ({ page }) => {
  await page.goto("/print-lab?plate=type&n=998");
  const desktop = page.getByRole("main", { name: "Macintosh desktop" });
  const print = desktop.getByRole("dialog", { name: "Print Lab" });
  await print.getByRole("textbox").fill("TAPE");
  await print.getByRole("button", { name: "Invert" }).click();
  await desktop.getByRole("button", { name: "Apple menu" }).press("ArrowDown");
  await desktop.getByRole("button", { name: "Clockwork", exact: true }).click();
  const clock = desktop.getByRole("dialog", { name: "Clockwork" });
  await clock.getByRole("button", { name: "Orrery" }).click();
  await expect(page).toHaveURL(/clockwork\?case=orrery$/);
  await page.keyboard.press("1");
  await expect(print.getByRole("textbox")).toHaveValue("TAPE");
  await page.goBack();
  await expect(print).toHaveCSS("z-index", "100");
  await expect(clock.getByRole("button", { name: "Orrery" })).not.toBeFocused();
  await expect(print.getByRole("button", { name: "Invert" })).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/print-lab\?plate=type&n=998$/);
  await page.goForward();
  await expect(clock).toHaveCSS("z-index", "100");
  await expect(clock.getByRole("button", { name: "Orrery" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(clock).not.toBeAttached();
  await expect(print.getByRole("textbox")).toHaveValue("TAPE");
});

test("Print Lab copies to an existing desktop and returns with the same plate", async ({ page }) => {
  await page.goto("/print-lab?plate=knot&n=902");
  const print = page.getByRole("dialog", { name: "Print Lab" });
  await print.getByRole("button", { name: "Copy to Scrapbook" }).click();
  await expect(print.getByRole("status")).toHaveText("Print saved to Scrapbook.");
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: "Open Scrapbook" }).click();
  const book = page.getByRole("dialog", { name: "Scrapbook" });
  await expect(book.getByRole("img", { name: /Wire Knot/ })).toBeVisible();
  await book.getByRole("button", { name: "Close Scrapbook" }).click();
  await expect(print).toHaveCSS("z-index", "100");
  await expect(page).toHaveURL(/print-lab\?plate=knot&n=902$/);
});

test("badge sharing stays inside Finder and modal controls restore focus", async ({ page }) => {
  await page.goto("/badge-generator");
  const generator = page.getByRole("dialog", { name: "Badge Generator" });
  const icon = generator.getByRole("button", { name: "import icon" });
  await icon.click();
  await expect(page.getByRole("dialog", { name: "Choose Icon" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(icon).toBeFocused();
  await generator.getByRole("button", { name: "share" }).click();
  await page.getByRole("dialog", { name: "Share Badge" }).getByRole("button", { name: "open" }).click();
  await expect(page).toHaveURL(/\/badge\?/);
  const badge = page.getByRole("dialog", { name: "Badge", exact: true });
  await badge.getByRole("button", { name: "contact" }).click();
  await page.getByRole("dialog", { name: "Contacts" }).getByRole("button", { name: "OK" }).click();
  await badge.getByRole("button", { name: "Close Badge" }).click();
  await expect(generator).toHaveCSS("z-index", "100");
  await expect(page).toHaveURL(/\/badge-generator$/);
});
test("Desktop Back and Forward retain the unfocused document", async ({ page }) => {
  await page.goto("/print-lab?plate=type&n=287");
  const print = page.getByRole("dialog", { name: "Print Lab" });
  const input = print.getByRole("textbox");
  await input.fill("MOSCOW");
  await page.locator("[data-desktop]").click({ position: { x: 2, y: 380 } });
  await expect(page).toHaveURL(/\/$/);
  await input.click();
  await expect(page).toHaveURL(/print-lab\?plate=type&n=287$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(print).toBeAttached();
  await page.goForward();
  await expect(input).toHaveValue("MOSCOW");
});

test("Badge owns keyboard input and its dialogs disappear on navigation", async ({ page }) => {
  await page.goto("/badge-generator");
  await page.getByRole("button", { name: "share", exact: true }).click();
  await page.getByRole("dialog", { name: "Share Badge" }).getByRole("button", { name: "open" }).click();
  const badge = page.getByRole("dialog", { name: "Badge", exact: true });
  const contact = badge.getByRole("button", { name: "contact", exact: true });
  const contacts = page.getByRole("dialog", { name: "Contacts" });
  await contact.press("Enter");
  await expect(contacts).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(contacts).not.toBeAttached();
  await expect(contact).toBeFocused();
  await expect(page).toHaveURL(/\/badge\?/);
  await contact.click();
  await page.goBack();
  await expect(contacts).not.toBeAttached();
  await expect(page).toHaveURL(/\/badge-generator$/);
  await expect(contact).not.toBeFocused();
  await page.goForward();
  await expect(contacts).not.toBeAttached();
});

test("Back from a projection frees the active Print Lab window", async ({ page }) => {
  await page.goto("/print-lab?plate=knot&n=902");
  const print = page.getByRole("dialog", { name: "Print Lab" });
  await print.getByRole("button", { name: "Copy to Scrapbook" }).click();
  await expect(print.getByRole("status")).toHaveText("Print saved to Scrapbook.");
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: "Open Scrapbook" }).click();
  await page.getByRole("button", { name: "Slide Show…" }).click();
  const show = page.getByRole("dialog", { name: "Scrapbook slide show" });
  await expect(show).toBeVisible();
  await page.goBack();
  await expect(show).not.toBeAttached();
  await print.getByRole("button", { name: "Invert" }).click();
  await expect(page).toHaveURL(/print-lab\?plate=knot&n=902$/);
});

test("returning through browser history leaves the tray in charge of Escape", async ({ page }) => {
  await page.addInitScript(() => {
    const dataUrl = document.createElement("canvas").toDataURL();
    localStorage.setItem("portfolio-2025-scrapbook", JSON.stringify({
      version: 2,
      data: ["one", "two"].map(id => ({ id, name: id + ".png", dataUrl, createdAt: 1 })),
    }));
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const show = page.getByRole("dialog", { name: "Scrapbook slide show" });
  await page.goto("/");
  await button("Apple menu").click();
  await button("Scrapbook").click();
  await button("Light Table…").click();
  await button("Remove from tray: one.png").click();
  await button("Play tray").click();
  await expect(show).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(show).not.toBeAttached();
  await page.goForward();
  await expect(page).toHaveURL(/\/scrapbook$/);
  await expect(button("Play tray")).toBeFocused();
  await expect(button("Add to tray: one.png")).toBeVisible();
  await button("Use all").click();
  await expect(button("Remove from tray: one.png")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Light Table…")).toBeFocused();
});

test("dismissing a menu leaves the plate alone and held menu tracking still works", async ({ page }) => {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  const apple = button("Apple menu");
  await apple.hover();
  await page.mouse.down();
  await button("Print Lab").hover();
  await page.mouse.up();
  const invert = button("Invert");
  await expect(invert).toHaveAttribute("aria-pressed", "false");
  await apple.click();
  await expect(apple).toHaveAttribute("aria-expanded", "true");
  const rect = await invert.boundingBox();
  await page.mouse.click(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2);
  await expect(apple).toHaveAttribute("aria-expanded", "false");
  await expect(invert).toHaveAttribute("aria-pressed", "false");
  await invert.click();
  await expect(invert).toHaveAttribute("aria-pressed", "true");
});

test("a press starting outside Window cannot invoke Close All on release", async ({ page }) => {
  await page.goto("/clockwork");
  const clock = page.getByRole("dialog", { name: "Clockwork" });
  await expect(clock).toBeVisible();
  const menu = page.getByRole("button", { name: "Window", exact: true });
  await menu.click();
  const bounds = await clock.boundingBox();
  await page.mouse.move(bounds!.x + bounds!.width - 100, bounds!.y + bounds!.height - 110);
  await page.mouse.down();
  await page.getByRole("button", { name: "Close All", exact: true }).hover();
  await page.mouse.up();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(clock).toHaveCSS("z-index", "100", { timeout: 1000 });
});
