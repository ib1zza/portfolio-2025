export type EasterEggId =
  | "hypercard-stack"
  | "time-machine-hd"
  | "special-menu"
  | "last-disk"
  | "trash-bomb"
  | "terminal-matrix"
  | "konami-code"
  | "pirate-mac"
  | "exit-room";

export interface EasterEggDefinition {
  id: EasterEggId;
  label: string;
}

export const EASTER_EGG_DEFINITIONS: EasterEggDefinition[] = [
  { id: "hypercard-stack", label: "HyperCard Stack" },
  { id: "time-machine-hd", label: "Time Machine HD" },
  { id: "special-menu", label: "Special" },
  { id: "last-disk", label: "LAST_DISK.img" },
  { id: "trash-bomb", label: "Trash Bomb" },
  { id: "terminal-matrix", label: "Terminal Matrix" },
  { id: "konami-code", label: "Konami Code" },
  { id: "pirate-mac", label: "Pirate Macintosh" },
  { id: "exit-room", label: "Exit the System" },
];

export const EASTER_EGG_COUNT = EASTER_EGG_DEFINITIONS.length;

export const EASTER_EGG_LOG_FILE_ID = "easterEggLog";
