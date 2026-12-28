export interface StlMesh {
  positions: Float32Array;
  normals: Float32Array;
  min: [number, number, number];
  max: [number, number, number];
  triangles: number;
}

export type StlWorkerResult = { mesh: StlMesh } | { error: string };
export type GeometryRequest =
  | { kind: "stl"; file: Blob }
  | { kind: "terrain"; field: Blob; width: number; lift: number };

export function loadStl(file: Blob, signal: AbortSignal): Promise<StlMesh> {
  return loadGeometry({ kind: "stl", file }, signal);
}

export function loadTerrain(field: Blob, width: number, lift: number, signal: AbortSignal): Promise<StlMesh> {
  return loadGeometry({ kind: "terrain", field, width, lift }, signal);
}

function loadGeometry(request: GeometryRequest, signal: AbortSignal): Promise<StlMesh> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./stl.worker.ts", import.meta.url), { type: "module" });

    function close() {
      signal.removeEventListener("abort", abort);
      worker.terminate();
    }

    function abort() {
      close();
      reject(signal.reason);
    }

    function fail() {
      close();
      reject(new Error("Could not read the model. Try opening it again."));
    }

    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<StlWorkerResult>) => {
      close();
      if ("mesh" in data) resolve(data.mesh);
      else reject(new Error(data.error));
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    try {
      worker.postMessage(request);
    } catch {
      fail();
    }
  });
}
