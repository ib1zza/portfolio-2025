import { Blob } from "node:buffer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadStl, loadTerrain } from "./stl";
import { readStlGeometry, readTerrainGeometry } from "./stlGeometry";

const face = [-1, 0, 3, 1, 0, 3, -1, 2, 3];

function binary(...faces: number[][]) {
  const buffer = new ArrayBuffer(84 + faces.length * 50);
  const view = new DataView(buffer);
  new Uint8Array(buffer).set(new TextEncoder().encode("solid exporter header"));
  view.setUint32(80, faces.length, true);
  faces.forEach((vertices, index) => {
    const start = 84 + 50 * index;
    view.setFloat32(start + 8, -15, true);
    vertices.forEach((value, i) => view.setFloat32(start + 12 + i * 4, value, true));
  });
  return buffer;
}

describe("binary STL", () => {
  it("uses winding for flat normals, preserving bounds and binary headers starting with solid", async () => {
    const reverse = [...face.slice(0, 3), ...face.slice(6), ...face.slice(3, 6)];
    const mesh = await readStlGeometry(new Blob([binary(face, reverse)]));
    expect(mesh.triangles).toBe(2);
    expect(mesh.min).toEqual([-1, 0, 3]);
    expect(mesh.max).toEqual([1, 2, 3]);
    expect([...mesh.positions]).toEqual([...face, ...reverse]);
    expect([...mesh.normals]).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1]);
  });

  it("keeps degenerate faces finite and rejects a mesh with no surface", async () => {
    const flat = Array(9).fill(0);
    const mesh = await readStlGeometry(new Blob([binary(face, flat)]));
    expect([...mesh.normals.slice(9)]).toEqual(flat);
    await expect(readStlGeometry(new Blob([binary(flat)]))).rejects.toThrow("no triangles");
  });

  it.each([NaN, Infinity, -Infinity, 2e9])("rejects vertex coordinate %s", async (bad) => {
    await expect(readStlGeometry(new Blob([binary([bad, ...face.slice(1)])]))).rejects.toThrow("coordinates");
  });

  it("recognizes ASCII and rejects zero triangles, truncation and trailing bytes", async () => {
    const ascii = new Blob(["solid text\nfacet normal 0 0 1\n" + " ".repeat(100) + "endsolid text"]);
    await expect(readStlGeometry(ascii)).rejects.toThrow("ASCII STL");
    const valid = binary(face);
    for (const bad of [new Blob([binary()]), new Blob([valid.slice(0, -1)]), new Blob([valid, "x"])]) {
      await expect(readStlGeometry(bad)).rejects.toThrow("Invalid STL");
    }
  });

  it("enforces the file size before reading and checks the declared face count", async () => {
    const large = new Blob([new ArrayBuffer(84 + 250_000 * 50 + 1)]);
    const read = vi.spyOn(large, "arrayBuffer");
    await expect(readStlGeometry(large)).rejects.toThrow("250,000");
    expect(read).not.toHaveBeenCalled();
    const header = binary();
    new DataView(header).setUint32(80, 250_001, true);
    await expect(readStlGeometry(new Blob([header]))).rejects.toThrow("250,000");
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("terrain grid", () => {
  const field = new ArrayBuffer(257 * 257 * 2);
  const view = new DataView(field);
  view.setUint16(0, 65535, true);
  view.setUint16(257 * 2, 12345, true);

  it("places the northwest sample, winds the walls outward and caps the slab", async () => {
    const mesh = await readTerrainGeometry(new Blob([field]), 128, 24);
    const base = Math.fround(2.4);
    const peak = Math.fround(26.4);
    const slope = Math.fround(2.4 + 24 * Math.fround(12345 / 65535));
    expect(mesh.triangles).toBe(134144);
    expect(mesh.min).toEqual([0, 0, 0]);
    expect(mesh.max).toEqual([128, 128, peak]);
    expect([...mesh.positions.slice(0, 18)]).toEqual([
      0, 128, peak, 0, 127.5, slope, 0.5, 127.5, base,
      0, 128, peak, 0.5, 127.5, base, 0.5, 128, base,
    ]);
    const perimeter = 2 * 256 * 256 * 9;
    expect([...mesh.positions.slice(perimeter + 18, perimeter + 27)]).toEqual([
      0, 128, 0, 0.5, 128, 0, 64, 64, 0,
    ]);
    expect(mesh.normals[perimeter + 1]).toBe(1);
    expect(mesh.normals[perimeter + 18 + 2]).toBe(-1);
    expect(mesh.normals[perimeter + 27]).toBe(1);
    expect(mesh.normals[perimeter + 54 + 1]).toBe(-1);
    expect(mesh.normals[perimeter + 81]).toBe(-1);
  });

  it("checks dimensions and grid size before decoding", async () => {
    for (const [width, lift] of [[59, 1], [161, 1], [60, 0], [60, 37], [NaN, 1], [100, Infinity]]) {
      await expect(readTerrainGeometry(new Blob([field]), width, lift)).rejects.toThrow("60–160");
    }
    await expect(readTerrainGeometry(new Blob([field.slice(2)]), 100, 28)).rejects.toThrow("grid size");
  });
});

describe("STL worker", () => {
  function stubWorker() {
    const worker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: vi.fn(),
      onerror: vi.fn(),
    };
    vi.stubGlobal("Worker", class { constructor() { return worker; } });
    return worker;
  }

  it("terminates on abort, including during a file read", async () => {
    const worker = stubWorker();
    const controller = new AbortController();
    const file = new Blob();
    const pending = loadStl(file, controller.signal);
    expect(worker.postMessage).toHaveBeenCalledWith({ kind: "stl", file });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    await expect(loadStl(file, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it("sends terrain dimensions with the grid and supports cancellation", async () => {
    const worker = stubWorker();
    const controller = new AbortController();
    const field = new Blob();
    const pending = loadTerrain(field, 90, 12, controller.signal);
    expect(worker.postMessage).toHaveBeenCalledWith({ kind: "terrain", field, width: 90, lift: 12 });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("returns geometry or an error and terminates on either reply", async () => {
    const worker = stubWorker();
    const file = new Blob([binary(face)]);
    const mesh = await readStlGeometry(file);
    const controller = new AbortController();
    const success = loadStl(file, controller.signal);
    worker.onmessage({ data: { mesh } });
    await expect(success).resolves.toBe(mesh);
    const failure = loadStl(file, controller.signal);
    worker.onmessage({ data: { error: "Invalid STL file." } });
    await expect(failure).rejects.toThrow("Invalid STL");
    const crashed = loadStl(file, controller.signal);
    worker.onerror();
    await expect(crashed).rejects.toThrow("Could not read");
    controller.abort();
    expect(worker.terminate).toHaveBeenCalledTimes(3);
  });

  it("posts both geometry buffers as transferables", async () => {
    const scope = { onmessage: vi.fn(), postMessage: vi.fn() };
    vi.stubGlobal("self", scope);
    await import("./stl.worker");
    await scope.onmessage({ data: { kind: "stl", file: new Blob([binary(face)]) } });
    const [{ mesh }, options] = scope.postMessage.mock.calls[0];
    expect(options.transfer[0]).toBe(mesh.positions.buffer);
    expect(options.transfer[1]).toBe(mesh.normals.buffer);
    expect(options.transfer).toHaveLength(2);
    await scope.onmessage({ data: { kind: "terrain", field: new Blob(), width: 60, lift: 1 } });
    expect(scope.postMessage).toHaveBeenLastCalledWith({ error: "Invalid terrain grid size." });
  });
});
