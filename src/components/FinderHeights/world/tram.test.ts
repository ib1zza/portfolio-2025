import { Box3, Raycaster, Scene, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createTram } from "./tram";
import { createRoute, tramAt, tramBlind, tramPeriod, tramSecondsAt, tramStops, tramTrack } from "./tramPath";

describe("Finder Heights tram", () => {
  it("rolls the destination blind one stop as the doors close, including across the loop", () => {
    for (const [i, stop] of tramStops.entries()) {
      const start = tramSecondsAt(stop);
      expect(tramBlind(start)).toBe(i);
      expect(tramBlind(start + 2.8)).toBeCloseTo(i);
      expect(tramBlind(start + 3.05)).toBeCloseTo(i + 0.5);
      expect(tramBlind(start + 4)).toBe(i + 1);
      expect(tramStops[(i + 1) % tramStops.length]).toBe(tramAt(start).nextStop);
    }
    expect(tramBlind(tramPeriod)).toBe(0);
  });

  it("shows the destination above the windshield without obscuring it from the passenger seat", () => {
    const scene = new Scene();
    createTram(scene, false);
    const car = scene.getObjectByName("Tram No. 9")!;
    const sign = car.getObjectByName("Tram destination")!;
    scene.updateMatrixWorld();
    const seat = car.localToWorld(new Vector3(0, 1.89, -1));
    const sightline = (x: number, y: number, z: number) => {
      const direction = car.localToWorld(new Vector3(x, y, z)).sub(seat).normalize();
      return new Raycaster(seat, direction).intersectObject(sign);
    };
    expect(sightline(0, 2.22, -1.86)).toHaveLength(1);
    for (const x of [-0.85, 0, 0.85]) {
      expect(sightline(x, 2.3, -3.4)).toHaveLength(0);
      expect(sightline(x, 1.85, -3.4)).toHaveLength(0);
    }
  });

  it("keeps the platform name visible through the open doors in both directions", () => {
    const scene = new Scene();
    const tram = createTram(scene, false);
    const signs = scene.getObjectByName("Tram platform signs")!;
    const car = scene.getObjectByName("Tram No. 9")!;
    for (const stop of [4, 7]) {
      tram.summon(stop);
      scene.updateMatrixWorld();
      const seat = car.localToWorld(new Vector3(0, 1.89, -1));
      const side = Math.sign(Math.sin(tram.pose.yaw));
      for (const angle of [1.11, 1.25, 1.4]) {
        const look = new Vector3(side * Math.sin(angle), 0.13, -Math.cos(angle));
        look.applyQuaternion(car.quaternion).normalize();
        const ray = new Raycaster(seat, look, 0, 3);
        ray.params.Line.threshold = 0.005;
        const [hit] = ray.intersectObjects([car, signs]);
        expect(hit?.object.name).toBe(signs.name);
      }
    }
  });

  it("brakes at every platform and follows the rails through both hairpins and the outer loop", () => {
    const route = createRoute();
    route.summon(0);
    let previous = route.advance(0);
    const platforms = [previous.stop];
    let maxSpeed = 0;
    let maxTurn = 0;
    for (let frame = 0; frame < 60 * 140; frame++) {
      const current = route.advance(1 / 60);
      const distance = Math.hypot(current.x - previous.x, current.z - previous.z);
      maxSpeed = Math.max(maxSpeed, distance * 60);
      maxTurn = Math.max(maxTurn, 1 - Math.cos(current.yaw - previous.yaw));
      if (current.doors > 0) expect(distance).toBeLessThan(0.001);
      if (!previous.stopped && current.stopped) {
        expect(current.stop).toBe(previous.nextStop);
        expect(current.x).toBeCloseTo((current.stop % 3 - 1) * 16);
        expect(current.z).toBeCloseTo(Math.floor(current.stop / 3) * 16 - 8);
        platforms.push(current.stop);
        if (current.stop === 0) break;
      }
      previous = current;
    }
    expect(platforms).toEqual([0, 1, 2, 5, 4, 3, 6, 7, 8, 0]);
    expect(maxSpeed).toBeCloseTo(5.2);
    expect(maxTurn).toBeLessThan(0.001);
  });

  it("holds for a passenger without changing the route or interrupting a moving car", () => {
    const tram = createTram(new Scene(), false);
    tram.summon(7);
    expect(tram.pose).toMatchObject({ stop: 7, nextStop: 8, doors: 1, x: 0, z: 24 });
    tram.update(3);
    tram.hold();
    expect(tram.update(2.4).doors).toBe(1);
    expect(tram.update(1)).toMatchObject({ stopped: false, doors: 0 });
    const before = { ...tram.pose };
    tram.hold();
    tram.setNight(true);
    expect(tram.pose).toEqual(before);
    expect(tram.update(0.1).x).toBeGreaterThan(before.x);
  });

  it("aligns the car with the direction of travel and keeps its open doors inside the loading gauge", () => {
    const scene = new Scene();
    const tram = createTram(scene, false);
    const car = scene.getObjectByName("Tram No. 9")!;
    const size = new Box3().setFromObject(car).getSize(new Vector3());
    expect(size.x).toBeCloseTo(7, 1);
    expect(size.y).toBeCloseTo(3.9, 1);
    expect(size.z).toBeCloseTo(2, 1);
    for (const stop of [1, 4, 7]) {
      tram.summon(stop);
      const x = tram.pose.x;
      const forward = new Vector3(0, 0, -1).applyQuaternion(car.quaternion);
      expect(Math.sign(tram.update(4).x - x)).toBe(Math.sign(forward.x));
    }
  });

  it("uses the map clock for seeking, calling, holding and switching modes", () => {
    const tram = createTram(new Scene(), false);
    for (let stop = 0; stop < 9; stop++) {
      tram.summon(stop);
      expect(tram.getTime()).toBe(tramSecondsAt(stop));
      expect(tram.pose.stop).toBe(stop);
      tram.update(3);
      tram.hold();
      expect(tramAt(tram.getTime())).toEqual(tram.pose);
    }
    tram.setTime(2 * tramPeriod + 18.5);
    expect(tram.update(0.25)).toEqual(tramAt(tram.getTime()));
    expect(tram.pose.x).toBeCloseTo(tramAt(18.75).x);
    expect(tram.pose.z).toBeCloseTo(tramAt(18.75).z);
  });

  it("keeps the continuous track on the map island", () => {
    let longest = 0;
    let bound = 0;
    tramTrack.forEach(({ x, z }, i) => {
      const next = tramTrack[(i + 1) % tramTrack.length];
      longest = Math.max(longest, Math.hypot(x - next.x, z - next.z));
      bound = Math.max(bound, Math.abs(x), Math.abs(z));
    });
    expect(longest).toBeLessThan(0.4);
    expect(bound).toBeCloseTo(24);
  });

  it("switches the tram and rails together without a jump or flicker during a map flight", () => {
    const scene = new Scene();
    const tram = createTram(scene, false);
    const visible = () => scene.children.filter((object) => object.visible).map((object) => object.name);
    const near = visible();
    const far = ["Map rails", "Map tram"];
    tram.update(14);
    const pose = { ...tram.pose };
    tram.setMapProgress(0.83);
    expect(visible()).toEqual(near);
    tram.setMapProgress(0.87);
    expect(visible()).toEqual(far);
    tram.setMapProgress(0.82);
    expect(visible()).toEqual(far);
    expect(tram.pose).toEqual(pose);
    tram.update(1);
    tram.setMapProgress(0.75);
    expect(visible()).toEqual(near);
    expect(tram.pose).toEqual(tramAt(15));
  });
});
