import { create } from "zustand";

import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";

export const ONBOARDING_STORAGE_KEY = "portfolio-2025-onboarding";
export const ONBOARDING_STORAGE_VERSION = 1;

interface OnboardingData {
  seen: boolean;
}

const DEFAULT_DATA: OnboardingData = { seen: false };

const readSeen = () => {
  const stored = readVersionedStorage(
    ONBOARDING_STORAGE_KEY,
    ONBOARDING_STORAGE_VERSION,
    DEFAULT_DATA,
    (value) => {
      if (value && typeof value === "object" && "seen" in value) {
        return { seen: Boolean((value as OnboardingData).seen) };
      }

      return DEFAULT_DATA;
    },
  );

  return stored.seen;
};

interface OnboardingStore {
  seen: boolean;
  markSeen: () => void;
}

export const useOnboarding = create<OnboardingStore>((set, get) => ({
  seen: readSeen(),
  markSeen: () => {
    if (get().seen) return;

    writeVersionedStorage(
      ONBOARDING_STORAGE_KEY,
      ONBOARDING_STORAGE_VERSION,
      { seen: true },
      0,
    );
    set({ seen: true });
  },
}));
