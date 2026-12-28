import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { edge } from "./scene";
import type { Scenery } from "./scene";
import { brush, choreography, smoothPath, stepInto } from "./timeline";
import { asPlayer, sceneFrames, shoot } from "./render";
import { cat, messenger } from "./players";

const line = [{ x: -40, y: 430 }, { x: 552, y: 430 }];
function blank(): Scenery {
  return { background: new Uint8Array(edge * edge), mask: new Uint8Array(edge * edge), path: line };
}

describe("Walk Cycle", () => {
  it("uses distance along the path and reverses only inside the scene", () => {
    const crossing = choreography(line, messenger, 2);
    expect(crossing[0].x).toBeLessThan(0);
    expect(crossing[crossing.length - 1].x).toBeGreaterThan(edge);
    expect(crossing.every(point => !point.left)).toBe(true);
    const path = smoothPath([{ x: 55, y: 400 }, { x: 105, y: 400 }, { x: 240, y: 400 }]);
    const roundTrip = choreography(path, cat, 2);
    expect(roundTrip[0].x).toBe(55);
    expect(Math.abs(roundTrip[roundTrip.length - 1].x - 55)).toBeLessThan(7);
    expect(roundTrip[Math.floor(roundTrip.length * .8)].left).toBe(true);
    expect(choreography(path.slice(0, 1), cat, 2)).toEqual([]);
  });

  it("still shows every drawing on a four-frame Flipbook when the path spans two thousand pixels", () => {
    const actor = asPlayer(Array.from({ length: 4 }, (_, n) =>
      Array.from({ length: 1024 }, (_, pixel) => pixel === n)))!;
    const walk = choreography([{ x: 16, y: 420 }, { x: 496, y: 420 }, { x: 496, y: 180 }, { x: 257, y: 180 }], actor, 1);
    expect(walk.length).toBe(160);
    expect(new Set(walk.map(p => p.frame))).toEqual(new Set([0, 1, 2, 3]));
  });

  it("contains twelve distinct poses per actor and rejects a blank Flipbook", () => {
    for (const actor of [cat, messenger]) {
      expect(new Set(actor.frames.map(frame => frame.join(""))).size).toBe(12);
      expect(actor.frames.every(frame => frame.length === 1024)).toBe(true);
    }
    const frame = new Array(1024).fill(false);
    expect(asPlayer([frame])).toBeNull();
    frame[0] = true;
    const player = asPlayer([frame])!;
    expect(player.frames[0].slice(0, 2)).toEqual(new Uint8Array([1, 2]));
    expect(player.frames[0][31]).toBe(0);
  });

  it("paints a continuous foreground stroke with clean edges and cuts a hole", () => {
    const image = blank();
    brush(image.mask, { x: 511, y: 250 }, { x: 511, y: 500 }, 6, true);
    for (let y = 250; y <= 500; y++) expect(image.mask[y * edge + 511]).toBe(1);
    expect(image.mask[260 * edge]).toBe(0);
    brush(image.mask, { x: 510, y: 300 }, { x: 510, y: 300 }, 3, false);
    expect(image.mask[300 * edge + 511]).toBe(0);
    expect(image.mask[310 * edge + 511]).toBe(1);
  });

  it("does not paint the actor through the foreground or over the opposite edge", () => {
    const view = blank();
    view.mask.fill(1);
    const pixels = new Uint8ClampedArray(edge * edge * 4).fill(255);
    const pose = { x: 0, y: 420, left: true, frame: 2 };
    stepInto(pixels, view, messenger, pose, 2);
    expect(pixels.every(n => n === 255)).toBe(true);
    view.mask.fill(0);
    stepInto(pixels, view, messenger, pose, 2);
    expect(pixels.some(n => !n)).toBe(true);
    expect(pixels.every((n, i) => (i >> 2) % edge < 32 || n === 255)).toBe(true);
  });

  it("encodes the same pixels as the preview, including held frames and background restoration", async () => {
    const poses = choreography(line, cat, 2);
    const plan = { poses: [poses[0], poses[0], poses[22], poses[23], poses[50], poses[0]],
      scenery: blank(), river: false, actor: cat, size: 2 };
    const blob = await shoot(plan, 70, new AbortController().signal, () => {});
    const image = sharp(Buffer.from(await blob.arrayBuffer()), { animated: true });
    const data = await image.metadata();
    expect(data.pages).toBe(6);
    expect(data.delay).toEqual([70, 70, 70, 70, 70, 70]);
    const render = sceneFrames(plan);
    const decoded = await image.ensureAlpha().raw().toBuffer();
    const expected = Buffer.concat(plan.poses.map((_, i) => Buffer.from(render(i))));
    expect(decoded.equals(expected)).toBe(true);
  });

  it("can stop a long export before creating any file", async () => {
    const jobs = new AbortController();
    jobs.abort();
    await expect(shoot({ poses: choreography(line, cat, 2), scenery: blank(), river: false,
      actor: cat, size: 2 }, 70, jobs.signal, () => {})).rejects.toMatchObject({ name: "AbortError" });
  });
});
