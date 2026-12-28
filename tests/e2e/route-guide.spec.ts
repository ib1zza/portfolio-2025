import { expect, test } from "@playwright/test";
import { skipOnboarding } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipOnboarding(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("ticket opens the focused work, punches it and boards its tram", async ({ page }) => {
  await page.goto("/finder-heights");
  const scene = page.locator('[data-scene="city"]');
  await expect(scene).toBeVisible();
  const original = await scene.elementHandle();
  await page.getByRole("button", { name: "Route Guide", exact: true }).click();
  const ticket = page.getByRole("dialog", { name: "Route Guide" });
  const simplex = ticket.getByRole("button", { name: /Print Lab.*Simplex Clinic/ });
  await simplex.focus();
  await expect(simplex).toHaveAttribute("aria-pressed", "true");
  await simplex.press("Enter");
  const readme = page.locator('[data-window-id="file-simplex-readme"]');
  await expect(readme).toBeVisible();
  await readme.getByRole("button", { name: /^Close / }).click();
  await expect(ticket).toBeVisible();
  await expect(simplex.getByRole("img", { name: "Readme opened" })).toBeVisible();
  await ticket.getByRole("button", { name: "Ride here" }).click();
  await expect(ticket).toHaveCount(0);
  await expect(page).toHaveURL(/ride=Tram&stop=print-lab&line=9/);
  await expect(page.getByRole("button", { name: "Open Simplex Clinic" })).toBeVisible();
  expect(await original!.evaluate(canvas => canvas.isConnected)).toBe(true);
});

test("a ticket leaves the original city alone and its link opens the right film", async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (value: string) => { document.documentElement.dataset.ticket = value; } },
    });
  });
  await page.goto("/finder-heights?ride=Walk&stop=about");
  await expect(page.locator('[data-scene="city"]')).toBeVisible();
  const address = page.url();
  await page.getByRole("button", { name: "File", exact: true }).press("ArrowDown");
  await page.getByRole("button", { name: /Route Guide/ }).click();
  const ticket = page.getByRole("dialog", { name: "Route Guide" });
  await ticket.getByRole("button", { name: /Print Lab.*Simplex Clinic/ }).click();
  await ticket.getByRole("button", { name: "Copy link" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-ticket", /\/finder-heights\?show=simplex$/);
  const link = await page.locator("html").getAttribute("data-ticket");
  await page.keyboard.press("Escape");
  await expect(ticket).toHaveCount(0);
  await expect(page).toHaveURL(address);
  const guest = await context.newPage();
  await guest.goto(link!);
  await expect(guest.getByRole("combobox", { name: "Choose a film" })).toHaveValue("1");
});
