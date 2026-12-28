import { create } from "zustand";
import { MAX_SCRAPBOOK_CLIPS } from "../../features/scrapbook/scrapbookImage";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useWindowManager } from "../../store/useWindowManager";

export interface FlipbookShow {
  frames: boolean[][];
  fps: number;
  editorId: string;
}

function delivery() {
  return create<{ pending: FlipbookShow | null }>(() => ({ pending: null }));
}

export const useFlipbookShow = delivery();
export const useFlipbookWalk = delivery();

export function requestFlipbookShow({ frames, fps, editorId }: FlipbookShow, target: "finderHeights" | "scrapbook" = "finderHeights") {
  const store = target === "scrapbook" ? useFlipbookWalk : useFlipbookShow;
  if (!editorId || frames.length < (target === "scrapbook" ? 1 : 2) || frames.length > MAX_SCRAPBOOK_CLIPS ||
    frames.some((frame) => frame.length !== 32 * 32) || !Number.isInteger(fps) || fps < 1 || fps > 99) return;

  const pending = { frames: frames.map((frame) => frame.slice()), fps, editorId };
  store.setState({ pending });
  const cancel = () => store.setState({ pending: null });
  window.addEventListener("popstate", cancel, true);
  const windows = useWindowManager.subscribe((next, prev) => {
    if ((prev.windows[editorId] && !next.windows[editorId]) ||
        (prev.windows[target] && !next.windows[target])) cancel();
  });
  const disk = usePictureDisk.subscribe(({ visitRequested, previewRequested }) => {
    if (target === "scrapbook" ? previewRequested : visitRequested) cancel();
  });
  const unsubscribe = store.subscribe((next) => {
    if (next.pending === pending) return;
    window.removeEventListener("popstate", cancel, true);
    windows();
    disk();
    unsubscribe();
  });
}
