import type { Page } from "@playwright/test";

export const ONBOARDING_STORAGE_KEY = "portfolio-2025-onboarding";

export const onboardingSeenValue = JSON.stringify({
  version: 1,
  data: { seen: true },
});

export const skipOnboarding = async (page: Page) => {
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [ONBOARDING_STORAGE_KEY, onboardingSeenValue] as const,
  );
};
