import { useState } from "react";
import { shallow } from "zustand/shallow";
import { useTraySelection } from "../../features/scrapbook/selection";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";

export function useCitySelection() {
  const clips = useScrapbook((state) => state.clips);
  const tray = useTraySelection(clips);
  const exhibition = usePictureDisk((state) => state.exhibition);
  const [previous, setPrevious] = useState(tray);
  if (previous.length !== tray.length || tray.some((clip, i) => !shallow(clip, previous[i]))) {
    setPrevious(tray);
    return exhibition ?? tray;
  }
  return exhibition ?? previous;
}
