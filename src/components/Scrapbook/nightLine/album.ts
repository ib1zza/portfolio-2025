import { DESKTOP_FONTS_EMBED_CSS } from "../../../features/easter-eggs/exit-scene/fontEmbedCss";
import { inspectPng, type DiskPicture } from "../../../features/scrapbook/disk";
import { MAX_CLIP_EDGE, MAX_SCRAPBOOK_CLIPS } from "../../../features/scrapbook/scrapbookImage";

import html from "./window.html?raw";
import css from "./line.css?raw";
import player from "./ride.js?raw";
import { portablePNG } from "./pack";
import { nightPanorama } from "./scenery";

export interface Album {
  background: string;
  pictures: string[];
}

const png = "data:image/png;base64,";
const typefaces = DESKTOP_FONTS_EMBED_CSS
  .match(/@font-face\s*\{[^}]*\}/g)
  ?.filter(face => face.includes("ChiKareGo2") || face.includes("FindersKeepers"))
  .join("\n") ?? "";

const safeText = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function image(dataUrl: string, label: string) {
  if (!dataUrl.startsWith(png) || !/^[a-zA-Z0-9+/]+=*$/.test(dataUrl.slice(png.length))) {
    throw new Error("Cannot include this picture.");
  }
  return '<img src="' + dataUrl + '" alt="' + safeText(label) + '">';
}

export function printShow(album: Album, title: string, captions: string[]) {
  const works = [image(album.background, ""),
    ...album.pictures.map((url, i) => image(url, captions[i]?.trim() || "")),
  ];
  const blocks: Record<string, string> = {
    "<!--WORKS-->": works.join("\n"),
    "<!--TITLE-->": safeText(title.trim() || "Night Line"),
    "/*STYLE*/": typefaces + css,
    "/*PLAYER*/": player,
  };
  return html.replace(/<!--WORKS-->|<!--TITLE-->|\/\*STYLE\*\/|\/\*PLAYER\*\//g, match => blocks[match]);
}

async function cleanPicture({ dataUrl }: DiskPicture) {
  if (!dataUrl.startsWith(png) || dataUrl.length > 2000000) throw new Error("Invalid picture");
  const raw = atob(dataUrl.slice(png.length));
  const { width, height } = inspectPng(Uint8Array.from(raw, c => c.charCodeAt(0)));
  if (Math.max(width,height) > MAX_CLIP_EDGE) throw new Error("Picture exceeds 512 px");
  const photo = new Image();
  photo.src = dataUrl;
  await photo.decode();
  return portablePNG(photo);
}

let scenery: string | null = null;

export async function makeAlbum(input: readonly DiskPicture[], signal: AbortSignal): Promise<Album> {
  const pictures: string[] = [];
  if (!input.length || input.length > MAX_SCRAPBOOK_CLIPS) throw new Error("Choose 1–12 pictures.");
  for (const picture of input) {
    signal.throwIfAborted();
    pictures.push(await cleanPicture(picture));
  }
  signal.throwIfAborted();
  const background = scenery ??= await portablePNG(nightPanorama());
  signal.throwIfAborted();
  return { pictures, background };
}
