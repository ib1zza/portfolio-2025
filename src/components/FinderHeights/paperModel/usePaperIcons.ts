import { useEffect, useState } from "react";
import { readSavedIcons, ICON_DESKTOP_STORAGE_EVENT } from "../../IconPainter/iconPainterDesktop";

function library() {
  try {
    return readSavedIcons();
  } catch {
    return [];
  }
}

export function usePaperIcons() {
  const [icons, setIcons] = useState(library);
  useEffect(() => {
    const refresh = () => setIcons(library());
    window.addEventListener(ICON_DESKTOP_STORAGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ICON_DESKTOP_STORAGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return icons;
}
