import { PerspectiveCamera, Scene, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createMotor } from "./motor";
import { blocks } from "./motorBounds";
import { projectMap } from "./motorMap";
import { createTram } from "./tram";

function setup(reduced = true) {
  const tram = createTram(new Scene(), false);
  tram.summon(4);
  const camera = new PerspectiveCamera(65, 1.5, 0.05, 200);
  const motor = createMotor(4, false, reduced);
  const input = { forward: 0, right: 0, turn: 0, sprint: false, lookX: 0, lookY: 0 };
  function frames(count: number) {
    for (let i = 0; i < count; i++) {
      tram.update(1 / 60);
      motor.update(1 / 60, input, tram, camera);
    }
  }
  frames(1);
  return { motor, tram, camera, input, frames };
}

describe("Finder Heights walk", () => {
  it("settles both look axes after dragging with the tram clock paused", () => {
    const { motor, tram, camera, input } = setup(false);
    motor.restore({ x: 7.6, z: 9.6, yaw: .9, pitch: .49 });
    input.lookX = .5;
    input.lookY = .25;
    const tick = () => motor.update(1 / 60, input, tram, camera);
    tick();
    expect(camera.rotation.y).toBeGreaterThan(.4);
    for (let i = 0; i < 30; i++) tick();
    const settled = camera.matrixWorld.clone();
    tick();
    expect(camera.matrixWorld.equals(settled)).toBe(true);
    expect(camera.rotation.y).toBeCloseTo(.4, 6);
    expect(camera.rotation.x).toBeCloseTo(.24, 6);
  });

  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8])("boards and exits through the door at stop %i", (stop) => {
    const { motor, tram, camera, frames } = setup(false);
    motor.visit(stop, false, tram);
    frames(80);
    motor.act(tram);
    expect(motor.open).toBe(stop);
    motor.open = null;

    for (const aboard of [true, false]) {
      motor.visit(stop, aboard, tram);
      let crossed = false;
      const last = camera.position.clone();
      for (let i = 0; i < 145; i++) {
        frames(1);
        expect(last.distanceTo(camera.position)).toBeLessThan(0.16);
        last.copy(camera.position);
        if (Math.abs(Math.abs(camera.position.z - tram.pose.z) - 1) < 0.09) {
          expect(Math.abs(camera.position.x - tram.pose.x + 2.5 * Math.sin(tram.pose.yaw))).toBeLessThan(0.75);
          crossed = true;
        }
      }
      expect(crossed).toBe(true);
      expect(motor.riding).toBe(aboard);
    }
    motor.act(tram);
    expect(motor.open).toBe(stop);
  });

  it("frames the exhibition without snapping after a manual turn and can reverse the seat move", () => {
    const { tram, input, camera } = setup();
    const motor = createMotor(4, true, false);
    const tick = (gallery = false) => motor.update(1 / 60, input, tram, camera, gallery);
    for (let i = 0; i < 120; i++) tick();
    const aisle = camera.position.clone();
    input.lookX = -Math.PI * 4.92;
    for (let i = 0; i < 48; i++) tick();
    for (const [gallery, count] of [[true, 22], [false, 12], [true, 93], [false, 60]] as const) {
      for (let i = 0; i < count; i++) {
        const before = camera.quaternion.clone();
        const from = camera.position.clone();
        tick(gallery);
        expect(before.angleTo(camera.quaternion)).toBeLessThan(.08);
        expect(from.distanceTo(camera.position)).toBeLessThan(.08);
      }
    }
    expect(camera.position.distanceTo(aisle)).toBeLessThan(.001);
    expect(camera.zoom).toBe(1);
  });

  it("uses the door under the crosshair and supports tapping it", () => {
    const { motor, camera, tram, input, frames } = setup();
    expect(motor.action).toBe("Open About Me");
    motor.pick(0.5, 0.5, camera, tram);
    expect(motor.open).toBe(4);
    motor.open = null;
    input.lookY = 3;
    frames(1);
    motor.act(tram);
    expect(motor.open).toBeNull();
    expect(input.lookY).toBe(0);
  });

  it("slides along a facade without crossing the wall", () => {
    const { motor, camera, input, frames } = setup();
    motor.restore({ x: 0, z: 5.85, yaw: 0, pitch: 0 });
    input.forward = input.right = 1;
    frames(60);
    expect(camera.position.x).toBeCloseTo(3.8 / Math.SQRT2);
    expect(camera.position.z).toBeGreaterThanOrEqual(4.35);
  });

  it.each([-1, 1])("stays on the island at the shoreline %i", (sign) => {
    const { motor, camera, input, frames } = setup();
    motor.restore({ x: sign * 26, z: sign * 26, yaw: 0, pitch: 0 });
    input.forward = -sign;
    input.right = sign;
    frames(30);
    expect(camera.position.x).toBeCloseTo(sign * 26.05);
    expect(camera.position.z).toBeCloseTo(sign * 26.05);
  });

  it("cannot board through the front or rear window", () => {
    const { motor, tram, camera, frames } = setup();
    for (const sign of [-1, 1]) {
      motor.restore({ x: sign * 3.65, z: 8, yaw: sign * Math.PI / 2, pitch: 0 });
      frames(1);
      expect(motor.action).toBe("");
      motor.pick(0.5, 0.5, camera, tram);
      motor.act(tram);
      expect(motor.riding).toBe(false);
    }
  });

  it("lets a rider leave a paused tram between stations", () => {
    const { motor, tram, frames } = setup();
    motor.visit(4, true, tram);
    frames(245);
    expect(tram.pose.stopped).toBe(false);
    motor.visit(4, false, tram, true);
    expect(tram.pose.stopped).toBe(true);
    expect(motor.riding).toBe(false);
    expect(motor.stop).toBe(4);
  });

  it.each([0.6, 1.5, 2.1])("projects all nine lots onto the map at aspect %f", (aspect) => {
    const { motor, camera, frames } = setup(false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const street = camera.projectionMatrix.clone();
    frames(80);
    motor.leave();
    frames(80);
    expect(motor.mapProgress).toBe(1);
    const scale = Math.min(aspect / 833, 1 / 550);
    for (let col = -1; col <= 1; col++) {
      for (let row = -1; row <= 1; row++) {
        const point = new Vector3(col * 16, 0, row * 16).project(camera);
        expect(point.x).toBeCloseTo(2 * 120 * (col - row) * scale / aspect, 6);
        expect(point.y).toBeCloseTo(-2 * 60 * (col + row) * scale, 6);
      }
    }
    motor.enter();
    frames(80);
    expect(motor.mapProgress).toBe(0);
    expect(camera.projectionMatrix.equals(street)).toBe(true);
    expect(motor.action).toBe("Open About Me");
  });

  it.each([390 / 677, 310 / 720, 1.2])("keeps the bottom of the island inside the lens at aspect %f", (aspect) => {
    const camera = new PerspectiveCamera(88, aspect, 0.045, 178);
    const pose = createMotor(4, false, false).save();
    const bottom = new Vector3();
    for (let frame = 0; frame <= 100; frame++) {
      camera.position.set(pose.x, 1.58, pose.z);
      camera.rotation.set(pose.pitch, pose.yaw, 0, "YXZ");
      projectMap(camera, frame / 100);
      camera.updateMatrixWorld();
      bottom.set(0, -1, -1).unproject(camera);
      if (Math.max(Math.abs(bottom.x), Math.abs(bottom.z)) <= 26.4) {
        expect(bottom.y).toBeGreaterThan(0);
      }
    }
  });

  it.each([0.6, 1.5, 2.1])("keeps zooming towards each facade at aspect %f", (aspect) => {
    const camera = new PerspectiveCamera(82 - (aspect - 1) * 11, aspect, 0.045, 178);
    for (const { stop, x, z } of blocks) {
      const spawn = createMotor(stop, false, false).save();
      let previous = 0;
      for (let frame = 0; frame <= 120; frame++) {
        camera.position.set(spawn.x, 1.58, spawn.z);
        camera.rotation.set(spawn.pitch, spawn.yaw, 0, "YXZ");
        projectMap(camera, 1 - frame / 120);
        camera.updateMatrixWorld();
        const p = camera.position;
        if (p.y < 16) {
          expect(blocks.some((b) => Math.abs(p.x - b.x) < 5.6 && Math.abs(p.z - b.z) < 5.2)).toBe(false);
        }
        if (p.y <= 4.1) {
          expect(Math.abs(p.x - x)).toBeLessThan(8);
          expect(p.z - z).toBeGreaterThan(9.4);
        }
        if (frame > 80) continue;
        const left = new Vector3(x - 2, 3, z + 4).project(camera);
        const right = new Vector3(x + 2, 3, z + 4).project(camera);
        const center = new Vector3(x, 3, z + 4).project(camera);
        expect(Math.max(Math.abs(center.x), Math.abs(center.y))).toBeLessThan(1);
        const width = Math.hypot((left.x - right.x) * aspect, left.y - right.y);
        expect(width, "stop " + stop + ", frame " + frame).toBeGreaterThanOrEqual(previous - 1e-8);
        previous = width;
      }
    }
  });

  it("flies through the moving cabin window without changing the route clock", () => {
    const { tram, input, camera } = setup();
    tram.update(4);
    const motor = createMotor(tram.pose.stop, true, false);
    const start = tram.getTime();
    for (const returning of [false, true]) {
      if (returning) motor.leave();
      let crossed = false;
      for (let i = 0; i < 110; i++) {
        const { x, z, yaw } = tram.update(1 / 60);
        motor.update(1 / 60, input, tram, camera);
        const dx = camera.position.x - x;
        const dz = camera.position.z - z;
        const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        if (camera.position.y < 2.8 && Math.abs(side - 1) < 0.08) {
          expect(dx * Math.sin(yaw) + dz * Math.cos(yaw)).toBeCloseTo(0.875);
          expect(camera.position.y).toBeCloseTo(1.85);
          crossed = true;
        }
      }
      expect(crossed).toBe(true);
      expect(motor.mapProgress).toBe(Number(returning));
    }
    expect(tram.getTime()).toBeCloseTo(start + 220 / 60);
  });

  it("drops the old stop request when switching to the map and boarding again", () => {
    const { motor, tram, frames } = setup();
    motor.visit(4, true, tram);
    frames(240);
    expect(motor.action).toBe("Request stop");
    motor.act(tram);
    frames(1);
    expect(motor.action).toBe("Stop requested");
    motor.leave();
    frames(1);
    tram.summon(3);
    motor.enter();
    frames(1);
    expect(motor.riding).toBe(true);
    expect(motor.stop).toBe(3);
    expect(motor.action).toBe("Exit here");
  });

  it("turns toward the tram, boards and leaves at the next actual stop", () => {
    const { motor, tram, input, frames, camera } = setup();
    input.lookX = motor.save().yaw - 1.38;
    input.lookY = motor.save().pitch;
    frames(30);
    expect(motor.action).toBe("Board tram");
    motor.act(tram);
    frames(1);
    expect(motor.riding).toBe(true);
    input.lookX = 0.7;
    frames(240);
    expect(camera.rotation.y).toBeCloseTo(tram.pose.yaw - 0.7);
    expect(camera.position.x).toBeCloseTo(tram.pose.x - Math.sin(tram.pose.yaw));
    expect(motor.action).toBe("Request stop");
    const next = tram.pose.nextStop;
    motor.act(tram);
    frames(360);
    expect(motor.riding).toBe(false);
    expect(motor.stop).toBe(next);
    expect(motor.action).toBe("Open Print Lab");
    input.right = 1;
    frames(10);
    expect(camera.position.x).toBeGreaterThan(-16);
  });

  it("frames both sides of the project route and leaves the passenger in control", () => {
    const { tram, camera, input } = setup();
    const motor = createMotor(4, true, true);
    for (const stop of [4, 6, 8, 0, 5]) {
      tram.summon(stop);
      motor.update(1 / 60, input, tram, camera, true);
      expect(camera.position.x).toBeCloseTo(tram.pose.x + .875 * Math.sin(tram.pose.yaw));
      expect(camera.getWorldDirection(new Vector3()).z).toBeCloseTo(-1);
    }
    input.lookX = .4;
    motor.update(1 / 60, input, tram, camera, true);
    expect(camera.getWorldDirection(new Vector3()).x).toBeCloseTo(Math.sin(.4));
    motor.act(tram);
    motor.update(1 / 60, input, tram, camera);
    expect(motor.riding).toBe(false);
    expect(camera.zoom).toBe(1);
    expect(camera.position.y).toBeCloseTo(1.58);
  });

  it("descends to street height and crosses the open doors in both directions", () => {
    const { motor, tram, frames, camera } = setup(false);
    expect(camera.position.y).toBeGreaterThan(30);
    frames(80);
    expect(camera.position.y).toBeCloseTo(1.58);
    motor.visit(4, true, tram);
    frames(80);
    expect(camera.position.z).toBeGreaterThan(8);
    expect(camera.position.z).toBeLessThan(9.7);
    frames(65);
    expect(camera.position.z).toBeCloseTo(8);
    motor.act(tram);
    frames(145);
    expect(camera.position.z).toBeCloseTo(9.6);
  });
});
