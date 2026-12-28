import { Mesh, type CanvasTexture, type MeshBasicMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ScrapbookClip } from "../../../features/scrapbook/useScrapbook";
import { shopWindows } from "../shopWindows";
import { printTile } from "./buildingsArt";
import { printedPanel } from "./buildingsMesh";
import { blocks } from "./motorBounds";

// Keep ink coverage through texture filtering. Invert inkPass's smoothstep and
// square root here so only its screen-space Bayer pass quantizes the print.
const printTones = Uint8ClampedArray.from({ length: 256 }, (_, shade) => {
  const ramp = .5 - Math.sin(Math.asin(1 - 2 * shade / 255) / 3);
  const linear = (.29 + .46 * ramp) ** 2;
  return 255 * (1.055 * linear ** (1 / 2.4) - .055);
});

function paintPrint(c: CanvasRenderingContext2D, image: HTMLImageElement, index: number) {
  const [x, y, size] = printTile(index);
  const margin = Math.round(size / 21);
  const scale = (size - 2 * margin) / Math.max(image.naturalWidth, image.naturalHeight);
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  c.fillStyle = "#000";
  c.fillRect(x - 2, y - 2, size + 4, size + 4);
  c.fillStyle = "#fff";
  c.fillRect(x + 5, y + 5, size - 10, size - 10);
  const left = x + Math.floor((size - w) / 2);
  const top = y + Math.floor((size - h) / 2);
  c.imageSmoothingQuality = "high";
  c.drawImage(image, left, top, w, h);
  const pixels = c.getImageData(left, top, w, h);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const shade = Math.round(.299 * data[i] + .587 * data[i + 1] + .114 * data[i + 2]);
    data[i] = data[i + 1] = data[i + 2] = printTones[shade];
  }
  c.putImageData(pixels, left, top);
}

export function createStreetExhibition(
  street: Object3D,
  world: Object3D | null,
  signs: MeshBasicMaterial,
  atlas: CanvasTexture,
  wake: () => void,
) {
  const panels = shopWindows.map(([stop, x, y, z, size], index) => {
    const block = blocks[stop];
    return printedPanel(printTile(index), size, size).translate(block.x + x, y, block.z + z);
  });
  const front = new Mesh(mergeGeometries(panels), signs);
  front.name = "Scrapbook shop windows";
  front.visible = false;
  street.add(front);
  for (const panel of panels) panel.dispose();

  const cabin = new Mesh(printedPanel(printTile(0), .31, .31), signs);
  cabin.name = "Scrapbook tram print";
  cabin.position.set(.43, 1.68, -1.535);
  cabin.visible = false;
  world?.getObjectByName("Tram destination")?.add(cabin);

  let pending: HTMLImageElement[] = [];
  function cancel() {
    for (const image of pending) {
      image.onload = image.onerror = null;
      image.removeAttribute("src");
    }
    pending = [];
  }
  function dispose() {
    atlas.removeEventListener("dispose", dispose);
    cancel();
    cabin.removeFromParent();
    cabin.geometry.dispose();
  }
  atlas.addEventListener("dispose", dispose);

  return function setPictures(
    pictures: readonly ScrapbookClip[] = [],
    onPrints?: (source: readonly ScrapbookClip[], prints: ScrapbookClip[]) => void,
  ) {
    cancel();
    if (front.visible) {
      front.visible = cabin.visible = false;
      wake();
    }
    const sources = pictures
      .filter(({ dataUrl }) => /^data:image\/(png|jpeg|webp);base64,/i.test(dataUrl))
      .slice(0, shopWindows.length);
    if (!sources.length) {
      onPrints?.(pictures, []);
      return;
    }
    const batch = sources.map(() => new Image());
    const ready: boolean[] = [];
    pending = batch;
    let remaining = batch.length;
    function finish() {
      if (pending !== batch || --remaining) return;
      pending = [];
      const loaded = batch.filter((_, i) => ready[i]);
      onPrints?.(pictures, sources.filter((_, i) => ready[i]));
      if (!loaded.length) return;
      const c = atlas.image.getContext("2d")!;
      // Small collections still reach Print Lab, Scrapbook and the starting stop.
      const count = Math.max(3, loaded.length);
      for (let i = 0; i < count; i++) paintPrint(c, loaded[i % loaded.length], i);
      front.geometry.setDrawRange(0, count * 6);
      front.visible = cabin.visible = true;
      atlas.needsUpdate = true;
      wake();
    }
    batch.forEach((image, i) => {
      image.onload = () => {
        ready[i] = Boolean(image.naturalWidth && image.naturalHeight);
        finish();
      };
      image.onerror = finish;
      image.src = sources[i].dataUrl;
    });
  };
}
