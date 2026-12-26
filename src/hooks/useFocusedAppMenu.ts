import { useEffect } from "react";

import {
  useMenuStore,
  type CustomTab,
  type MenuAction,
} from "../store/useMenuStore";
import { useWindowManager } from "../store/useWindowManager";

const noTabs: CustomTab[] = [];

export function useFocusedAppMenu(
  windowId: string | undefined,
  customTabs: CustomTab[] = noTabs,
  fileOverrides?: Array<MenuAction | null>,
  editOverrides?: Array<MenuAction | null>,
) {
  const isFocused = useWindowManager(
    (state) => Boolean(windowId) && state.focusedWindowId === windowId,
  );
  const setAppMenu = useMenuStore((state) => state.setAppMenu);
  const clearAppMenu = useMenuStore((state) => state.clearAppMenu);

  useEffect(() => {
    if (!isFocused) return;

    setAppMenu(customTabs, fileOverrides, editOverrides);
    return () => clearAppMenu();
  }, [
    clearAppMenu,
    customTabs,
    editOverrides,
    fileOverrides,
    isFocused,
    setAppMenu,
  ]);

  return isFocused;
}
