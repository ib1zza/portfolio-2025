import { test, expect } from '@playwright/test';

import { skipOnboarding } from './helpers';

test.describe('Retro Portfolio E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await skipOnboarding(page);
  });


  test('Boot & Desktop Load', async ({ page }) => {
    await page.goto('/');

    // Wait for the desktop folder icon to be visible (means loader has disappeared)
    const projectsIcon = page.locator('[data-finder-item-id="projects"]');
    await expect(projectsIcon).toBeVisible({ timeout: 15000 });

    // Verify other desktop icons and topbar are present
    const mediaHdIcon = page.locator('[data-finder-item-id="mediaHd"]');
    const applicationsIcon = page.locator('[data-finder-item-id="applications"]');
    const trashIcon = page.locator('[data-finder-item-id="trash"]');
    
    await expect(mediaHdIcon).toBeVisible();
    await expect(applicationsIcon).toBeVisible();
    await expect(trashIcon).toBeVisible();
    await expect(page.locator('[data-finder-item-id="iconPainter"]')).toHaveCount(0);
  });

  test('Window Management', async ({ page }) => {
    await page.goto('/');

    const projectsIcon = page.locator('[data-finder-item-id="projects"]');
    await expect(projectsIcon).toBeVisible({ timeout: 15000 });

    // Double click to open Projects folder
    await projectsIcon.dblclick();

    // Verify the Projects window opens
    const windowEl = page.locator('[data-window-id="projects"]');
    await expect(windowEl).toBeVisible();

    // Find the close button (the first button in windowTop) and click it
    const closeBtn = windowEl.locator('[class*="windowTopButton"]').first();
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();

    // Verify window is closed
    await expect(windowEl).not.toBeVisible();
  });

  test('BSOD Easter Egg Trigger', async ({ page }) => {
    await page.goto('/');

    const trashIcon = page.locator('[data-finder-item-id="trash"]');
    await expect(trashIcon).toBeVisible({ timeout: 15000 });

    // Click trash icon 5 times in quick succession to trigger SystemCrashOverlay (BSOD)
    for (let i = 0; i < 5; i++) {
      await trashIcon.click();
      await page.waitForTimeout(100);
    }

    // Verify BSOD Overlay is displayed using semantic aria-live attribute
    const bsodOverlay = page.locator('[aria-live="assertive"]');
    await expect(bsodOverlay).toBeVisible({ timeout: 10000 });

    // Wait for the 2-second bomb/SadMac lock period to end before dismissing
    await page.waitForTimeout(2200);

    // Press Enter to restart/dismiss the crash screen
    await page.keyboard.press('Enter');

    // Verify BSOD is gone and desktop is restored
    await expect(bsodOverlay).not.toBeVisible();
  });

  test('LocalStorage Position Persistence', async ({ page }) => {
    await page.goto('/');

    const projectsIcon = page.locator('[data-finder-item-id="projects"]');
    await expect(projectsIcon).toBeVisible({ timeout: 15000 });

    // Double click to open Projects folder
    await projectsIcon.dblclick();

    const windowEl = page.locator('[data-window-id="projects"]');
    await expect(windowEl).toBeVisible();

    const before = (await windowEl.boundingBox())!;
    await page.mouse.move(before.x + before.width / 2, before.y + 14);
    await page.mouse.down();
    await page.mouse.move(before.x + before.width / 2 - 90, before.y + 94, { steps: 15 });
    await page.mouse.up();
    await expect.poll(async () => (await windowEl.boundingBox())?.x).toBeLessThan(before.x - 40);
    const savedBounds = (await windowEl.boundingBox())!;

    await expect(page).toHaveURL(/\/projects$/);
    await page.reload();
    await expect(windowEl).toBeVisible({ timeout: 15000 });
    for (const axis of ['x', 'y'] as const) {
      await expect.poll(async () => {
        const box = await windowEl.boundingBox();
        return box ? Math.abs(box[axis] - savedBounds[axis]) : Infinity;
      }).toBeLessThanOrEqual(20);
    }
  });

  test('Open Terminal', async ({ page }) => {
    await page.goto('/');

    const applicationsIcon = page.locator('[data-finder-item-id="applications"]');
    await expect(applicationsIcon).toBeVisible({ timeout: 15000 });
    await applicationsIcon.dblclick();

    const terminalIcon = page.locator('[data-finder-item-id="terminal"]');
    await expect(terminalIcon).toBeVisible();

    await terminalIcon.dblclick();

    const terminalWindow = page.locator('[data-window-id="terminal"]');
    await expect(terminalWindow).toBeVisible();
    await expect(terminalWindow.getByText(/macintosh:/i)).toBeVisible();
  });

  test('Desktop alias opens Dither Studio', async ({ page }) => {
    await page.goto('/');

    const alias = page.locator('[data-finder-item-id="alias-ditherStudio"]');
    await expect(alias).toBeVisible({ timeout: 15000 });
    await alias.dblclick();

    await expect(page.locator('[data-window-id="ditherStudio"]')).toBeVisible();
  });

  test('Dither Studio loads an image from Open', async ({ page }) => {
    await page.goto('/');

    const alias = page.locator('[data-finder-item-id="alias-ditherStudio"]');
    await expect(alias).toBeVisible({ timeout: 15000 });
    await alias.dblclick();

    const dither = page.locator('[data-window-id="ditherStudio"]');
    await expect(dither).toBeVisible();

    const fileChooserPromise = page.waitForEvent('filechooser');
    await dither.getByRole('button', { name: /^open$/i }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles('public/projects/simplex/home.webp');

    await expect(dither.getByRole('button', { name: /^clear$/i })).toBeEnabled({
      timeout: 8000,
    });
  });
});

