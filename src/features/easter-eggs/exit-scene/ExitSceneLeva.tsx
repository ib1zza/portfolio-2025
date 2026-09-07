import { Leva, useControls } from "leva";
import { useEffect } from "react";

import {
  DEFAULT_EXIT_SCENE_DEBUG,
  type ExitSceneDebugState,
} from "./exitSceneDebugDefaults";

interface ExitSceneLevaProps {
  onChange: (next: ExitSceneDebugState) => void;
}

/** Leva panel for CRT / lamp / lights — only mount when EXIT_SCENE_DEBUG is on. */
export function ExitSceneLeva({ onChange }: ExitSceneLevaProps) {
  const crt = useControls("CRT Screen", {
    tiltXDeg: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.tiltXDeg,
      min: -45,
      max: 45,
      step: 0.1,
      label: "tilt X °",
    },
    tiltYDeg: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.tiltYDeg,
      min: -45,
      max: 45,
      step: 0.1,
      label: "tilt Y °",
    },
    tiltZDeg: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.tiltZDeg,
      min: -45,
      max: 45,
      step: 0.1,
      label: "tilt Z °",
    },
    offsetX: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.offsetX,
      min: -0.2,
      max: 0.2,
      step: 0.001,
    },
    offsetY: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.offsetY,
      min: -0.2,
      max: 0.2,
      step: 0.001,
    },
    offsetZ: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.offsetZ,
      min: -0.2,
      max: 0.2,
      step: 0.001,
    },
    widthScale: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.widthScale,
      min: 0.7,
      max: 1.3,
      step: 0.005,
      label: "width ×",
    },
    heightScale: {
      value: DEFAULT_EXIT_SCENE_DEBUG.crt.heightScale,
      min: 0.7,
      max: 1.3,
      step: 0.005,
      label: "height ×",
    },
  });

  const lamp = useControls("Desk Lamp", {
    position: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.lamp.position] as [
        number,
        number,
        number,
      ],
      step: 0.01,
    },
    rotationDeg: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.lamp.rotationDeg] as [
        number,
        number,
        number,
      ],
      step: 1,
      label: "rotation °",
    },
    scale: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lamp.scale,
      min: 0.2,
      max: 3,
      step: 0.01,
    },
    bulbOffset: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.lamp.bulbOffset] as [
        number,
        number,
        number,
      ],
      step: 0.01,
      label: "bulb offset",
    },
    bulbColor: DEFAULT_EXIT_SCENE_DEBUG.lamp.bulbColor,
    bulbIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lamp.bulbIntensity,
      min: 0,
      max: 40,
      step: 0.1,
    },
    bulbDistance: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lamp.bulbDistance,
      min: 0,
      max: 20,
      step: 0.1,
    },
  });

  const lights = useControls("Scene Lights", {
    showHelpers: DEFAULT_EXIT_SCENE_DEBUG.lights.showHelpers,
    helperSize: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.helperSize,
      min: 0.05,
      max: 1.5,
      step: 0.05,
    },
    ambientColor: DEFAULT_EXIT_SCENE_DEBUG.lights.ambientColor,
    ambientIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.ambientIntensity,
      min: 0,
      max: 3,
      step: 0.05,
    },
    directionalColor: DEFAULT_EXIT_SCENE_DEBUG.lights.directionalColor,
    directionalIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.directionalIntensity,
      min: 0,
      max: 8,
      step: 0.05,
    },
    directionalPosition: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.lights.directionalPosition] as [
        number,
        number,
        number,
      ],
      step: 0.05,
      label: "dir position",
    },
    fillColor: DEFAULT_EXIT_SCENE_DEBUG.lights.fillColor,
    spotIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.spotIntensity,
      min: 0,
      max: 40,
      step: 0.1,
      label: "spot intensity (new)",
    },
    spotDistance: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.spotDistance,
      min: 0,
      max: 20,
      step: 0.1,
      label: "spot distance (new)",
    },
    pointIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.pointIntensity,
      min: 0,
      max: 20,
      step: 0.1,
      label: "point intensity (old)",
    },
    pointDistance: {
      value: DEFAULT_EXIT_SCENE_DEBUG.lights.pointDistance,
      min: 0,
      max: 20,
      step: 0.1,
      label: "point distance (old)",
    },
    fillOffset: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.lights.fillOffset] as [
        number,
        number,
        number,
      ],
      step: 0.01,
      label: "fill @ CRT local",
    },
  });

  useEffect(() => {
    onChange({
      crt: {
        tiltXDeg: crt.tiltXDeg,
        tiltYDeg: crt.tiltYDeg,
        tiltZDeg: crt.tiltZDeg,
        offsetX: crt.offsetX,
        offsetY: crt.offsetY,
        offsetZ: crt.offsetZ,
        widthScale: crt.widthScale,
        heightScale: crt.heightScale,
      },
      lamp: {
        position: lamp.position,
        rotationDeg: lamp.rotationDeg,
        scale: lamp.scale,
        bulbOffset: lamp.bulbOffset,
        bulbColor: lamp.bulbColor,
        bulbIntensity: lamp.bulbIntensity,
        bulbDistance: lamp.bulbDistance,
      },
      lights: {
        ambientColor: lights.ambientColor,
        ambientIntensity: lights.ambientIntensity,
        directionalColor: lights.directionalColor,
        directionalIntensity: lights.directionalIntensity,
        directionalPosition: lights.directionalPosition,
        fillColor: lights.fillColor,
        spotIntensity: lights.spotIntensity,
        spotDistance: lights.spotDistance,
        pointIntensity: lights.pointIntensity,
        pointDistance: lights.pointDistance,
        fillOffset: lights.fillOffset,
        showHelpers: lights.showHelpers,
        helperSize: lights.helperSize,
      },
    });
  }, [crt, lamp, lights, onChange]);

  return <Leva isRoot={false} />;
}
