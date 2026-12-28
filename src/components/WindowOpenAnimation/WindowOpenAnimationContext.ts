import { createContext, useContext } from "react";

import type { WindowInstance } from "../../store/useWindowManager";
import type { Position } from "../../store/useFileSystem";

export interface OpenWindowAnimatedParams {
  id: string;
  title: string;
  parentId?: string | null;
  /** A live source supplies the full outline and is remeasured on return to its opener. */
  sourceRect?: DOMRect | null | (() => DOMRect | null);
  position?: Position;
  preferredSize?: WindowInstance["size"];
  openerWindowId?: string;
  windowOptions?: Pick<WindowInstance, "resizable" | "windowVariant">;
}

export interface WindowOpenAnimationContextValue {
  openWindowAnimated: (params: OpenWindowAnimatedParams) => void;
  closeWindowAnimated: (id: string) => void;
  cancelPendingOpens: () => void;
}

export const WindowOpenAnimationContext =
  createContext<WindowOpenAnimationContextValue | null>(null);

export const useWindowOpenAnimation = () => {
  const context = useContext(WindowOpenAnimationContext);

  if (!context) {
    throw new Error(
      "useWindowOpenAnimation must be used inside WindowOpenAnimationProvider",
    );
  }

  return context;
};
