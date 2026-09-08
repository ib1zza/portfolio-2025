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

  const projector = useControls("Projector Screen", {
    position: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.projector.position] as [
        number,
        number,
        number,
      ],
      step: 0.02,
      label: "pos (X, Y, Z)",
    },
    rotationDeg: {
      value: [...DEFAULT_EXIT_SCENE_DEBUG.projector.rotationDeg] as [
        number,
        number,
        number,
      ],
      step: 1,
      label: "rotation °",
    },
    width: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.width,
      min: 0.5,
      max: 10,
      step: 0.05,
      label: "width",
    },
    height: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.height,
      min: 0.5,
      max: 6,
      step: 0.05,
      label: "height",
    },
    scale: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.scale,
      min: 0.1,
      max: 3,
      step: 0.01,
      label: "scale ×",
    },
    wallZ: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.wallZ,
      min: -10,
      max: 0,
      step: 0.02,
      label: "wall Z",
    },
    lightIntensity: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.lightIntensity,
      min: 0,
      max: 5,
      step: 0.05,
      label: "light intensity",
    },
    cameraDistance: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.cameraDistance,
      min: 3,
      max: 12,
      step: 0.1,
      label: "cam distance",
    },
    cameraHeightOffset: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.cameraHeightOffset,
      min: -1,
      max: 4,
      step: 0.05,
      label: "cam height +",
    },
    cameraTargetOffsetY: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.cameraTargetOffsetY,
      min: -1,
      max: 4,
      step: 0.05,
      label: "cam target Y +",
    },
    frameInset: {
      value: DEFAULT_EXIT_SCENE_DEBUG.projector.frameInset ?? 32,
      min: 10,
      max: 100,
      step: 1,
      label: "frame inset px",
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
      projector: {
        position: projector.position,
        rotationDeg: projector.rotationDeg,
        width: projector.width,
        height: projector.height,
        scale: projector.scale,
        wallZ: projector.wallZ,
        lightIntensity: projector.lightIntensity,
        cameraDistance: projector.cameraDistance,
        cameraHeightOffset: projector.cameraHeightOffset,
        cameraTargetOffsetY: projector.cameraTargetOffsetY,
        frameInset: projector.frameInset,
      },
    });
  }, [crt, lamp, lights, onChange, projector]);

  return <Leva isRoot={false} />;
}
