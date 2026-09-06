import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import config from "../svgo.config.mjs";

let optimize;

try {
  ({ optimize } = await import("svgo"));
} catch {
  throw new Error(
    "SVGO is not installed. Stop the Vite dev server, then run: yarn add -D svgo",
  );
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TARGETS = ["src/assets", "public/icons", "public/cursors"];

const walkSvgFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkSvgFiles(fullPath)));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".svg")) {
      files.push(fullPath);
    }
  }

  return files;
};

const formatBytes = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

const run = async () => {
  const files = (
    await Promise.all(TARGETS.map((target) => walkSvgFiles(path.join(ROOT, target))))
  ).flat();

  let beforeTotal = 0;
  let afterTotal = 0;
  let processed = 0;
  let skipped = 0;

  for (const file of files) {
    const input = await readFile(file, "utf8");
    // PNG-in-SVG cursors: leave the embedded raster and its pattern transform alone.
    if (/<image[\s>]|data:image/i.test(input)) {
      skipped += 1;
      continue;
    }
    const { data } = optimize(input, { ...config, path: file });
    beforeTotal += Buffer.byteLength(input);
    afterTotal += Buffer.byteLength(data);
    processed += 1;
    if (data !== input) {
      await writeFile(file, data, "utf8");
    }
  }

  const saved = beforeTotal - afterTotal;
  console.log(
    `Optimized ${processed} SVGs: ${formatBytes(beforeTotal)} → ${formatBytes(afterTotal)} (${formatBytes(saved)} saved${skipped ? `, ${skipped} raster wrappers skipped` : ""})`,
  );
};

await run();
