import type { Face, FaceId, Line, Point, Side, Tab } from "./types";

function box(w: number, h: number): Point[] {
  return [[0, 0], [w, 0], [w, h], [0, h]];
}

function panel(id: FaceId, x: number, y: number, width: number, height: number, points = box(width, height)): Face {
  return { id, x, y, width, height, points };
}

const profile: Point[] = [[3, 0], [67, 0], [70, 4], [70, 104], [0, 104], [0, 4]];

// The 3–4–5 shoulders match the chamfer above the windows in Finder Heights.
export const faces = [
  panel("front", 0, 0, 70, 104, profile),
  panel("left", -60, 4, 60, 100),
  panel("right", 70, 4, 60, 100),
  panel("back", 130, 0, 70, 104, profile),
  panel("bevelLeft", -60, -1, 60, 5),
  panel("bevelRight", 70, -1, 60, 5),
  panel("top", 3, -60, 64, 60),
  panel("bottom", 0, 104, 70, 60),
];

function tab(parent: FaceId, side: Side, label: number): Tab {
  const panel = faces.find((part) => part.id === parent)!;
  const depth = 8;
  const width = side === "right" ? depth : panel.width;
  const height = side === "right" ? 100 : depth;
  const x = side === "right" ? panel.x + panel.width : panel.x;
  const y = side === "right" ? 4 : side === "top" ? panel.y - depth : panel.y + panel.height;
  const points: Point[] = side === "right"
    ? [[0, 0], [width, 5], [width, height - 5], [0, height]]
    : side === "top"
      ? [[5, 0], [width - 5, 0], [width, height], [0, height]]
      : [[0, 0], [width, 0], [width - 5, height], [5, height]];
  return { id: "flap-" + label, parent, side, label, width, height, x, y, points };
}

export const tabs = [
  tab("back", "right", 1),
  tab("bevelLeft", "top", 2),
  tab("bevelRight", "top", 3),
  tab("top", "top", 4),
  tab("left", "bottom", 5),
  tab("right", "bottom", 6),
  tab("back", "bottom", 7),
];

export const parts = [...faces, ...tabs];

function seams() {
  const boundary = new Map<string, Line>();
  const folds: Line[] = [];
  for (const { x, y, points } of parts) {
    const outline = points.map(([u, v]): Point => [x + u, y + v]);
    for (let i = 0; i < outline.length; ++i) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      const key = [a.join(","), b.join(",")].sort().join(":");
      if (boundary.delete(key)) folds.push([a, b]);
      else boundary.set(key, [a, b]);
    }
  }
  return { cuts: Array.from(boundary.values()), folds };
}

export const { cuts, folds } = seams();
