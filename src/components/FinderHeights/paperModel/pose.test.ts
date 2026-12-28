import { describe, expect, it } from "vitest";
import { at, foldNet, pose } from "./pose";
import { cuts, faces, folds, parts, tabs } from "./net";

describe("the hood, back seam and base of the Finder Heights paper building", () => {
  it("lays out exactly on the same flat net used by the A4 sheet", () => {
    const flat = foldNet(0);
    for (const part of parts) {
      for (const [x, y] of part.points) {
        expect(at(flat.get(part.id)!, x, y)).toEqual([part.x + x, part.y + y, 0]);
      }
    }
    expect(folds.length).toBe(parts.length - 1);
    expect(cuts.length + folds.length * 2).toBe(parts.reduce((sum, p) => sum + p.points.length, 0));
    expect(new Set(tabs.map(tab => tab.label)).size).toBe(7);
  });

  it("closes every outer seam pair and aligns all seven flaps with their target faces", () => {
    const model = foldNet(1);
    const edges = new Map<string, number>();
    for (const face of faces) {
      const corners = face.points.map(([x, y]) => at(model.get(face.id)!, x, y).map(Math.round).join(","));
      corners.forEach((corner, i) => {
        const key = [corner, corners[(i + 1) % corners.length]].sort().join(":");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      });
    }
    expect(edges.size).toBe(18);
    for (const [edge, n] of edges) expect(n, edge).toBe(2);

    for (const tab of tabs) {
      const clip = model.get(tab.id)!;
      const coords = tab.points.map(([x, y]) => at(clip, x, y));
      for (const [x, y, z] of coords) {
        if (tab.label === 1) expect(x).toBeCloseTo(0);
        else if (tab.label === 4) expect(z).toBeCloseTo(-60);
        else expect(y).toBeCloseTo(tab.label > 4 ? 104 : 0);
        expect(x).toBeGreaterThanOrEqual(-1e-8);
        expect(x).toBeLessThanOrEqual(70.0000001);
        expect(z).toBeGreaterThanOrEqual(-60.0000001);
        expect(z).toBeLessThanOrEqual(1e-8);
      }
    }
  });

  it("keeps all hinges attached, preserving lengths and valid transforms through a complete turn", () => {
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const net = foldNet(t);
      const positions = new Map<string, readonly number[]>();
      for (const panel of parts) {
        const frame = net.get(panel.id)!;
        expect(Math.hypot(...frame.u)).toBeCloseTo(1);
        expect(Math.hypot(...frame.v)).toBeCloseTo(1);
        for (const [x, y] of panel.points) {
          const key = [panel.x + x, panel.y + y].join(",");
          const point = at(frame, x, y);
          const prior = positions.get(key);
          if (prior) point.forEach((p, index) => expect(p).toBeCloseTo(prior[index]));
          positions.set(key, point);
        }
      }
      const { placements, box } = pose(t, Math.PI * 2 * t, -.35);
      expect(placements.length).toBeGreaterThan(0);
      expect(new Set(placements.map(p => p.part.id)).size).toBe(placements.length);
      expect(box.every(Number.isFinite)).toBe(true);
    }
    expect(pose(1, -.5, -.28).placements.map(p => p.part.id).sort()).toEqual(["bevelRight", "front", "right", "top"]);
  });
});
