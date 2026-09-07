const STAGE_SELECTOR = "[data-desktop]";

export type StageViewport = {
  width: number;
  height: number;
  left: number;
  top: number;
};

const fallbackViewport = (): StageViewport => ({
  width: typeof window === "undefined" ? 1024 : window.innerWidth,
  height: typeof window === "undefined" ? 768 : window.innerHeight,
  left: 0,
  top: 0,
});

/** Visible Macintosh stage — the 4:3 desktop frame on wide screens. */
export const getStageViewport = (): StageViewport => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallbackViewport();
  }

  const stage = document.querySelector<HTMLElement>(STAGE_SELECTOR);
  if (!stage) return fallbackViewport();

  const rect = stage.getBoundingClientRect();
  return {
    width: rect.width || stage.clientWidth || window.innerWidth,
    height: rect.height || stage.clientHeight || window.innerHeight,
    left: rect.left,
    top: rect.top,
  };
};

/** Stage size in local desktop coordinates (windows, icons). */
export const getStageSize = () => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { width: 1024, height: 768 };
  }

  const stage = document.querySelector<HTMLElement>(STAGE_SELECTOR);
  if (stage) {
    return {
      width: stage.clientWidth || window.innerWidth,
      height: stage.clientHeight || window.innerHeight,
    };
  }

  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
};
