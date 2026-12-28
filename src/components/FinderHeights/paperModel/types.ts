export type FaceId = "front" | "back" | "left" | "right" | "top" | "bottom" | "bevelLeft" | "bevelRight";
export type Side = "top" | "bottom" | "right";
export type Point = readonly [number, number];

export type Appearance = {
  night: boolean;
  screen?: string;
  symbol?: "tram" | readonly boolean[];
};

export type Face = {
  id: FaceId;
  x: number;
  y: number;
  width: number;
  height: number;
  points: readonly Point[];
};

export type Tab = {
  id: string;
  parent: FaceId;
  side: Side;
  x: number;
  y: number;
  width: number;
  height: number;
  points: readonly Point[];
  label: number;
};

export type Line = readonly [Point, Point];
