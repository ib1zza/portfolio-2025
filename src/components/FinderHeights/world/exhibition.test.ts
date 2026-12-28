import { Group, Mesh, type MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addBuildings } from "./buildings";
import { atlasSize, faces, printTile, tiles, type Tile } from "./buildingsArt";
import { createMotor } from "./motor";
import { createTram } from "./tram";
import { shopWindows } from "../shopWindows";
import { blocks } from "./motorBounds";
import { framePrint, printPose } from "./printView";

const clip = (id: string) => ({
  id, createdAt: 0, name: id, dataUrl: "data:image/png;base64," + id,
});

function setup() {
  const images: HTMLImageElement[] = [];
  const drawImage = vi.fn();
  const putImageData = vi.fn();
  const pen = {
    drawImage, putImageData,
    getImageData: () => ({
      data: new Uint8ClampedArray([0, 64, 128, 192, 230, 255].flatMap((v) => [v, v, v, 255])),
    }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy(pen, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) as unknown as CanvasRenderingContext2D,
  );
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal("Image", class {
    naturalWidth = 512;
    naturalHeight = 256;
    removeAttribute = vi.fn();
    constructor() { images.push(this as unknown as HTMLImageElement); }
  });
  const scene = new Scene();
  const island = new Group();
  const tram = createTram(scene, false);
  scene.add(island);
  const wake = vi.fn();
  const update = addBuildings(island, false, wake);
  const front = scene.getObjectByName("Scrapbook shop windows") as Mesh;
  const cabin = scene.getObjectByName("Scrapbook tram print") as Mesh;
  const atlas = (front.material as MeshBasicMaterial).map!;
  return { scene, tram, update, wake, front, cabin, atlas, images, drawImage, putImageData };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Scrapbook prints in Finder Heights", () => {
  it("frames all twelve real panels and returns to a walkable spot at the same stop", () => {
    const { update, front, images, scene, tram } = setup();
    const clips = shopWindows.map((_, i) => clip(String(i)));
    const onPrints = vi.fn();
    update.setPictures(clips, onPrints);
    for (const image of images.reverse()) image.onload?.(new Event("load"));
    expect(onPrints).toHaveBeenCalledWith(clips, clips);
    const input = { forward: 0, right: 0, turn: 0, lookX: 0, lookY: 0, sprint: false };
    const camera = new PerspectiveCamera(88, 1, .045, 178);
    const motor = createMotor(4, false, false);
    shopWindows.forEach(([stop, x, height, z, size], i) => {
      tram.summon(stop);
      scene.updateMatrixWorld();
      const pose = printPose(i);
      motor.restore(pose);
      motor.update(0, input, tram, camera);
      expect(motor.stop).toBe(stop);
      expect(motor.save()).toEqual(pose);
      const center = new Vector3(blocks[stop].x + x, height, blocks[stop].z + z);
      for (const aspect of [347 / 540, 277 / 138, 944 / 496]) {
        camera.aspect = aspect;
        framePrint(camera, i);
        const ray = new Raycaster(camera.position, camera.getWorldDirection(new Vector3()), camera.near, camera.far);
        const hit = ray.intersectObject(front)[0];
        expect(hit.point.distanceTo(center)).toBeLessThan(.001);
        expect(Math.floor(hit.faceIndex! / 2)).toBe(i);
        const corner = center.clone().add(new Vector3(size / 2, size / 2, 0)).project(camera);
        expect(Math.max(corner.x, corner.y)).toBeCloseTo(.78);
        expect(Math.abs(corner.z)).toBeLessThan(1);
      }
    });
  });

  it("preserves dark hatching and pale dots until the final one-bit shader", () => {
    const { update, images, putImageData } = setup();
    update.setPictures([clip("dither")]);
    images[0].onload?.(new Event("load"));
    const { data } = putImageData.mock.calls[0][0] as ImageData;
    const coverage = Array.from(data.filter((_, i) => i % 4 === 0), (tone) => {
      const linear = ((tone / 255 + .055) / 1.055) ** 2.4;
      const t = Math.max(0, Math.min(1, (Math.sqrt(linear) - .29) / .46));
      return Math.round(16 * t * t * (3 - 2 * t));
    });
    expect(coverage).toEqual([0, 4, 8, 12, 14, 16]);
  });

  it("keeps all 12 one-bit plates clear of the original atlas artwork", () => {
    const artwork: Tile[] = [faces.hatch];
    for (let i = 0; i < 9; i++) {
      const { sign, poster, display, door, panes, number } = tiles(i);
      artwork.push(sign, poster, display, door, panes, number);
    }
    for (let i = 0; i < 12; i++) {
      const [x, y, w, h] = printTile(i);
      expect(Math.min(x, y, atlasSize - x - w, atlasSize - y - h)).toBeGreaterThanOrEqual(2);
      for (const [a, b, u, v] of artwork) {
        expect(Math.max(a - x - w, b - y - h, x - a - u, y - b - v)).toBeGreaterThanOrEqual(4);
      }
      artwork.push(printTile(i));
    }
  });

  it("loads only local rasters in tray order and restores the original windows when cleared", () => {
    const { update, front, cabin, atlas, images, drawImage, wake } = setup();
    const version = atlas.version;
    expect(front.visible || cabin.visible).toBe(false);
    update.setPictures([clip("a"), { ...clip("url"), dataUrl: "https://example.com/image.png" }, clip("b")]);
    expect(images).toHaveLength(2);
    images[1].onload?.(new Event("load"));
    expect(wake).not.toHaveBeenCalled();
    images[0].onload?.(new Event("load"));
    expect(drawImage.mock.calls.map(([image]) => image.src)).toEqual([clip("a").dataUrl, clip("b").dataUrl, clip("a").dataUrl]);
    expect(drawImage.mock.calls[0][3]).toBe(2 * drawImage.mock.calls[0][4]);
    expect(front.visible && cabin.visible).toBe(true);
    expect(front.material).toBe(cabin.material);
    expect(front.geometry.drawRange.count).toBe(18);
    for (let i = 0; i < 30; i++) update(i / 60, -1);
    expect(atlas.version).toBe(version + 1);
    expect(wake).toHaveBeenCalledOnce();
    update.setPictures([]);
    expect(front.visible || cabin.visible).toBe(false);
    expect(wake).toHaveBeenCalledTimes(2);
  });

  it("skips a damaged picture without replacing a working print or blocking the batch", () => {
    const { update, front, images, drawImage } = setup();
    const onPrints = vi.fn();
    const source = [clip("broken"), clip("working")];
    update.setPictures(source, onPrints);
    images[1].onload?.(new Event("load"));
    images[0].onerror?.(new Event("error"));
    expect(drawImage.mock.calls[0][0]).toBe(images[1]);
    expect(onPrints).toHaveBeenCalledWith(source, [clip("working")]);
    expect(front.visible).toBe(true);
    update.setPictures([clip("broken")]);
    images[2].onerror?.(new Event("error"));
    expect(front.visible).toBe(false);
  });

  it("discards stale completions after reselection and atlas disposal", () => {
    const { update, front, atlas, images, drawImage, scene } = setup();
    update.setPictures([clip("old")]);
    const stale = images[0].onload!;
    update.setPictures([clip("new")]);
    stale.call(images[0], new Event("load"));
    expect(front.visible).toBe(false);
    const late = images[1].onload!;
    atlas.dispose();
    late.call(images[1], new Event("load"));
    expect(scene.getObjectByName("Scrapbook tram print")).toBeUndefined();
    expect(drawImage).not.toHaveBeenCalled();
  });

  it("puts the first print in view from Walk and Tram while keeping the route and project visible", () => {
    const { update, front, cabin, images, scene, tram } = setup();
    update.setPictures([clip("first")]);
    images[0].onload?.(new Event("load"));
    const camera = new PerspectiveCamera(88, 1.5, .045, 178);
    const input = { forward: 0, right: 0, turn: 0, lookX: 0, lookY: 0, sprint: false };
    tram.summon(3);
    scene.updateMatrixWorld();
    function inspect(riding: boolean, gallery: boolean, point: Vector3) {
      const motor = createMotor(3, riding, true);
      motor.update(0, input, tram, camera, gallery);
      camera.updateMatrixWorld();
      const { x, y } = point.clone().project(camera);
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1);
      const ray = new Raycaster(camera.position, point.clone().sub(camera.position).normalize(), 0, point.distanceTo(camera.position) + .01);
      ray.params.Line.threshold = .005;
      return ray.intersectObjects([front.parent!, scene.getObjectByName("Tram No. 9")!])[0]?.object;
    }
    const car = scene.getObjectByName("Tram No. 9")!;
    expect(inspect(false, false, new Vector3(-16 + 2.63, 2.37, 3.34))).toBe(front);
    expect(inspect(true, false, cabin.getWorldPosition(new Vector3()))).toBe(cabin);
    expect(inspect(true, false, car.localToWorld(new Vector3(0, 2.22, -1.86)))?.name).toBe("Tram destination");
    expect(inspect(true, true, new Vector3(-16 + .875, 1.74, 8 - 1.95))).toBeUndefined();
  });
});
