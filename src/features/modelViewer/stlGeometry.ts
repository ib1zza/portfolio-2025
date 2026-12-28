import type { StlMesh } from "./stl";

const HEADER_BYTES = 84;
const FACET_BYTES = 50;
const MAX_TRIANGLES = 250_000;
const MAX_COORDINATE = 1_000_000_000;
const SIZE_ERROR = "Choose a binary STL with up to 250,000 triangles.";

export async function readStlGeometry(file: Blob): Promise<StlMesh> {
  if (file.size > HEADER_BYTES + FACET_BYTES * MAX_TRIANGLES) throw new Error(SIZE_ERROR);
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const triangles = buffer.byteLength < HEADER_BYTES ? 0 : view.getUint32(80, true);

  if (!triangles || buffer.byteLength !== HEADER_BYTES + FACET_BYTES * triangles) {
    // A binary STL can also start with "solid". Only check for text after the size check.
    const prefix = new Uint8Array(buffer, 0, Math.min(256, buffer.byteLength));
    const text = new TextDecoder().decode(prefix);
    if (/^\s*solid\b/i.test(text) && !text.includes("\0")) {
      throw new Error("This is an ASCII STL. Export the model as a binary STL.");
    }
    if (triangles > MAX_TRIANGLES) throw new Error(SIZE_ERROR);
    throw new Error("Invalid STL file. Export the model again as a binary STL.");
  }

  const positions = new Float32Array(triangles * 9);
  for (let face = 0; face < triangles; face++) {
    const vertexOffset = HEADER_BYTES + face * FACET_BYTES + 12;
    for (let i = 0; i < 9; i++) {
      positions[face * 9 + i] = view.getFloat32(vertexOffset + i * 4, true);
    }
  }
  return meshFromPositions(positions);
}

const CELLS = 256;
const SAMPLES = CELLS + 1;
const BASE_MM = 2.4;

export async function readTerrainGeometry(field: Blob, width: number, lift: number): Promise<StlMesh> {
  if (field.size !== SAMPLES * SAMPLES * 2) throw new Error("Invalid terrain grid size.");
  if (!Number.isFinite(width) || width < 60 || width > 160 ||
      !Number.isFinite(lift) || lift < 1 || lift > 36) {
    throw new Error("Choose a width of 60–160 mm and a lift of 1–36 mm.");
  }

  const grid = new DataView(await field.arrayBuffer());
  const triangles = 2 * CELLS * CELLS + 3 * 4 * CELLS;
  const positions = new Float32Array(triangles * 9);
  let offset = 0;

  function vertex(col: number, row: number, floor = false) {
    positions[offset++] = width * col / CELLS;
    positions[offset++] = width * (CELLS - row) / CELLS;
    // The Work Index exporter rounds the normalized elevation before scaling it.
    positions[offset++] = floor ? 0 : BASE_MM + lift * Math.fround(grid.getUint16(2 * (row * SAMPLES + col), true) / 65535);
  }

  for (let row = 0; row < CELLS; row++) {
    for (let col = 0; col < CELLS; col++) {
      vertex(col, row);
      vertex(col, row + 1);
      vertex(col + 1, row + 1);
      vertex(col, row);
      vertex(col + 1, row + 1);
      vertex(col + 1, row);
    }
  }

  function wall(ax: number, ay: number, bx: number, by: number) {
    vertex(ax, ay);
    vertex(bx, by);
    vertex(bx, by, true);

    vertex(ax, ay);
    vertex(bx, by, true);
    vertex(ax, ay, true);

    vertex(ax, ay, true);
    vertex(bx, by, true);
    vertex(CELLS / 2, CELLS / 2, true);
  }

  for (let i = 0; i < CELLS; i++) {
    wall(i, 0, i + 1, 0);
    wall(CELLS, i, CELLS, i + 1);
    wall(i + 1, CELLS, i, CELLS);
    wall(0, i + 1, 0, i);
  }
  return meshFromPositions(positions);
}

function meshFromPositions(positions: Float32Array): StlMesh {
  const triangles = positions.length / 9;
  const normals = new Float32Array(positions.length);
  const min: StlMesh["min"] = [Infinity, Infinity, Infinity];
  const max: StlMesh["max"] = [-Infinity, -Infinity, -Infinity];
  let hasSurface = false;

  for (let face = 0; face < triangles; face++) {
    const first = face * 9;
    for (let i = 0; i < 9; i++) {
      const value = positions[first + i];
      if (!Number.isFinite(value) || Math.abs(value) > MAX_COORDINATE) {
        throw new Error("The STL contains invalid vertex coordinates.");
      }
      const axis = i % 3;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }

    const abX = positions[first + 3] - positions[first];
    const abY = positions[first + 4] - positions[first + 1];
    const abZ = positions[first + 5] - positions[first + 2];
    const acX = positions[first + 6] - positions[first];
    const acY = positions[first + 7] - positions[first + 1];
    const acZ = positions[first + 8] - positions[first + 2];
    const nx = abY * acZ - abZ * acY;
    const ny = abZ * acX - abX * acZ;
    const nz = abX * acY - abY * acX;
    const length = Math.hypot(nx, ny, nz);
    if (length === 0) continue;
    hasSurface = true;
    for (let i = first; i < first + 9; i += 3) {
      normals[i] = nx / length;
      normals[i + 1] = ny / length;
      normals[i + 2] = nz / length;
    }
  }
  if (!hasSurface) throw new Error("The STL has no triangles with a visible surface.");
  return { positions, normals, min, max, triangles };
}
