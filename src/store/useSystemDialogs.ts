import { create } from "zustand";

export type SystemDialog = "about-mac" | "shut-down" | "print" | "welcome" | null;

interface SystemDialogsStore {
  dialog: SystemDialog;
  isShutDown: boolean;
  openDialog: (dialog: Exclude<SystemDialog, null>) => void;
  closeDialog: () => void;
  confirmShutDown: () => void;
  restart: () => void;
}

export const useSystemDialogs = create<SystemDialogsStore>((set) => ({
  dialog: null,
  isShutDown: false,
  openDialog: (dialog) => set({ dialog, isShutDown: false }),
  closeDialog: () => set({ dialog: null }),
  confirmShutDown: () => set({ dialog: null, isShutDown: true }),
  restart: () => set({ dialog: null, isShutDown: false }),
}));
