import { portfolio } from "../../../data/portfolio";
import { getAssetPath } from "../../../utils/assets";
import { filmArt, type Scene } from "./filmsArt";
import { clinic, fashion, printer } from "./filmsCommercial";
import { chat, kanban, macintosh } from "./filmsDesktop";

interface Film {
  paint: Scene;
  file: string;
  crop: [x: number, y: number, w: number, h: number];
}

const films: Record<string, Film> = {
  "portfolio-2025": { paint: macintosh, file: "fullsize-mac.webp", crop: [0, 0, 3456, 2234] },
  "3d-outlet": { paint: printer, file: "index.webp", crop: [392, 118, 112, 99] },
  simplex: { paint: clinic, file: "services.webp", crop: [70, 185, 570, 570] },
  silkworm: { paint: fashion, file: "catalog.webp", crop: [0, 449, 3456, 1560] },
  "realtime-chat": { paint: chat, file: "preview.webp", crop: [308, 180, 360, 202] },
  kanban: { paint: kanban, file: "preview.webp", crop: [596, 780, 80, 68] },
};

// A fixed phase per 4×4 tile breaks up moiré when the facade shrinks in perspective.
function makeHalftone(width: number, height: number) {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const thresholds = new Uint8Array(width * height);
  let seed = 123456;
  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      for (let i = 0; i < 16; i++) {
        const index = (y + (i >> 2)) * width + x + (i & 3);
        thresholds[index] = 8 + bayer[i ^ (seed & 15)] * 16;
      }
    }
  }
  return thresholds;
}

function expose(c: CanvasRenderingContext2D, thresholds: Uint8Array) {
  const { width, height } = c.canvas;
  const frame = c.getImageData(0, 0, width, height);
  const pixels = frame.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const luma = (pixels[i] * 3 + pixels[i + 1] * 6 + pixels[i + 2]) / 10;
    const tone = luma > thresholds[i >> 2] ? 255 : 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = tone;
  }
  c.putImageData(frame, 0, 0);
}

export function createFilmReel(onInvalidate: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const c = canvas.getContext("2d", { alpha: false, willReadFrequently: true })!;
  const art = filmArt(c);
  const thresholds = makeHalftone(canvas.width, canvas.height);
  const crops = new Map<string, HTMLCanvasElement>();
  let loading: HTMLImageElement | undefined;
  let active = "";
  let frame = -1;
  let disposed = false;

  function select(id: string, film: Film) {
    active = id;
    frame = -1;
    if (loading) loading.onload = null;
    loading = undefined;
    if (crops.has(id)) return;
    const project = portfolio.projects.find((item) => item.id === id);
    const shot = project?.images.find(({ src }) => src.endsWith("/" + film.file));
    if (!shot) return;
    const image = new Image();
    loading = image;
    image.decoding = "async";
    image.onload = () => {
      const [, , w, h] = film.crop;
      const crop = document.createElement("canvas");
      crop.width = Math.min(640, w);
      crop.height = Math.round((h * crop.width) / w);
      const photo = crop.getContext("2d")!;
      photo.imageSmoothingQuality = "high";
      photo.drawImage(image, ...film.crop, 0, 0, crop.width, crop.height);
      crops.set(id, crop);
      loading = undefined;
      frame = -1;
      onInvalidate();
    };
    image.src = getAssetPath(shot.src);
  }

  return {
    canvas,
    render(projectId: string, seconds: number) {
      if (disposed || !Object.hasOwn(films, projectId)) return false;
      const film = films[projectId];
      if (active !== projectId) select(projectId, film);
      const next = Math.floor(seconds * 12) % 96;
      if (next === frame) return false;
      frame = next;
      film.paint(art, frame / 96, crops.get(projectId));
      expose(c, thresholds);
      return true;
    },
    dispose() {
      disposed = true;
      if (loading) loading.onload = null;
      loading = undefined;
      crops.clear();
    },
  };
}
