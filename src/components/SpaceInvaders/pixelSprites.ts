export const createSpriteCanvas = (sprite: string[]) => {
  const height = sprite.length;
  const width = sprite.reduce((max, row) => Math.max(max, row.length), 0);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#000000";

  for (let y = 0; y < height; y += 1) {
    const row = sprite[y] ?? "";
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === "#") {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  return canvas;
};
