import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chromium } from "playwright";
import { preview } from "vite";

// Run with node --test tests/offline.test.mjs after building. The dev server has no worker.
test("online route HTML, offline desktop and on-demand MacWeb shots", async (t) => {
  const { scope } = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
  const server = await preview({
    configFile: false,
    base: scope,
    preview: { host: "127.0.0.1", port: 4191 },
  });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const baseURL = `http://127.0.0.1:${server.httpServer.address().port}${scope}`;
  const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto("./");
  await page.waitForFunction(() => navigator.serviceWorker.controller);

  const about = await page.goto("about/");
  assert.equal(await about.text(), readFileSync("dist/about/index.html", "utf8"));
  await page.locator('[data-window-id="about"]').waitFor();
  await page.waitForURL(baseURL + "about");
  await context.setOffline(true);
  const walk = "finder-heights?ride=Walk&stop=about";
  const city = await page.goto(walk);
  assert.equal(city.fromServiceWorker(), true);
  assert.equal(city.status(), 200);
  await page.locator("[data-finder-item-id]").first().waitFor();
  const canvas = page.locator('canvas[data-scene="city"]');
  await canvas.waitFor();
  await page.getByRole("button", { name: "Open About Me" }).waitFor();
  await canvas.press("Enter");
  await page.waitForURL(baseURL + "about");
  await page.goBack();
  await page.waitForURL(baseURL + walk);
  await page.goForward();
  await page.waitForURL(baseURL + "about");
  await page.goto("welcome");
  await page.reload();
  await page.locator('[data-window-id="welcome"]').waitFor();
  const exhibition = await page.goto("scrapbook?night=1");
  assert.equal(exhibition.fromServiceWorker(), true);
  await page.waitForSelector('section[aria-label="Night Line"] header button:last-child:enabled');
  const train = page.frameLocator('iframe[title="Night Line preview"]');
  await train.getByRole("button", { name: "Next print" }).click();
  await train.getByText("02 / 03", { exact: true }).waitFor();
  await context.setOffline(false);
  await page.goto("macweb");
  await page.locator('[data-window-id="macWeb"]').waitFor();

  const snapshots = [
    ["3d-outlet/fullsize.webp", "3d-outlet/index.webp"],
    ["silkworm/fullsize.webp", "silkworm/catalog.webp"],
    ["simplex/simplex-fullsize.webp", "simplex/home.webp"],
  ];
  for (const phase of ["preview", "online", "cached"]) {
    await context.setOffline(phase !== "online");
    for (const [full, preview] of snapshots) {
      const file = readFileSync(`dist/projects/${full}`);
      const revision = createHash("sha256").update(file).digest("hex").slice(0, 16);
      const suffix = phase === "online" ? "" : "&offline";
      const url = `${baseURL}projects/${full}?v=${revision}${suffix}`;
      if (full.startsWith("simplex") && phase !== "cached") {
        if (phase === "preview") {
          await page.waitForFunction(() => !navigator.onLine);
          await page.getByRole("button", { name: "Simplex Clinic" }).press("Enter");
        }
        await page.waitForFunction(
          (url) => [...document.images].some((img) => img.src === url && img.naturalWidth),
          url,
        );
      }
      const size = await page.evaluate(async (url) => {
        const response = await fetch(url);
        return (await response.arrayBuffer()).byteLength;
      }, url);
      const expected = phase === "preview" ? readFileSync(`dist/projects/${preview}`) : file;
      assert.equal(size, expected.byteLength, `${full} ${phase}`);
    }
  }

  const direct = await browser.newPage({ baseURL, serviceWorkers: "block", reducedMotion: "reduce" });
  await direct.goto("macweb");
  await direct.getByRole("button", { name: "Simplex Clinic" }).press("Enter");
  const shot = await direct.locator('img[src*="simplex-fullsize"]').elementHandle();
  await shot.evaluate((img) => img.decode());
  const src = await shot.getAttribute("src");
  for (const offline of [true, false]) {
    await direct.context().setOffline(offline);
    await direct.waitForFunction((offline) => navigator.onLine !== offline, offline);
    await direct.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await shot.getAttribute("src"), src);
    assert.ok(await shot.evaluate((img) => img.isConnected && img.naturalWidth));
  }
});
