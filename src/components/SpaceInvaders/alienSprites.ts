const SUPER_SAMPLE = 16;
const COVERAGE = 0.5;

export const isDarkOnWhite = (r: number, g: number, b: number, a: number) => {
  const alpha = a / 255;
  const luma = r * 0.3 + g * 0.59 + b * 0.11;
  return luma * alpha + 255 * (1 - alpha) < 128;
};

export const isMajorityInk = (inkCount: number, sampleCount: number) =>
  sampleCount > 0 && inkCount / sampleCount >= COVERAGE;

const sourceSize = (source: CanvasImageSource) => {
  if (source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width || 1,
      height: source.naturalHeight || source.height || 1,
    };
  }

  if (source instanceof HTMLCanvasElement) {
    return { width: source.width || 1, height: source.height || 1 };
  }

  return { width: 1, height: 1 };
};

const drawContained = (
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
) => {
  const { width: sourceWidth, height: sourceHeight } = sourceSize(source);
  const sourceAspect = sourceWidth / sourceHeight;
  const targetAspect = width / height;
  const drawWidth =
    sourceAspect > targetAspect ? width : height * sourceAspect;
  const drawHeight =
    sourceAspect > targetAspect ? width / sourceAspect : height;

  ctx.drawImage(
    source,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
};

export const rasterizeAlienSprite = (
  source: CanvasImageSource,
  width: number,
  height: number,
) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const destCtx = canvas.getContext("2d");
  if (!destCtx) return canvas;

  const sampleWidth = width * SUPER_SAMPLE;
  const sampleHeight = height * SUPER_SAMPLE;
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = sampleHeight;

  const sampleCtx = sampleCanvas.getContext("2d");
  if (!sampleCtx) return canvas;

  sampleCtx.imageSmoothingEnabled = true;
  sampleCtx.fillStyle = "#ffffff";
  sampleCtx.fillRect(0, 0, sampleWidth, sampleHeight);
  drawContained(sampleCtx, source, sampleWidth, sampleHeight);

  const sampleData = sampleCtx.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const destData = destCtx.createImageData(width, height);
  const block = SUPER_SAMPLE * SUPER_SAMPLE;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let ink = 0;

      for (let sy = 0; sy < SUPER_SAMPLE; sy += 1) {
        for (let sx = 0; sx < SUPER_SAMPLE; sx += 1) {
          const index =
            ((y * SUPER_SAMPLE + sy) * sampleWidth + (x * SUPER_SAMPLE + sx)) * 4;
          if (
            isDarkOnWhite(
              sampleData[index] ?? 255,
              sampleData[index + 1] ?? 255,
              sampleData[index + 2] ?? 255,
              sampleData[index + 3] ?? 255,
            )
          ) {
            ink += 1;
          }
        }
      }

      const destIndex = (y * width + x) * 4;
      destData.data[destIndex] = 0;
      destData.data[destIndex + 1] = 0;
      destData.data[destIndex + 2] = 0;
      destData.data[destIndex + 3] = isMajorityInk(ink, block) ? 255 : 0;
    }
  }

  destCtx.putImageData(destData, 0, 0);
  return canvas;
};
