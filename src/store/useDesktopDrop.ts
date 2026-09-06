import { create } from "zustand";

export type MediaDropKind = "image" | "audio" | "video";

export interface FinderMediaDrop {
  seq: number;
  windowId: string;
  fileId: string;
  fileUrl: string;
  name: string;
  kind: MediaDropKind;
}

interface DesktopDropStore {
  hoverWindowId: string | null;
  lastDrop: FinderMediaDrop | null;
  setHoverWindowId: (id: string | null) => void;
  publishDrop: (drop: Omit<FinderMediaDrop, "seq">) => void;
}

export const useDesktopDrop = create<DesktopDropStore>((set) => ({
  hoverWindowId: null,
  lastDrop: null,
  setHoverWindowId: (id) =>
    set((state) => (state.hoverWindowId === id ? state : { hoverWindowId: id })),
  publishDrop: (drop) =>
    set((state) => ({
      hoverWindowId: null,
      lastDrop: { ...drop, seq: (state.lastDrop?.seq ?? 0) + 1 },
    })),
}));
