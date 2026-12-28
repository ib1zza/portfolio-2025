import type { PerspectiveCamera } from "three";

export interface WorldInput {
  forward: number;
  right: number;
  turn: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
}

export interface TramPose {
  x: number;
  z: number;
  yaw: number;
  stop: number;
  nextStop: number;
  stopped: boolean;
  doors: number;
}

export interface Tram {
  pose: TramPose;
  update(dt: number): TramPose;
  summon(stop: number): void;
  hold(): void;
  setMapProgress(progress: number): void;
  setNight(night: boolean): void;
  getTime(): number;
  setTime(seconds: number): void;
}

export interface Motor {
  enter(): void;
  leave(): void;
  mapProgress: number;
  update(dt: number, input: WorldInput, tram: Tram, camera: PerspectiveCamera, gallery?: boolean): void;
  visit(stop: number, ride: boolean, tram: Tram, paused?: boolean): void;
  act(tram: Tram): void;
  pick(u: number, v: number, camera: PerspectiveCamera, tram: Tram): void;
  stop: number;
  riding: boolean;
  action: string;
  open: number | null;
  save(): WalkPose;
  restore(pose: WalkPose): void;
}
export interface WalkPose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}
