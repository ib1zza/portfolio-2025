import { oneBitPng } from "../../PrintLab/oneBitPng";

function isBlackAndWhite({ data }: ImageData) {
  for (let i = 0; i < data.length; i += 4) {
    const red = data[i];
    if (
      (red !== 0 && red !== 255) ||
      data[i + 1] !== red ||
      data[i + 2] !== red ||
      data[i + 3] !== 255
    ) return false;
  }
  return true;
}

export async function portablePNG(image: HTMLImageElement | HTMLCanvasElement): Promise<string> {
  let canvas: HTMLCanvasElement;
  if ("naturalWidth" in image) {
    canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Cannot read the picture on this device.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  } else {
    canvas = image;
  }

  if (typeof CompressionStream === "function" && typeof Blob.prototype.stream === "function") {
    const pixels = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height);
    if (pixels && isBlackAndWhite(pixels)) {
      const png = await oneBitPng(pixels);
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(png);
      });
    }
  }
  return canvas.toDataURL("image/png");
}
