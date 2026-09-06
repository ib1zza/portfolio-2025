import { useSyncExternalStore } from "react";

import { soundManager } from "../utils/soundManager";

export const useSoundManagerState = () =>
  useSyncExternalStore(
    (onStoreChange) => soundManager.subscribe(onStoreChange),
    () => soundManager.getSnapshot(),
    () => soundManager.getSnapshot(),
  );
