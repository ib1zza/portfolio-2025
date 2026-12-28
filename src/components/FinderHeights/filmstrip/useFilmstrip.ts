import { createStore, useStore } from "zustand";
import { usePictureDisk } from "../../../features/scrapbook/usePictureDisk";
import { useSystemDialogs } from "../../../store/useSystemDialogs";
import type { Frame } from "./print";

export type FilmstripEdit = "rotate" | "clear" | "undo";
type Step = { label: string; frames: Frame[] };

type Draft = {
  frames: Frame[];
  previous?: Step;
  retake?: number;
  select: (slot?: number) => void;
  expose: (frame: Frame) => void;
  edit: (command: FilmstripEdit) => void;
};

function createFilmstrip() {
  return createStore<Draft>((set) => ({
    frames: [],
    select: (retake) => set({ retake }),
    expose: (frame) => set((draft) => {
      const { frames, retake } = draft;
      const slot = retake ?? frames.length;
      if (slot >= 3) return draft;
      const next = frames.slice();
      next[slot] = frame;
      return {
        frames: next, retake: undefined,
        previous: { frames, label: retake === undefined ? "Undo snap" : "Undo retake" },
      };
    }),
    edit: (command) => set((draft) => {
      const { frames, previous } = draft;
      if (command === "undo") {
        return previous ? { frames: previous.frames, previous: undefined, retake: undefined } : draft;
      }
      if (command === "rotate") {
        if (frames.length < 2) return draft;
        return { frames: [...frames.slice(1), frames[0]], previous: { frames, label: "Undo rotate" }, retake: undefined };
      }
      if (!frames.length) return draft;
      return { frames: [], previous: { frames, label: "Undo clear" }, retake: undefined };
    }),
  }));
}

const desktopFilmstrip = createFilmstrip();
const guestFilmstrip = createFilmstrip();

// Eject can happen in another app while the city window is closed.
const stopWatchingDisk = usePictureDisk.subscribe((disk, previous) => {
  if (previous.exhibition && !disk.exhibition) {
    guestFilmstrip.setState(guestFilmstrip.getInitialState(), true);
  }
});

const stopWatchingSystem = useSystemDialogs.subscribe((system, previous) => {
  if (system.isShutDown && !previous.isShutDown) {
    desktopFilmstrip.setState(desktopFilmstrip.getInitialState(), true);
    guestFilmstrip.setState(guestFilmstrip.getInitialState(), true);
  }
});

import.meta.hot?.dispose(() => {
  stopWatchingDisk();
  stopWatchingSystem();
});

export function useFilmstrip(guest: boolean) {
  return useStore(guest ? guestFilmstrip : desktopFilmstrip);
}
