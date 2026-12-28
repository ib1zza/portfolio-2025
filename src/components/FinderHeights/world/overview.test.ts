import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createOverview } from "./overview";

const pose = { x: 16, z: -16, yaw: Math.PI / 4, pitch: 0.1 };

describe("Finder Heights overview", () => {
  it("only settles at the end of map moves and keeps following the ferry", () => {
    const camera = new PerspectiveCamera(88, 1.5, .045, 178);
    const map = createOverview(camera);
    expect(map.project("Map", 4, 0, 1, 1)).toBe(true);
    map.pan(.1, -.1);
    expect(map.project("Map", 4, 0, .1, 1)).toBe(false);
    expect(map.project("Map", 4, 0, 1, 1)).toBe(true);
    map.reset();
    expect(map.project("Stop", 6, 0, .3, 1)).toBe(false);
    expect(map.project("Stop", 6, 0, 1, 1)).toBe(true);
    expect(map.project("Ferry", 6, 0, 1, 1)).toBe(false);
    const before = camera.projectionMatrix.clone();
    expect(map.project("Ferry", 6, 1, 1, 1)).toBe(false);
    expect(camera.projectionMatrix.equals(before)).toBe(false);
  });

  it.each([944 / 496, 390 / 677, 568 / 202])("projects the walk pin onto its lot at aspect %f", (aspect) => {
    const camera = new PerspectiveCamera(88, aspect, 0.045, 178);
    const map = createOverview(camera);
    function project(amount: number) {
      map.project("Map", 4, 0, amount, 1);
      const position = new Vector3(pose.x, 0, pose.z).project(camera);
      const pin = map.locate(pose);
      expect(pin.u).toBeCloseTo((1 + position.x) / 2, 6);
      expect(pin.v).toBeCloseTo((1 - position.y) / 2, 6);
      expect(pin.angle).toBeCloseTo(0);
      return pin;
    }

    const start = project(1);
    map.zoom(5, start.u, start.v);
    for (const fraction of [0.12, 0.4, 0.75, 1]) {
      const pin = project(fraction);
      expect(pin.u).toBeCloseTo(start.u, 6);
      expect(pin.v).toBeCloseTo(start.v, 6);
    }
    map.pan(-0.15, 0.08);
    const moved = project(1);
    expect(moved.u).toBeCloseTo(start.u - 0.15, 6);
    expect(moved.v).toBeCloseTo(start.v + 0.08, 6);
    map.reset();
    expect(project(1)).toEqual(start);
  });
});
