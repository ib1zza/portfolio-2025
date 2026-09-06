export const MAX_CLIP_EDGE = 256;
export const MAX_SCRAPBOOK_CLIPS = 12;

export const fitSize = (width: number, height: number, maxEdge = MAX_CLIP_EDGE) => {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const scale = Math.min(1, maxEdge / Math.max(safeWidth, safeHeight));

  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
  };
};

export const applyOneBit = (data: Uint8ClampedArray) => {
  for (let index = 0; index < data.length; index += 4) {
    const luminance =
      data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    const value = luminance >= 128 ? 255 : 0;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
    data[index + 3] = 255;
  }
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load scrapbook image"));
    image.src = src;
  });

const drawOneBit = (
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
) => {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  applyOneBit(imageData.data);
  ctx.putImageData(imageData, 0, 0);
};

export const rasterizeToClip = async (
  source: HTMLCanvasElement | string,
): Promise<string> => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return typeof source === "string" ? source : source.toDataURL("image/png");
  }

  if (typeof source !== "string") {
    const size = fitSize(source.width, source.height);
    canvas.width = size.width;
    canvas.height = size.height;
    drawOneBit(ctx, source, size.width, size.height);
    return canvas.toDataURL("image/png");
  }

  const image = await loadImage(source);
  const size = fitSize(image.naturalWidth || image.width, image.naturalHeight || image.height);
  canvas.width = size.width;
  canvas.height = size.height;
  drawOneBit(ctx, image, size.width, size.height);
  return canvas.toDataURL("image/png");
};
