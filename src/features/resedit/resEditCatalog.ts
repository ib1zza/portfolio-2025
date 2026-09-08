import type { FinderIconType } from "../../components/Folder/FinderIcon";
import type { SystemDialog } from "../../store/useSystemDialogs";
import type { CursorType } from "../../types/cursor";

export type ResEditKind = "CURS" | "FONT" | "DITL" | "CODE" | "ICN#";

export type ResEditAction =
  | {
      type: "dialog";
      dialog: Exclude<SystemDialog, null>;
      label: string;
    }
  | {
      type: "window";
      itemId: string;
      label: string;
    };

export interface ResEditResource {
  id: string;
  kind: ResEditKind;
  name: string;
  resourceId: number;
  size: string;
  location: string;
  attributes: string;
  detail: string;
  cursor?: CursorType;
  icon?: FinderIconType;
  sample?: string;
  pangram?: string;
  snippet?: string;
  dialogTitle?: string;
  dialogBody?: string;
  action?: ResEditAction;
}

export const RESEDIT_FONT_SIZES = [9, 12, 18] as const;

export const RESEDIT_RESOURCES: readonly ResEditResource[] = [
  {
    id: "curs-arrow",
    kind: "CURS",
    name: "arrow",
    resourceId: 1,
    size: "68 bytes",
    location: "System Folder:Cursors",
    attributes: "Purgeable",
    detail: "Finder arrow. Selecting it overrides the live cursor while ResEdit is open.",
    cursor: "arrow",
  },
  {
    id: "curs-watch",
    kind: "CURS",
    name: "watch",
    resourceId: 2,
    size: "68 bytes",
    location: "System Folder:Cursors",
    attributes: "Purgeable",
    detail: "Busy watch. Selecting it overrides the live cursor while ResEdit is open.",
    cursor: "watch",
  },
  {
    id: "font-chikarego",
    kind: "FONT",
    name: "ChiKareGo2",
    resourceId: 0,
    size: "12K",
    location: "System Folder:Fonts",
    attributes: "Locked",
    detail: "Chicago-style UI face used on title bars and default buttons.",
    sample: "ChiKareGo2 — System 7 titles",
    pangram: "File  Window  Special  12:00",
  },
  {
    id: "font-finderskeepers",
    kind: "FONT",
    name: "FindersKeepers",
    resourceId: 12,
    size: "9K",
    location: "System Folder:Fonts",
    attributes: "Locked",
    detail: "Geneva-style body face used in documents and Finder labels.",
    sample: "FindersKeepers — body copy",
    pangram: "How razorback-jumping frogs can level six piqued gymnasts.",
  },
  {
    id: "ditl-about",
    kind: "DITL",
    name: "About This Macintosh",
    resourceId: 128,
    size: "1K",
    location: "System Folder:Apple Menu Items",
    attributes: "Purgeable",
    detail: "System Software 7.5.3 memory map. Memory numbers come from the live heap.",
    dialogTitle: "About This Macintosh",
    dialogBody: "System Software 7.5.3\nBuilt with React 19",
    action: {
      type: "window",
      itemId: "aboutThisMacintosh",
      label: "Open Window",
    },
  },
  {
    id: "ditl-shutdown",
    kind: "DITL",
    name: "Shut Down",
    resourceId: 129,
    size: "312 bytes",
    location: "System Folder:Apple Menu Items",
    attributes: "Purgeable",
    detail: "Special -> Shut Down. Confirm, then the hire card.",
    dialogTitle: "Shut Down",
    dialogBody: "Are you sure you want to shut down this Macintosh?",
    action: { type: "dialog", dialog: "shut-down", label: "Try dialog" },
  },
  {
    id: "ditl-print",
    kind: "DITL",
    name: "LaserWriter",
    resourceId: 130,
    size: "864 bytes",
    location: "System Folder:Extensions",
    attributes: "Purgeable",
    detail: "File -> Print on Mikhail.cv. Chooser: LaserWriter Select 360.",
    dialogTitle: "LaserWriter",
    dialogBody: "Chooser: LaserWriter Select 360",
    action: { type: "dialog", dialog: "print", label: "Try dialog" },
  },
  {
    id: "ditl-macweb",
    kind: "DITL",
    name: "MacWeb −400",
    resourceId: -400,
    size: "240 bytes",
    location: "Applications:MacWeb",
    attributes: "Purgeable",
    detail: "Missing-snapshot alert. MacWeb shows this when a bookmark has no 1-bit capture.",
    dialogTitle: "MacWeb",
    dialogBody: "No snapshot for this bookmark.\nError: −400",
    action: { type: "window", itemId: "macWeb", label: "Open MacWeb" },
  },
  {
    id: "ditl-special-menu",
    kind: "DITL",
    name: "Special (Shifted)",
    resourceId: 131,
    size: "512 bytes",
    location: "System Folder:Apple Menu Items",
    attributes: "Purgeable",
    detail:
      "Hidden diagnostic routines. Overrides the ¤ Apple menu when pulled down with the Shift key held down.",
    dialogTitle: "Special (Shifted)",
    dialogBody:
      "Diagnostic items:\n• Defragment Reality\n• Increase Creativity\n• Reboot Universe\n• Calibrate Inspiration",
  },
  {
    id: "code-bayer",
    kind: "CODE",
    name: "Bayer",
    resourceId: 1,
    size: "2K",
    location: "Applications:Dither Studio",
    attributes: "Locked",
    detail: "Ordered 8x8 dither in ditherShaders.ts.",
    snippet:
      "float t = bayerThreshold(gl_FragCoord.xy);\ngl_FragColor = step(t, luma(color));",
    action: { type: "window", itemId: "ditherStudio", label: "Open Dither Studio" },
  },
  {
    id: "code-floyd",
    kind: "CODE",
    name: "Floyd",
    resourceId: 2,
    size: "3K",
    location: "Applications:Dither Studio",
    attributes: "Locked",
    detail: "Floyd–Steinberg error diffusion in ditherCanvas.ts.",
    snippet:
      "diffuse(x + 1, y,     err * 7 / 16);\ndiffuse(x - 1, y + 1, err * 3 / 16);\ndiffuse(x,     y + 1, err * 5 / 16);",
    action: { type: "window", itemId: "ditherStudio", label: "Open Dither Studio" },
  },
  {
    id: "code-hypercard",
    kind: "CODE",
    name: "HyperCard",
    resourceId: 1987,
    size: "1.6K",
    location: "System:EasterEggProvider",
    attributes: "Locked",
    detail:
      "Global keyboard hook listening for dormant stack wake-up call on the desktop.",
    snippet:
      "// System 7 global keystroke listener\nconst SEQUENCE = \"HYPERCARD\";\nif (buffer.endsWith(SEQUENCE)) {\n  openAppWindow(\"hypercard-stack\");\n}",
  },
  {
    id: "icn-disk",
    kind: "ICN#",
    name: "Disk",
    resourceId: 1,
    size: "256 bytes",
    location: "Desktop",
    attributes: "Locked",
    detail: "Work volumes and Media HD.",
    icon: "disk",
  },
  {
    id: "icn-trash",
    kind: "ICN#",
    name: "Trash",
    resourceId: 2,
    size: "256 bytes",
    location: "Desktop",
    attributes: "Locked",
    detail:
      "Desktop trash can. Drop saved icons here. Engineering note: sensitive spring latch. Rapid repeated agitation risks provoking an internal system error.",
    icon: "trash",
    action: { type: "window", itemId: "trash", label: "Open Trash" },
  },
  {
    id: "icn-folder",
    kind: "ICN#",
    name: "Folder",
    resourceId: 3,
    size: "256 bytes",
    location: "Desktop",
    attributes: "Locked",
    detail: "Finder folder. Selected labels invert like the desktop.",
    icon: "folder",
  },
  {
    id: "icn-file",
    kind: "ICN#",
    name: "Document",
    resourceId: 4,
    size: "256 bytes",
    location: "Desktop",
    attributes: "Locked",
    detail: "TeachText / extension file.",
    icon: "file",
  },
  {
    id: "icn-resedit",
    kind: "ICN#",
    name: "ResEdit",
    resourceId: 128,
    size: "256 bytes",
    location: "Applications",
    attributes: "Locked",
    detail: "This application. Look, don't edit.",
    icon: "app-resEdit",
  },
  {
    id: "icn-macweb",
    kind: "ICN#",
    name: "MacWeb",
    resourceId: 129,
    size: "256 bytes",
    location: "Applications",
    attributes: "Locked",
    detail: "1-bit Mosaic snapshots of live project sites.",
    icon: "app-macWeb",
    action: { type: "window", itemId: "macWeb", label: "Open MacWeb" },
  },
  {
    id: "icn-dither",
    kind: "ICN#",
    name: "Dither Studio",
    resourceId: 130,
    size: "256 bytes",
    location: "Applications",
    attributes: "Locked",
    detail: "Bayer and Floyd live here.",
    icon: "app-ditherStudio",
    action: { type: "window", itemId: "ditherStudio", label: "Open Dither Studio" },
  },
  {
    id: "icn-painter",
    kind: "ICN#",
    name: "Icon Painter",
    resourceId: 131,
    size: "256 bytes",
    location: "Applications",
    attributes: "Locked",
    detail: "32x32 pixel paint. New ICN# resources start here.",
    icon: "app-iconPainter",
    action: { type: "window", itemId: "iconPainter", label: "Open Icon Painter" },
  },
];

export const RESEDIT_KINDS: readonly ResEditKind[] = [
  "CURS",
  "FONT",
  "DITL",
  "CODE",
  "ICN#",
];
