// src/utils/routing.ts
// IMPORTANT: When adding a new route/app here, you must also add it to the 
// ROUTE_METADATA mapping inside `vite.config.mjs` so it receives correct 
// SEO metadata pre-rendering and gets included in `sitemap.xml`!

import { useFileSystem } from "../store/useFileSystem";
import { appPath, withoutBase } from "./appPath";

const PATH_TO_ITEM_ID: Record<string, string> = {
  welcome: "welcome",
  projects: "projects",
  about: "about",
  education: "education",
  contact: "contact",
  applications: "applications",
  "icon-painter": "iconPainter",
  "dither-studio": "ditherStudio",
  "dither-camera": "ditherCamera",
  "model-viewer": "modelViewer",
  "print-lab": "printLab",
  clockwork: "clockwork",
  "finder-heights": "finderHeights",
  badge: "badgeShare",
  test: "hapticsTester",
  "badge-generator": "badgeGenerator",
  "audio-player": "audioPlayer",
  "video-player": "videoPlayer",
  "space-invaders": "spaceInvaders",
  assistant: "portfolioAssistant",
  terminal: "terminal",
  credits: "credits",
  trash: "trash",
  chooser: "chooser",
  puzzle: "puzzle",
  scrapbook: "scrapbook",
  sound: "sound",
  "mikhail-cv": "mikhailCv",
  macweb: "macWeb",
  resedit: "resEdit",
  "3d-outlet-hd": "outletHd",
  "grokhotov-hd": "grokhotovHd",
  "apex-hd": "apexHd",
  "system-folder": "systemFolder",
};

const ITEM_ID_TO_PATH: Record<string, string> = {
  welcome: "welcome",
  projects: "projects",
  about: "about",
  education: "education",
  contact: "contact",
  applications: "applications",
  iconPainter: "icon-painter",
  ditherStudio: "dither-studio",
  ditherCamera: "dither-camera",
  modelViewer: "model-viewer",
  printLab: "print-lab",
  clockwork: "clockwork",
  finderHeights: "finder-heights",
  badgeShare: "badge",
  hapticsTester: "test",
  badgeGenerator: "badge-generator",
  audioPlayer: "audio-player",
  videoPlayer: "video-player",
  spaceInvaders: "space-invaders",
  portfolioAssistant: "assistant",
  terminal: "terminal",
  credits: "credits",
  trash: "trash",
  chooser: "chooser",
  puzzle: "puzzle",
  scrapbook: "scrapbook",
  sound: "sound",
  mikhailCv: "mikhail-cv",
  macWeb: "macweb",
  resEdit: "resedit",
  outletHd: "3d-outlet-hd",
  grokhotovHd: "grokhotov-hd",
  apexHd: "apex-hd",
  systemFolder: "system-folder",
};

export const getFileSystemItemIdFromPath = (path: string): string | null => {
  const cleanPath = withoutBase(path).replace(/^\/|\/$/g, "").toLowerCase();
  if (!cleanPath) return null;

  if (PATH_TO_ITEM_ID[cleanPath]) {
    return PATH_TO_ITEM_ID[cleanPath];
  }

  const items = useFileSystem.getState().items;

  // Try direct ID match (case-insensitive)
  const matchedId = Object.keys(items).find(
    (id) => id.toLowerCase() === cleanPath,
  );
  if (matchedId) return matchedId;

  // Try path translation (e.g. /project-section-1 -> project-section-1)
  const normalizedPath = cleanPath.replace(/[^a-z0-9]/g, "");
  const matchedNormalizedId = Object.keys(items).find(
    (id) => id.toLowerCase().replace(/[^a-z0-9]/g, "") === normalizedPath,
  );
  if (matchedNormalizedId && items[matchedNormalizedId].type !== "link") {
    return matchedNormalizedId;
  }

  return null;
};

export function openFinderView(path: string) {
  const target = appPath(withoutBase(path));
  if (location.pathname + location.search !== target) history.pushState(null, "", target);
  window.dispatchEvent(new PopStateEvent("popstate", { state: { fromFinder: true } }));
}

export const getItemPathFromId = (id: string): string => {
  if (ITEM_ID_TO_PATH[id]) {
    return ITEM_ID_TO_PATH[id];
  }
  return id.toLowerCase();
};

/** Dev/test deep-link that boots straight into the exit-room 3D scene. */
export const isExitSceneTestPath = (pathname: string) =>
  withoutBase(pathname).replace(/\/+$/, "") === "/3d";

export interface RouteMeta {
  title: string;
  description: string;
  ogTitle: string;
}

export const ROUTE_METADATA: Record<string, RouteMeta> = {
  "": {
    title: "ib1zza",
    description: "Interactive 3D portfolio by Mikhail (ib1zza) — a retro Macintosh desktop experience built with React & Three.js",
    ogTitle: "Mikhail (ib1zza) — Classic Macintosh Portfolio",
  },
  welcome: {
    title: "Welcome to This Macintosh — ib1zza",
    description: "Take the project tour or explore Mikhail's Macintosh desktop on your own.",
    ogTitle: "Welcome to This Macintosh — Mikhail (ib1zza)",
  },
  projects: {
    title: "Projects — ib1zza",
    description: "Browse the web applications, utility tools, and interactive 3D graphics projects built by Mikhail (ib1zza).",
    ogTitle: "Projects — Mikhail (ib1zza)",
  },
  about: {
    title: "About Me — ib1zza",
    description: "Learn more about Mikhail (ib1zza), frontend engineer and creative developer. Skills, stack, and interests.",
    ogTitle: "About Me — Mikhail (ib1zza)",
  },
  education: {
    title: "Education — ib1zza",
    description: "Educational background, university studies, and certifications of frontend engineer Mikhail (ib1zza).",
    ogTitle: "Education — Mikhail (ib1zza)",
  },
  contact: {
    title: "Contact & Links — ib1zza",
    description: "Get in touch with Mikhail (ib1zza) via Telegram, Github, Email, and social platforms.",
    ogTitle: "Contact — Mikhail (ib1zza)",
  },
  applications: {
    title: "Applications — ib1zza",
    description: "Built-in Macintosh apps: Icon Painter, Dither Studio, Terminal, and other tools in this portfolio.",
    ogTitle: "Applications — Mikhail (ib1zza)",
  },
  "icon-painter": {
    title: "Icon Painter — ib1zza",
    description: "Draw pixel art icons in a classic Macintosh Finder-style editor. Save, export, and customize desktop items.",
    ogTitle: "Icon Painter — Classic Macintosh Editor",
  },
  "finder-heights": {
    title: "Finder Heights — ib1zza",
    description: "Walk the streets of a 1-bit Macintosh city, board a tram or ferry and open nine landmarks.",
    ogTitle: "Finder Heights — Macintosh city map",
  },
  "dither-studio": {
    title: "Dither Studio — ib1zza",
    description: "Upload images and apply retro 1-bit or custom dither algorithms in real time. Perfect retro game art generation.",
    ogTitle: "Dither Studio — Retro Dithering Tool",
  },
  "dither-camera": {
    title: "Dither Camera — ib1zza",
    description: "Capture retro style 1-bit dithered photos directly using your webcam in this classic retro Mac camera app.",
    ogTitle: "Dither Camera — 1-bit Dither Camera",
  },
  "model-viewer": {
    title: "3D Model Viewer — ib1zza",
    description: "View and interact with 3D retro models using classic wireframe and flat rendering filters.",
    ogTitle: "3D Model Viewer — Retro 3D Graphics",
  },
  "badge-generator": {
    title: "Badge Generator — ib1zza",
    description: "Generate retro-style badges, stickers, and credentials. Custom layouts, colors, and graphics export.",
    ogTitle: "Badge Generator — Retro Sticker Creator",
  },
  "audio-player": {
    title: "Audio Player — ib1zza",
    description: "Listen to lo-fi retro audio tunes in a Winamp-inspired classic Mac audio player component.",
    ogTitle: "Audio Player — Retro Tunes Player",
  },
  "video-player": {
    title: "Video Player — ib1zza",
    description: "Play vintage video files inside a QuickTime-style classic player component.",
    ogTitle: "Video Player — Classic Movie Player",
  },
  "space-invaders": {
    title: "Space Invaders — ib1zza",
    description: "Play a classic 80s arcade Space Invaders game cloned for retro Macintosh aesthetic.",
    ogTitle: "Space Invaders — Retro Macintosh Game",
  },
  assistant: {
    title: "AI Assistant — ib1zza",
    description: "Ask Mac assistant about Mikhail's projects, experience, stack, and easter eggs in this retro terminal chat.",
    ogTitle: "AI Assistant — Interactive Mac Terminal",
  },
  terminal: {
    title: "Terminal — ib1zza",
    description: "A retro Macintosh command-line interface for browsing this portfolio's files, folders, and built-in apps.",
    ogTitle: "Terminal — Classic Macintosh CLI",
  },
  credits: {
    title: "Credits — ib1zza",
    description: "Credits, licenses, and asset attributions for Mikhail's Classic Macintosh portfolio.",
    ogTitle: "Credits — Mikhail (ib1zza)",
  },
  chooser: {
    title: "Chooser — ib1zza",
    description: "Classic Macintosh Chooser: Telegram, GitHub, email, and other ways to reach Mikhail.",
    ogTitle: "Chooser — Contact Mikhail (ib1zza)",
  },
  puzzle: {
    title: "Puzzle — ib1zza",
    description: "The classic Macintosh 15-puzzle application, with a Happy Mac tile picture and Autosolve.",
    ogTitle: "Puzzle — ib1zza",
  },
  scrapbook: {
    title: "Scrapbook — ib1zza",
    description: "A Macintosh Scrapbook for 1-bit clippings from Dither Studio, Icon Painter, and the camera.",
    ogTitle: "Scrapbook — Classic Macintosh DA",
  },
  sound: {
    title: "Sound — ib1zza",
    description: "Classic Macintosh Sound control panel: volume, alert sound, and system clicks.",
    ogTitle: "Sound Control Panel — ib1zza",
  },
  "mikhail-cv": {
    title: "Mikhail.cv — ib1zza",
    description: "One-page resume for Mikhail Pshenichny, frontend developer in Saint Petersburg.",
    ogTitle: "Mikhail.cv — Resume",
  },
  macweb: {
    title: "MacWeb — ib1zza",
    description: "1-bit Mosaic-style browser of local project snapshots. Open Live for the real site.",
    ogTitle: "MacWeb — Mikhail (ib1zza)",
  },
  resedit: {
    title: "ResEdit — ib1zza",
    description: "Read-only resource vitrine for cursors, fonts, dialogs, dither code, and Finder icons.",
    ogTitle: "ResEdit — Mikhail (ib1zza)",
  },
  "3d-outlet-hd": {
    title: "3D Outlet HD — ib1zza",
    description: "Work disk for 3D Outlet: alias to the current ecommerce storefront.",
    ogTitle: "3D Outlet HD — Mikhail (ib1zza)",
  },
  "grokhotov-hd": {
    title: "GROKHOTOV HD — ib1zza",
    description: "Work disk for GROKHOTOV STUDIO: alias to Simplex Clinic.",
    ogTitle: "GROKHOTOV HD — Mikhail (ib1zza)",
  },
  "apex-hd": {
    title: "ApexNovaTech HD — ib1zza",
    description: "Work disk for ApexNovaTech: Role.txt from the React + TypeScript period.",
    ogTitle: "ApexNovaTech HD — Mikhail (ib1zza)",
  },
  "system-folder": {
    title: "System Folder — ib1zza",
    description: "Classic Macintosh System Folder with Extensions built from Mikhail's skills.",
    ogTitle: "System Folder — Mikhail (ib1zza)",
  },
  badge: {
    title: "Badge — ib1zza",
    description: "Create and customize your developer badge in this retro card generator.",
    ogTitle: "Developer Badge Creator — ib1zza",
  },
};
