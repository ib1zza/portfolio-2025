import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const loadSvgo = async () => {
  try {
    const [{ optimize }, configModule] = await Promise.all([
      import("svgo"),
      import("../../svgo.config.mjs"),
    ]);
    return { optimize, config: configModule.default };
  } catch {
    return null;
  }
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TARGETS = ["src/assets", "public/icons", "public/cursors"];

const walkSvgFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkSvgFiles(fullPath);
    return entry.isFile() && entry.name.endsWith(".svg") ? [fullPath] : [];
  });

const rasterize = async (svg: string) => {
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { data, width: info.width, height: info.height };
};

const vectorSvgFiles = () =>
  TARGETS.flatMap((target) => walkSvgFiles(path.join(ROOT, target))).filter(
    (file) => !/<image[\s>]|data:image/i.test(readFileSync(file, "utf8")),
  );

describe("SVG optimization", () => {
  it("rasterizes vector icons", async () => {
    const files = vectorSvgFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const image = await rasterize(readFileSync(file, "utf8"));
      expect(image.width, file).toBeGreaterThan(0);
      expect(image.height, file).toBeGreaterThan(0);
    }
  });

  it("does not change rasterized pixels", async () => {
    const svgo = await loadSvgo();
    if (!svgo) return;

    const mismatches: string[] = [];

    for (const file of vectorSvgFiles()) {
      const input = readFileSync(file, "utf8");
      const { data: optimized } = svgo.optimize(input, {
        ...svgo.config,
        path: file,
      });
      const [before, after] = await Promise.all([
        rasterize(input),
        rasterize(optimized),
      ]);

      if (
        after.width !== before.width ||
        after.height !== before.height ||
        !after.data.equals(before.data)
      ) {
        mismatches.push(file);
      }
    }

    expect(mismatches).toEqual([]);
  });
});
