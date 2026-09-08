export interface ExitSceneCrtDebug {
  /** Extra degrees around X (negative tips the top into the bezel). */
  tiltXDeg: number;
  tiltYDeg: number;
  tiltZDeg: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  widthScale: number;
  heightScale: number;
}

export interface ExitSceneLampDebug {
  position: [number, number, number];
  rotationDeg: [number, number, number];
  scale: number;
  bulbOffset: [number, number, number];
  bulbColor: string;
  bulbIntensity: number;
  bulbDistance: number;
}

export interface ExitSceneLightDebug {
  ambientColor: string;
  ambientIntensity: number;
  directionalColor: string;
  directionalIntensity: number;
  directionalPosition: [number, number, number];
  fillColor: string;
  spotIntensity: number;
  spotDistance: number;
  pointIntensity: number;
  pointDistance: number;
  /** Local to the CRT plane (+Z = out of the glass). */
  fillOffset: [number, number, number];
  showHelpers: boolean;
  helperSize: number;
}

export interface ExitSceneProjectorDebug {
  position: [number, number, number];
  rotationDeg: [number, number, number];
  width: number;
  height: number;
  scale: number;
  wallZ: number;
  lightIntensity: number;
  cameraDistance: number;
  cameraHeightOffset: number;
  cameraTargetOffsetY: number;
  frameInset?: number;
}

export interface ExitSceneDebugState {
  crt: ExitSceneCrtDebug;
  lamp: ExitSceneLampDebug;
  lights: ExitSceneLightDebug;
  projector: ExitSceneProjectorDebug;
}

/** Defaults match ExitSceneOverlay desk height (DESK_TOP_Y = 2.45). */
export const DEFAULT_EXIT_SCENE_DEBUG: ExitSceneDebugState = {
  crt: {
    tiltXDeg: -5.5,
    tiltYDeg: 0,
    tiltZDeg: 0,
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    widthScale: 1.005,
    heightScale: 1.005,
  },
  lamp: {
    position: [-2.02, 2.28, -1.67],
    rotationDeg: [0, 35, 0],
    scale: 1.42,
    bulbOffset: [-0.03, 0.83, 0.4],
    bulbColor: "#f2b66c",
    bulbIntensity: 10.7,
    bulbDistance: 8.8,
  },
  lights: {
    ambientColor: "#71809a",
    ambientIntensity: 0.0,
    directionalColor: "#e9b36d",
    directionalIntensity: 1.3,
    directionalPosition: [-2.8, 5.2, 2.5],
    fillColor: "#82b9c7",
    spotIntensity: 19.8,
    spotDistance: 4.0,
    pointIntensity: 4.8,
    pointDistance: 0.8,
    fillOffset: [0, 0, -0.14],
    showHelpers: false,
    helperSize: 0.2,
  },
  projector: {
    position: [0.18, 5.71, -3.04],
    rotationDeg: [0, 0, 0],
    width: 5.18,
    height: 3.08,
    scale: 1,
    wallZ: -3.21,
    lightIntensity: 2.05,
    cameraDistance: 7.4,
    cameraHeightOffset: 1.5,
    cameraTargetOffsetY: 1.2,
    frameInset: 32,
  },
};
