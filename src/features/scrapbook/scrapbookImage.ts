export const SCRAPBOOK_IMAGE_SIZE = 512;
export const MAX_CLIP_EDGE = SCRAPBOOK_IMAGE_SIZE;
export const MAX_SCRAPBOOK_CLIPS = 12;

export const fitSize = (
  width: number,
  height: number,
  maxEdge = SCRAPBOOK_IMAGE_SIZE,
) => {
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

export const rasterizeToClip = async (
  source: HTMLCanvasElement | string,
): Promise<string> => {
  if (
    typeof source !== "string" &&
    source.width === SCRAPBOOK_IMAGE_SIZE &&
    source.height === SCRAPBOOK_IMAGE_SIZE
  ) {
    return source.toDataURL("image/png");
  }

  const canvas = document.createElement("canvas");
  canvas.width = SCRAPBOOK_IMAGE_SIZE;
  canvas.height = SCRAPBOOK_IMAGE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return typeof source === "string" ? source : source.toDataURL("image/png");
  }

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, SCRAPBOOK_IMAGE_SIZE, SCRAPBOOK_IMAGE_SIZE);

  let imageElement: CanvasImageSource;
  let srcWidth: number;
  let srcHeight: number;

  if (typeof source !== "string") {
    imageElement = source;
    srcWidth = source.width;
    srcHeight = source.height;
  } else {
    const image = await loadImage(source);
    imageElement = image;
    srcWidth = image.naturalWidth || image.width;
    srcHeight = image.naturalHeight || image.height;
  }

  const scale = Math.min(
    SCRAPBOOK_IMAGE_SIZE / Math.max(1, srcWidth),
    SCRAPBOOK_IMAGE_SIZE / Math.max(1, srcHeight),
  );
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));
  const x = Math.floor((SCRAPBOOK_IMAGE_SIZE - width) / 2);
  const y = Math.floor((SCRAPBOOK_IMAGE_SIZE - height) / 2);

  ctx.drawImage(imageElement, x, y, width, height);

  const imageData = ctx.getImageData(
    0,
    0,
    SCRAPBOOK_IMAGE_SIZE,
    SCRAPBOOK_IMAGE_SIZE,
  );
  applyOneBit(imageData.data);
  ctx.putImageData(imageData, 0, 0);

  return canvas.toDataURL("image/png");
};


