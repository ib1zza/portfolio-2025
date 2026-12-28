import { PerspectiveCamera, Scene, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { afterEach, expect, test, vi } from "vitest";
import { createProjection } from "./projection";
import { createCinema } from "./world/cinema";

const filmImport = vi.hoisted(() => vi.fn());
vi.mock("./world/films", () => {
  filmImport();
  return {
    createFilmReel: () => ({ canvas: document.createElement("canvas"), render: () => true, dispose: vi.fn() }),
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const c = {
    fillRect: vi.fn(), fillText: vi.fn(), beginPath: vi.fn(), lineTo: vi.fn(), arc: vi.fn(), fill: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(c as unknown as CanvasRenderingContext2D);
  const frames = [Array(1024).fill(false), Array(1024).fill(false)];
  frames[0][0] = true;
  frames[1][1023] = true;
  const show = { frames, fps: 5, editorId: "bitmap" };
  return { c, show };
}

test("the 2D screen scales 32 pixels to 288 without smoothing and skips identical frame indices", async () => {
  const { c, show } = setup();
  const projector = createProjection(vi.fn());
  expect(projector.canvas).toMatchObject({ width: 512, height: 288 });
  expect(projector.render(show, 7)).toBe(true);
  expect(c.fillRect).toHaveBeenCalledWith(112, 0, 288, 288);
  expect(c.fillRect).toHaveBeenLastCalledWith(112, 0, 9, 9);
  c.fillRect.mockClear();
  expect(projector.render(show, 7.19)).toBe(false);
  expect(c.fillRect).not.toHaveBeenCalled();
  expect(projector.render(show, 7.2)).toBe(true);
  expect(c.fillRect).toHaveBeenLastCalledWith(391, 279, 9, 9);
  expect(projector.render(show, 7.4)).toBe(true);
  expect(c.fillRect).toHaveBeenLastCalledWith(112, 0, 9, 9);
  const repeat = { ...show, fps: 10 };
  expect(projector.render(repeat, 7.41)).toBe(true);
  expect(projector.render(repeat, 7.51)).toBe(true);
  expect(c.fillRect).toHaveBeenLastCalledWith(391, 279, 9, 9);
  await vi.dynamicImportSettled();
  expect(filmImport).not.toHaveBeenCalled();
  projector.dispose();
});

test("the physical screen only uploads frame changes and switches both textures back to project cinema", async () => {
  const { c, show } = setup();
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const cinema = createCinema(scene, vi.fn(), true);
  const [marquee, film] = (scene.children[0] as Group).children as Mesh[];
  const face = (marquee.material as MeshBasicMaterial).map!;
  const texture = (film.material as MeshBasicMaterial).map!;
  const label = face.version;
  cinema.frame(show, 0, camera, .8);
  expect(c.fillText).toHaveBeenCalledWith("F L I P B O O K", 440, 565);
  const version = texture.version;
  cinema.frame(show, .1, camera, .5);
  expect(texture.version).toBe(version);
  cinema.frame(show, .2, camera, 0);
  expect(texture.version).toBe(version + 1);
  expect(face.version).toBe(label);
  cinema.frame("simplex", .3, camera, 0);
  expect(face.version).toBe(label + 1);
  expect(c.fillText).toHaveBeenCalledWith("P R O J E C T   C I N E M A", 440, 565);
  await vi.dynamicImportSettled();
  expect(filmImport).toHaveBeenCalledOnce();
  cinema.frame(show, .4, camera, 0);
  expect(c.fillRect).toHaveBeenLastCalledWith(112, 0, 9, 9);
  expect(face.version).toBe(label + 2);
  cinema.dispose();
  expect(scene.children).toHaveLength(0);
});
