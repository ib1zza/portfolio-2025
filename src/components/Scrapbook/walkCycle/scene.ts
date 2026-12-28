import { SCRAPBOOK_IMAGE_SIZE } from "../../../features/scrapbook/scrapbookImage";

export const edge = SCRAPBOOK_IMAGE_SIZE;
export const spriteSize = 32;

export type Position = { x: number; y: number };
export type Scenery = {
  /** A 512×512 drawing, one bit per byte. Zero is white. */
  background: Uint8Array;
  /** A one marks a foreground pixel, which hides the actor. */
  mask: Uint8Array;
  path: Position[];
};

export type Actor = {
  name: string;
  /** 32×32. 0 transparent, 1 black, 2 white. Feet at (16, 31), facing right. */
  frames: Uint8Array[];
  /** Pixels travelled in one cycle at 1×. */
  stride: number;
};
