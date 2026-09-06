import { create } from "zustand";

import { isCoarsePointerMode } from "../../constants/responsive";
import {
  readVersionedStorage,
  writeVersionedStorage,
} from "../../utils/storage";

const STORAGE_KEY = "portfolio-2025-balloon-help";
const STORAGE_VERSION = 1;

const readEnabled = () =>
  readVersionedStorage(
    STORAGE_KEY,
    STORAGE_VERSION,
    !isCoarsePointerMode(),
    (stored) => (typeof stored === "boolean" ? stored : !isCoarsePointerMode()),
  );

interface BalloonHelpStore {
  enabled: boolean;
  hoveredItemId: string | null;
  setHoveredItemId: (id: string | null) => void;
  setEnabled: (enabled: boolean) => void;
  toggle: () => void;
}

export const useBalloonHelp = create<BalloonHelpStore>((set, get) => ({
  enabled: readEnabled(),
  hoveredItemId: null,
  setHoveredItemId: (id) =>
    set((state) => (state.hoveredItemId === id ? state : { hoveredItemId: id })),
  setEnabled: (enabled) => {
    writeVersionedStorage(STORAGE_KEY, STORAGE_VERSION, enabled);
    set({ enabled });
  },
  toggle: () => get().setEnabled(!get().enabled),
}));
