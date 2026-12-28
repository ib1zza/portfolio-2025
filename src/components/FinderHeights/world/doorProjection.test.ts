import { PerspectiveCamera, Scene } from "three";
import { describe, expect, it } from "vitest";
import { projectDoor } from "./doorProjection";
import { createMotor } from "./motor";
import { createTram } from "./tram";

function surface() {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () => new DOMRect(100, 50, 800, 400);
  return canvas;
}

describe("Finder Heights door projection", () => {
  it("uses the displayed canvas position and CSS size, independent of render resolution", () => {
    const canvas = surface();
    const camera = new PerspectiveCamera(90, 2, .045, 178);
    camera.position.set(0, 1.332, 8);
    camera.updateMatrixWorld();
    expect(projectDoor(canvas, camera, 4)).toMatchObject({ x: 456, y: 187, width: 88, height: 126 });
    canvas.getBoundingClientRect = () => new DOMRect(20, 40, 400, 200);
    expect(projectDoor(canvas, camera, 4)).toMatchObject({ x: 198, y: 109, width: 44, height: 63 });
  });

  it("clips to the canvas and rejects a doorway behind the camera or outside the view", () => {
    const canvas = surface();
    const camera = new PerspectiveCamera(90, 2, .045, 178);
    camera.position.set(0, 1.332, 4.5);
    camera.updateMatrixWorld();
    expect(projectDoor(canvas, camera, 4)).toMatchObject({ y: 50, height: 400 });
    expect(projectDoor(canvas, camera, 3)).toBeNull();
    expect(projectDoor(canvas, camera, 7)).toBeNull();
    camera.rotation.x = .49;
    camera.updateMatrixWorld();
    expect(projectDoor(canvas, camera, 4)?.bottom).toBe(450);
    camera.rotation.y = Math.PI;
    camera.updateMatrixWorld();
    expect(projectDoor(canvas, camera, 4)).toBeNull();
  });

  it("finds all nine street entrances from the actual arrival pose", () => {
    const canvas = surface();
    const camera = new PerspectiveCamera(88, 2, .045, 178);
    const tram = createTram(new Scene(), false);
    const input = { forward: 0, right: 0, turn: 0, sprint: false, lookX: 0, lookY: 0 };
    for (let stop = 0; stop < 9; stop++) {
      tram.summon(stop);
      const motor = createMotor(stop, false, true);
      motor.update(1 / 60, input, tram, camera);
      camera.updateMatrixWorld();
      const rect = projectDoor(canvas, camera, stop);
      expect(rect?.width).toBeGreaterThan(10);
      expect(rect?.height).toBeGreaterThan(20);
    }
  });
});
