import { useEffect, useState } from "react";

export const BALLOON_HOVER_DELAY_MS = 50;

export const useSettledHoverId = (hoveredItemId: string | null) => {
  const [settledId, setSettledId] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSettledId(hoveredItemId);
    }, BALLOON_HOVER_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [hoveredItemId]);

  return settledId;
};
