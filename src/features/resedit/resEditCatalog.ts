import type { CursorType } from "../../types/cursor";
import type { FinderIconType } from "../../components/Folder/FinderIcon";

export type ResEditKind = "CURS" | "FONT" | "DITL" | "CODE" | "ICN#";

export interface ResEditResource {
  id: string;
  kind: ResEditKind;
  name: string;
  detail: string;
  cursor?: CursorType;
  icon?: FinderIconType;
  sample?: string;
}

export const RESEDIT_RESOURCES: readonly ResEditResource[] = [
  {
    id: "curs-arrow",
    kind: "CURS",
    name: "CURS 1 — arrow",
    detail: "Finder arrow. Click to override the live cursor while ResEdit is open.",
    cursor: "arrow",
  },
  {
    id: "curs-watch",
    kind: "CURS",
    name: "CURS 2 — watch",
    detail: "Busy watch. Click to override the live cursor while ResEdit is open.",
    cursor: "watch",
  },
  {
    id: "font-chikarego",
    kind: "FONT",
    name: "ChiKareGo2",
    detail: "Chicago-style UI face used on title bars and buttons.",
    sample: "ChiKareGo2 — System 7 titles",
  },
  {
    id: "font-finderskeepers",
    kind: "FONT",
    name: "FindersKeepers",
    detail: "Geneva-style body face used in documents and Finder labels.",
    sample: "FindersKeepers — body copy",
  },
  {
    id: "ditl-about",
    kind: "DITL",
    name: "About This Macintosh",
    detail: "System Software 7.5.3 memory dialog.",
  },
  {
    id: "ditl-shutdown",
    kind: "DITL",
    name: "Shut Down",
    detail: "Confirm shut down, then the hire card.",
  },
  {
    id: "ditl-print",
    kind: "DITL",
    name: "LaserWriter",
    detail: "File → Print on Mikhail.cv.",
  },
  {
    id: "ditl-macweb",
    kind: "DITL",
    name: "MacWeb −400",
    detail: "The page could not be dithered.",
  },
  {
    id: "code-bayer",
    kind: "CODE",
    name: "Bayer",
    detail: "Ordered dither in ditherShaders.ts / ditherCanvas.ts.",
  },
  {
    id: "code-floyd",
    kind: "CODE",
    name: "Floyd",
    detail: "Error-diffusion dither (Floyd–Steinberg).",
  },
  {
    id: "icn-disk",
    kind: "ICN#",
    name: "Disk",
    detail: "Work volumes and Media HD.",
    icon: "disk",
  },
  {
    id: "icn-trash",
    kind: "ICN#",
    name: "Trash",
    detail: "Desktop trash can.",
    icon: "trash",
  },
  {
    id: "icn-folder",
    kind: "ICN#",
    name: "Folder",
    detail: "Finder folder.",
    icon: "folder",
  },
  {
    id: "icn-file",
    kind: "ICN#",
    name: "Document",
    detail: "TeachText / extension file.",
    icon: "file",
  },
];

export const RESEDIT_KINDS: readonly ResEditKind[] = [
  "CURS",
  "FONT",
  "DITL",
  "CODE",
  "ICN#",
];
