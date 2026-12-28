import { create } from "zustand";

import type { DiskPicture } from "./disk";
import type { ScrapbookClip } from "./useScrapbook";

interface PictureDiskStore {
  pictures: DiskPicture[];
  exhibition: ScrapbookClip[] | null;
  visitRequested: boolean;
  previewRequested: boolean;
  insert: (pictures: DiskPicture[], previewRequested?: boolean) => void;
  exhibit: () => void;
  eject: () => void;
}

export const usePictureDisk = create<PictureDiskStore>((set) => ({
  pictures: [],
  exhibition: null,
  visitRequested: false,
  previewRequested: false,
  insert: (pictures, previewRequested = false) =>
    set({ pictures, exhibition: null, visitRequested: false, previewRequested }),
  exhibit: () =>
    set(({ pictures }) => ({
      visitRequested: pictures.length > 0,
      exhibition: pictures.length
        ? pictures.map((picture, i) => ({ ...picture, id: "disk-" + i, createdAt: 0 }))
        : null,
    })),
  eject: () =>
    set({ pictures: [], exhibition: null, visitRequested: false, previewRequested: false }),
}));
