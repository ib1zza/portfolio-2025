import type { GeometryRequest, StlWorkerResult } from "./stl";
import { readStlGeometry, readTerrainGeometry } from "./stlGeometry";

self.onmessage = async ({ data }: MessageEvent<GeometryRequest>) => {
  try {
    const mesh = data.kind === "stl"
      ? await readStlGeometry(data.file)
      : await readTerrainGeometry(data.field, data.width, data.lift);
    self.postMessage({ mesh } satisfies StlWorkerResult, {
      transfer: [mesh.positions.buffer, mesh.normals.buffer],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the model.";
    self.postMessage({ error: message } satisfies StlWorkerResult);
  }
};
