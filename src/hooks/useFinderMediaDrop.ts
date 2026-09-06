import { useEffect } from "react";

import {
  useDesktopDrop,
  type MediaDropKind,
} from "../store/useDesktopDrop";

export const useFinderMediaDrop = (
  windowId: string | undefined,
  kinds: readonly MediaDropKind[],
  onDrop: (fileUrl: string, name: string) => void,
) => {
  const kindsKey = kinds.join(",");

  useEffect(() => {
    if (!windowId) return;
    const accepted = kindsKey.split(",") as MediaDropKind[];

    return useDesktopDrop.subscribe((state, previous) => {
      const drop = state.lastDrop;
      if (!drop || drop.seq === previous.lastDrop?.seq) return;
      if (drop.windowId !== windowId) return;
      if (!accepted.includes(drop.kind)) return;

      onDrop(drop.fileUrl, drop.name);
    });
  }, [kindsKey, onDrop, windowId]);
};
