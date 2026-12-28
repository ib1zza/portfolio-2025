import { getAssetPath } from "../../utils/assets";
import { loadTerrain } from "../../features/modelViewer/stl";

export const landscapes = [
  { id: "mount-st-helens", title: "Mount St. Helens", lift: 28 },
  { id: "horseshoe-bend", title: "Horseshoe Bend", lift: 19 },
  { id: "crater-lake", title: "Crater Lake", lift: 23 },
];

export interface Landscape {
  id: string;
  width: number;
  lift: number;
}

export function readLandscape(search: string): Landscape | null {
  const values = new URLSearchParams(search);
  const preset = landscapes.find((item) => item.id === values.get("terrain"));
  if (!preset) return null;
  const width = Number(values.get("width") ?? 100);
  const lift = Number(values.get("lift") ?? preset.lift);
  if (!Number.isInteger(width) || width < 60 || width > 160 ||
      !Number.isInteger(lift) || lift < 1 || lift > 36) return null;
  return { id: preset.id, width, lift };
}

export async function landscapePlate({id, width, lift}: Landscape, signal: AbortSignal) {
  const preset = landscapes.find((item) => item.id === id);
  if (!preset) throw new Error("Unknown landscape.");
  const response = await fetch(getAssetPath("models/terrain/" + preset.id + ".bin"), { signal });
  if (!response.ok) throw new Error("Cannot open this terrain. Try again when online.");
  const mesh = await loadTerrain(await response.blob(), width, lift, signal);
  return { id, title: preset.title, mesh, landscape: {id, width, lift} };
}
