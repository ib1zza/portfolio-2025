import type { Projection } from "./ProjectorScreen";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  DirectionalLightHelper,
  Euler,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PCFSoftShadowMap,
  PointLight,
  PointLightHelper,
  SRGBColorSpace,
  SpotLight,
  SpotLightHelper,
  Vector3,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { getAssetPath } from "../../../utils/assets";
import { soundManager } from "../../../utils/soundManager";
import { getStageViewport, type StageViewport } from "../../../utils/stageViewport";
import {
  DEFAULT_EXIT_SCENE_DEBUG,
  type ExitSceneDebugState,
  type ExitSceneLampDebug,
  type ExitSceneLightDebug,
} from "./exitSceneDebugDefaults";
import {
  disposeObject,
  type MacintoshModel,
  preloadMacintoshModel,
} from "./macintoshModelLoader";
import { EASTER_EGG_DEFINITIONS } from "../easterEggDefinitions";
import { useEasterEggProgress } from "../useEasterEggProgress";
import { ProjectorScreen } from "./ProjectorScreen";
import { MacButton } from "../../../components/UIKit/MacButton";
import s from "./ExitSceneOverlay.module.scss";

const isExitSceneDebugActive = () => {
  if (typeof window === "undefined") return false;
  return (
    import.meta.env.VITE_EXIT_SCENE_DEBUG === "true" ||
    (import.meta.env.DEV &&
      (new URLSearchParams(window.location.search).has("debug") ||
        new URLSearchParams(window.location.search).has("leva") ||
        new URLSearchParams(window.location.search).has("debug_exit")))
  );
};

const EXIT_SCENE_DEBUG = isExitSceneDebugActive();
const ExitSceneLeva = EXIT_SCENE_DEBUG
  ? lazy(() =>
      import("./ExitSceneLeva").then((module) => ({
        default: module.ExitSceneLeva,
      })),
    )
  : null;
const DESK_LAMP_PATH = "/models/desk-lamp.glb";
/** Target world height for the Poly Pizza desk lamp after normalize. */
const DESK_LAMP_HEIGHT = 1.15;

type ScenePhase = "entering" | "exploring" | "returning";

interface ExitSceneOverlayProps {
  projection?: Projection;
  snapshotCanvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onReady: () => void;
  onComplete: () => void;
  onFailure: () => void;
}

interface CameraInput {
  yaw: number;
  pitch: number;
}

interface RoomSceneProps {
  projection?: Projection;
  cameraTargetRef: React.RefObject<CameraInput>;
  macintosh: MacintoshModel;
  onCurtainsProgress: (openProgress: number) => void;
  onEntered: () => void;
  onFirstFrame: () => void;
  onMacClick: () => void;
  onRegisterInvalidate: (invalidate: () => void) => void;
  onReturned: () => void;
  phase: ScenePhase;
  reducedMotion: boolean;
  sceneDebug: ExitSceneDebugState;
  snapshotCanvas: HTMLCanvasElement;
  stageFrame: StageViewport;
}

const ENTER_DURATION_MS = 2900;
const RETURN_DURATION_MS = 2500;
const REDUCED_MOTION_DURATION_MS = 120;

const DESK_TOP_Y = 2.45;
const DESK_THICKNESS = 0.16;
const DESK_DEPTH = 3.2;
const DESK_SHIFT_Z = -0.3;
const LEG_HEIGHT = 2.35;
const MAC_Z = -0.15;
const ORBIT_RADIUS = 5.2;
const CAMERA_FOV = 42;

/** Distance at which a fixed CRT-sized plane matches the 2D stage on screen. */
const getNearDistance = (
  displayHeight: number,
  canvasHeight: number,
  stageHeight: number,
  fovDeg = CAMERA_FOV,
) => {
  const halfFov = MathUtils.degToRad(fovDeg) / 2;
  const scale = canvasHeight / Math.max(stageHeight, 1);
  return (displayHeight / (2 * Math.tan(halfFov))) * scale;
};

/** Local +Z / +Y of the CRT plane in world space (for a camera flush with the glass). */
const getScreenBasis = (rotX: number, rotY: number, rotZ: number) => {
  const euler = new Euler(rotX, rotY, rotZ, "XYZ");
  return {
    normal: new Vector3(0, 0, 1).applyEuler(euler).normalize(),
    up: new Vector3(0, 1, 0).applyEuler(euler).normalize(),
  };
};

const easeInOutCubic = (value: number) =>
  value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;



function SnapshotLayer({
  canvas,
  hidden,
  instant,
}: {
  canvas: HTMLCanvasElement;
  hidden: boolean;
  instant?: boolean;
}) {
  const layerRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    layer.width = canvas.width;
    layer.height = canvas.height;
    layer.getContext("2d")?.drawImage(canvas, 0, 0);
  }, [canvas]);

  return (
    <canvas
      ref={layerRef}
      className={`${s.snapshot} ${hidden ? s.snapshotHidden : ""} ${instant ? s.snapshotInstant : ""}`}
      aria-hidden="true"
    />
  );
}

function DebugPointLight({
  castShadow = false,
  color,
  distance,
  helperSize,
  intensity,
  position,
  showHelper,
}: {
  castShadow?: boolean;
  color: string;
  distance: number;
  helperSize: number;
  intensity: number;
  position: [number, number, number];
  showHelper: boolean;
}) {
  const lightRef = useRef<PointLight>(null);
  const helperRef = useRef<PointLightHelper | null>(null);
  const { invalidate, scene } = useThree();

  useEffect(() => {
    const light = lightRef.current;
    if (!light || !EXIT_SCENE_DEBUG || !showHelper) return;

    const helper = new PointLightHelper(light, helperSize, color);
    helperRef.current = helper;
    scene.add(helper);
    invalidate();

    return () => {
      scene.remove(helper);
      helper.dispose();
      helperRef.current = null;
    };
  }, [color, helperSize, invalidate, scene, showHelper]);

  useFrame(() => {
    helperRef.current?.update();
  });

  return (
    <pointLight
      ref={lightRef}
      color={color}
      intensity={intensity}
      distance={distance}
      position={position}
      castShadow={castShadow}
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={0.05}
      shadow-camera-far={distance > 0 ? distance : 15}
      shadow-bias={-0.002}
      shadow-normalBias={0.03}
    />
  );
}

function ScreenSpotLight({
  color,
  distance,
  intensity,
  position,
  showHelper = false,
}: {
  color: string;
  distance: number;
  intensity: number;
  position: [number, number, number];
  showHelper?: boolean;
  helperSize?: number;
}) {
  const lightRef = useRef<SpotLight>(null);
  const targetRef = useRef<Object3D>(null);
  const helperRef = useRef<SpotLightHelper | null>(null);
  const { invalidate, scene } = useThree();

  useEffect(() => {
    const light = lightRef.current;
    const target = targetRef.current;
    if (!light || !target) return;

    light.target = target;
    invalidate();
  }, [invalidate]);

  useEffect(() => {
    const light = lightRef.current;
    if (!light || !EXIT_SCENE_DEBUG || !showHelper) return;

    const helper = new SpotLightHelper(light, color);
    helperRef.current = helper;
    scene.add(helper);
    invalidate();

    return () => {
      scene.remove(helper);
      helper.dispose();
      helperRef.current = null;
    };
  }, [color, invalidate, scene, showHelper]);

  useFrame(() => {
    helperRef.current?.update();
  });

  return (
    <>
      <primitive
        object={useMemo(() => new Object3D(), [])}
        ref={targetRef}
        position={[0, -0.4, 1.4]}
      />
      <spotLight
        ref={lightRef}
        color={color}
        intensity={intensity}
        distance={distance}
        position={position}
        angle={Math.PI / 3.4}
        penumbra={0.9}
        decay={2}
      />
    </>
  );
}

function DebugDirectionalLight({
  color,
  helperSize,
  intensity,
  position,
  showHelper,
}: {
  color: string;
  helperSize: number;
  intensity: number;
  position: [number, number, number];
  showHelper: boolean;
}) {
  const lightRef = useRef<DirectionalLight>(null);
  const helperRef = useRef<DirectionalLightHelper | null>(null);
  const { invalidate, scene } = useThree();

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;

    light.target.position.set(0, DESK_TOP_Y, 0);
    scene.add(light.target);

    if (!EXIT_SCENE_DEBUG || !showHelper) {
      return () => {
        scene.remove(light.target);
      };
    }

    const helper = new DirectionalLightHelper(light, helperSize, color);
    helperRef.current = helper;
    scene.add(helper);
    invalidate();

    return () => {
      scene.remove(helper);
      helper.dispose();
      helperRef.current = null;
      scene.remove(light.target);
    };
  }, [color, helperSize, invalidate, scene, showHelper]);

  useFrame(() => {
    const light = lightRef.current;
    if (light) {
      light.target.position.set(0, DESK_TOP_Y, 0);
      light.target.updateMatrixWorld();
    }
    helperRef.current?.update();
  });

  return (
    <directionalLight
      ref={lightRef}
      color={color}
      intensity={intensity}
      position={position}
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-near={0.5}
      shadow-camera-far={25}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={6}
      shadow-camera-bottom={-6}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
    />
  );
}

function DeskLamp({
  lamp,
  lights,
}: {
  lamp: ExitSceneLampDebug;
  lights: ExitSceneLightDebug;
}) {
  const [root, setRoot] = useState<Object3D | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loaded: Object3D | null = null;

    new GLTFLoader()
      .loadAsync(getAssetPath(DESK_LAMP_PATH))
      .then((gltf) => {
        const object = gltf.scene;
        object.traverse((child) => {
          if (!(child instanceof Mesh)) return;
          child.castShadow = true;
          child.receiveShadow = true;
          const source = Array.isArray(child.material)
            ? child.material
            : [child.material];
          const cloned = source.map((material) => {
            const clone = material.clone();
            if (clone instanceof MeshStandardMaterial) {
              clone.flatShading = true;
              clone.roughness = Math.min(clone.roughness ?? 0.7, 0.85);
            }
            return clone;
          });
          child.material = Array.isArray(child.material) ? cloned : cloned[0];
        });

        const box = new Box3().setFromObject(object);
        const size = box.getSize(new Vector3());
        const normalize = DESK_LAMP_HEIGHT / Math.max(size.y, 0.001);
        object.scale.setScalar(normalize);
        object.updateMatrixWorld(true);
        const seated = new Box3().setFromObject(object);
        object.position.y -= seated.min.y;

        loaded = object;
        if (cancelled) {
          disposeObject(object);
          return;
        }
        setRoot(object);
      })
      .catch((error) => {
        console.error("Desk lamp model failed to load:", error);
      });

    return () => {
      cancelled = true;
      if (loaded) disposeObject(loaded);
    };
  }, []);

  const rotation = [
    MathUtils.degToRad(lamp.rotationDeg[0]),
    MathUtils.degToRad(lamp.rotationDeg[1]),
    MathUtils.degToRad(lamp.rotationDeg[2]),
  ] as [number, number, number];

  return (
    <group position={lamp.position} rotation={rotation} scale={lamp.scale}>
      {root && <primitive object={root} dispose={null} />}
      <DebugPointLight
        color={lamp.bulbColor}
        intensity={lamp.bulbIntensity}
        distance={lamp.bulbDistance}
        position={lamp.bulbOffset}
        showHelper={EXIT_SCENE_DEBUG && lights.showHelpers}
        helperSize={lights.helperSize * 0.7}
        castShadow
      />
    </group>
  );
}

function RoomPrimitives({
  lamp,
  lights,
}: {
  lamp: ExitSceneLampDebug;
  lights: ExitSceneLightDebug;
}) {
  const legOffsetY = -(DESK_THICKNESS / 2 + LEG_HEIGHT / 2);
  const legSpreadZ = DESK_DEPTH * 0.38;

  return (
    <>
      <color attach="background" args={["#10141b"]} />
      <fog attach="fog" args={["#10141b", 7, 16]} />
      <ambientLight
        color={lights.ambientColor}
        intensity={lights.ambientIntensity}
      />
      <DebugDirectionalLight
        color={lights.directionalColor}
        intensity={lights.directionalIntensity}
        position={lights.directionalPosition}
        showHelper={EXIT_SCENE_DEBUG && lights.showHelpers}
        helperSize={lights.helperSize * 2}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#000" roughness={1} />
      </mesh>

      <group position={[0, DESK_TOP_Y - DESK_THICKNESS / 2, DESK_SHIFT_Z]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4.4, DESK_THICKNESS, DESK_DEPTH]} />
          <meshStandardMaterial color="#765840" roughness={0.92} />
        </mesh>
        {[-1.8, 1.8].flatMap((x) =>
          [-legSpreadZ, legSpreadZ].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, legOffsetY, z]} castShadow receiveShadow>
              <boxGeometry args={[0.18, LEG_HEIGHT, 0.18]} />
              <meshStandardMaterial color="#4b392f" roughness={1} />
            </mesh>
          )),
        )}
      </group>

      <DeskLamp lamp={lamp} lights={lights} />
    </>
  );
}

function DevOrbitControls({ target }: { target: Vector3 }) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.35;
    controls.maxDistance = 16;
    controls.target.copy(targetRef.current);
    controls.update();
    controlsRef.current = controls;

    const onChange = () => invalidate();
    controls.addEventListener("change", onChange);
    invalidate();

    return () => {
      controls.removeEventListener("change", onChange);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, invalidate]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.copy(target);
    controls.update();
    invalidate();
  }, [invalidate, target]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

function RoomScene({
  projection,
  cameraTargetRef,
  macintosh,
  onCurtainsProgress,
  onEntered,
  onFirstFrame,
  onMacClick,
  onRegisterInvalidate,
  onReturned,
  phase,
  reducedMotion,
  sceneDebug,
  snapshotCanvas,
  stageFrame,
}: RoomSceneProps) {
  const { camera, gl, invalidate, size } = useThree();
  const screenRef = useRef<Mesh>(null);
  const phaseStartedAtRef = useRef(performance.now());
  const firstFrameRef = useRef(false);
  const enteredRef = useRef(false);
  const returnedRef = useRef(false);
  const currentYawRef = useRef(0);
  const currentPitchRef = useRef(0);
  const freeLookBootedRef = useRef(false);
  const currentCurtainsProgressRef = useRef(0);
  const returnStartCurtainsProgressRef = useRef(1);

  useEffect(() => {
    onRegisterInvalidate(invalidate);
  }, [invalidate, onRegisterInvalidate]);

  const isAllPriorEggsFound = useEasterEggProgress((state) =>
    EASTER_EGG_DEFINITIONS.filter((egg) => egg.id !== "exit-room").every((egg) =>
      state.foundEggIds.includes(egg.id),
    ),
  );
  const showProjector =
    !!projection || isAllPriorEggsFound ||
    EXIT_SCENE_DEBUG ||
    (typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("projector"));

  const { screen } = macintosh;
  const align = sceneDebug.crt;

  const layout = useMemo(() => {
    const tiltX = screen.rotX + MathUtils.degToRad(align.tiltXDeg);
    const tiltY = screen.rotY + MathUtils.degToRad(align.tiltYDeg);
    const tiltZ = screen.rotZ + MathUtils.degToRad(align.tiltZDeg);
    const displayWidth = screen.width * align.widthScale;
    const displayHeight = screen.height * align.heightScale;

    // Offsets are applied in the CRT's local frame so Z pushes along the glass normal.
    const localOffset = new Vector3(
      align.offsetX,
      align.offsetY,
      align.offsetZ,
    );
    localOffset.applyEuler(new Euler(tiltX, tiltY, tiltZ, "XYZ"));

    const screenX = screen.x + localOffset.x;
    const screenY = DESK_TOP_Y + screen.y + localOffset.y;
    const screenZ = MAC_Z + screen.z + localOffset.z;
    const nearDistance = getNearDistance(
      displayHeight,
      size.height,
      stageFrame.height,
    );
    const { normal, up: nearUp } = getScreenBasis(tiltX, tiltY, tiltZ);
    const nearTarget = new Vector3(screenX, screenY, screenZ);
    // Approach along the glass normal so a tilted CRT still fills the lens
    // without perspective skew — matches the flat 2D snapshot handoff.
    const nearPosition = nearTarget
      .clone()
      .addScaledVector(normal, nearDistance);

    const orbitRadius = showProjector
      ? sceneDebug.projector.cameraDistance
      : ORBIT_RADIUS;
    const farHeight = showProjector
      ? screenY + sceneDebug.projector.cameraHeightOffset
      : screenY + 0.35;
    const targetOffsetY = showProjector
      ? sceneDebug.projector.cameraTargetOffsetY
      : 0;

    return {
      screenX,
      screenY,
      screenZ,
      rotX: tiltX,
      rotY: tiltY,
      rotZ: tiltZ,
      displayWidth,
      displayHeight,
      nearDistance,
      nearPosition,
      nearTarget,
      nearUp,
      farUp: new Vector3(0, 1, 0),
      farPosition: new Vector3(0, farHeight, orbitRadius),
      orbitRadius,
      orbitTarget: new Vector3(
        0,
        DESK_TOP_Y + screen.caseHeight * 0.42 + targetOffsetY,
        MAC_Z + screen.caseFront * 0.15,
      ),
    };
  }, [
    align,
    screen,
    sceneDebug.projector.cameraDistance,
    sceneDebug.projector.cameraHeightOffset,
    sceneDebug.projector.cameraTargetOffsetY,
    showProjector,
    size.height,
    stageFrame.height,
  ]);

  const returnStartRef = useRef(layout.farPosition.clone());
  const returnStartUpRef = useRef(layout.farUp.clone());
  const lookScratchRef = useRef(new Vector3());

  const texture = useMemo(() => {
    const nextTexture = new CanvasTexture(snapshotCanvas);
    nextTexture.colorSpace = SRGBColorSpace;
    nextTexture.generateMipmaps = true;
    nextTexture.minFilter = LinearMipmapLinearFilter;
    nextTexture.magFilter = LinearFilter;
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy?.() ?? 1;
    nextTexture.anisotropy = Math.min(maxAnisotropy, 16);
    nextTexture.needsUpdate = true;
    return nextTexture;
  }, [gl, snapshotCanvas]);

  useEffect(() => {
    invalidate();
  }, [invalidate, sceneDebug]);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    if (!EXIT_SCENE_DEBUG || freeLookBootedRef.current) return;
    freeLookBootedRef.current = true;
    camera.position.copy(layout.farPosition);
    camera.up.copy(layout.farUp);
    camera.lookAt(layout.orbitTarget);
    if (!enteredRef.current) {
      enteredRef.current = true;
      onEntered();
    }
    invalidate();
  }, [
    camera,
    invalidate,
    layout.farPosition,
    layout.farUp,
    layout.orbitTarget,
    onEntered,
  ]);

  useEffect(() => {
    phaseStartedAtRef.current = performance.now();
    if (phase === "returning") {
      returnStartRef.current.copy(camera.position);
      returnStartUpRef.current.copy(camera.up);
      returnStartCurtainsProgressRef.current = currentCurtainsProgressRef.current;
      returnedRef.current = false;
    }
    invalidate();
  }, [camera, invalidate, phase]);

  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden) invalidate();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [invalidate]);

  useEffect(() => {
    gl.setClearColor(new Color("#10141b"), 1);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFSoftShadowMap;

    // R3F calls forceContextLoss() ~500ms after unmount, which logs
    // "WebGLRenderer: Context Lost." Replace it with dispose-only cleanup.
    const renderer = gl as typeof gl & {
      forceContextLoss: () => void;
      __exitScenePatched?: boolean;
    };
    if (!renderer.__exitScenePatched) {
      renderer.__exitScenePatched = true;
      renderer.forceContextLoss = () => {
        try {
          renderer.dispose();
        } catch {
          // Renderer may already be torn down.
        }
      };
    }
  }, [gl]);

  useFrame((state, delta) => {
    if (document.hidden) return;

    if (!firstFrameRef.current) {
      firstFrameRef.current = true;
      phaseStartedAtRef.current = performance.now();
      onFirstFrame();
    }

    // Virtual screen stays locked to the CRT glass — only the camera flies.
    // Scaling the plane independently was what made the black model screen show.
    screenRef.current?.scale.set(layout.displayWidth, layout.displayHeight, 1);

    const duration = reducedMotion
      ? REDUCED_MOTION_DURATION_MS
      : phase === "returning"
        ? RETURN_DURATION_MS
        : ENTER_DURATION_MS;
    const elapsed = performance.now() - phaseStartedAtRef.current;
    const rawProgress = MathUtils.clamp(elapsed / duration, 0, 1);
    const progress = easeInOutCubic(rawProgress);

    const openProgress =
      phase === "entering"
        ? progress
        : phase === "returning"
          ? returnStartCurtainsProgressRef.current * (1 - progress)
          : 1;

    currentCurtainsProgressRef.current = openProgress;
    onCurtainsProgress(openProgress);

    if (phase === "entering" || phase === "returning") {
      const isEntering = phase === "entering";
      const from = isEntering ? layout.nearPosition : returnStartRef.current;
      const to = isEntering ? layout.farPosition : layout.nearPosition;
      const lookFrom = isEntering ? layout.nearTarget : layout.orbitTarget;
      const lookTo = isEntering ? layout.orbitTarget : layout.nearTarget;
      const upFrom = isEntering ? layout.nearUp : returnStartUpRef.current;
      const upTo = isEntering ? layout.farUp : layout.nearUp;

      state.camera.position.lerpVectors(from, to, progress);
      state.camera.up.lerpVectors(upFrom, upTo, progress).normalize();
      state.camera.lookAt(
        lookScratchRef.current.lerpVectors(lookFrom, lookTo, progress),
      );

      if (rawProgress < 1) {
        invalidate();
        return;
      }

      if (isEntering && !enteredRef.current) {
        enteredRef.current = true;
        onEntered();
      }

      if (!isEntering && !returnedRef.current) {
        returnedRef.current = true;
        window.requestAnimationFrame(() => onReturned());
      }
      return;
    }

    // OrbitControls owns the camera in DEV while exploring.
    if (EXIT_SCENE_DEBUG) return;

    const target = cameraTargetRef.current;
    const targetYaw = target ? target.yaw : 0;
    const targetPitch = target ? target.pitch : 0;

    currentYawRef.current = MathUtils.damp(
      currentYawRef.current,
      targetYaw,
      14,
      delta,
    );
    currentPitchRef.current = MathUtils.damp(
      currentPitchRef.current,
      targetPitch,
      14,
      delta,
    );

    state.camera.position.set(
      Math.sin(currentYawRef.current) * layout.orbitRadius,
      layout.farPosition.y + currentPitchRef.current * 2.1,
      Math.cos(currentYawRef.current) * layout.orbitRadius,
    );
    state.camera.up.copy(layout.farUp);
    state.camera.lookAt(layout.orbitTarget);

    if (
      Math.abs(currentYawRef.current - targetYaw) > 0.0001 ||
      Math.abs(currentPitchRef.current - targetPitch) > 0.0001
    ) {
      invalidate();
    }
  });

  return (
    <>
      <RoomPrimitives lamp={sceneDebug.lamp} lights={sceneDebug.lights} />
      {showProjector && <ProjectorScreen projection={projection} debug={sceneDebug.projector} />}
      <group position={[0, DESK_TOP_Y, MAC_Z]}>
        <primitive
          object={macintosh.object}
          dispose={null}
          onClick={EXIT_SCENE_DEBUG ? undefined : onMacClick}
        />
      </group>
      <group
        position={[layout.screenX, layout.screenY, layout.screenZ]}
        rotation={[layout.rotX, layout.rotY, layout.rotZ]}
      >
        <mesh
          ref={screenRef}
          onClick={EXIT_SCENE_DEBUG ? undefined : onMacClick}
          scale={[layout.displayWidth, layout.displayHeight, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {sceneDebug.lights.spotIntensity > 0 && (
          <ScreenSpotLight
            color={sceneDebug.lights.fillColor}
            intensity={sceneDebug.lights.spotIntensity}
            distance={sceneDebug.lights.spotDistance}
            position={sceneDebug.lights.fillOffset}
            showHelper={EXIT_SCENE_DEBUG && sceneDebug.lights.showHelpers}
            helperSize={sceneDebug.lights.helperSize}
          />
        )}
        {sceneDebug.lights.pointIntensity > 0 && (
          <DebugPointLight
            color={sceneDebug.lights.fillColor}
            intensity={sceneDebug.lights.pointIntensity}
            distance={sceneDebug.lights.pointDistance}
            position={sceneDebug.lights.fillOffset}
            showHelper={EXIT_SCENE_DEBUG && sceneDebug.lights.showHelpers}
            helperSize={sceneDebug.lights.helperSize}
          />
        )}
      </group>
      {EXIT_SCENE_DEBUG && phase === "exploring" && (
        <DevOrbitControls target={layout.orbitTarget} />
      )}
    </>
  );
}

export function ExitSceneOverlay({
  projection,
  snapshotCanvas,
  reducedMotion,
  onReady,
  onComplete,
  onFailure,
}: ExitSceneOverlayProps) {
  const isProjection = !!projection;
  const [macintosh, setMacintosh] = useState<MacintoshModel | null>(null);
  const [phase, setPhase] = useState<ScenePhase>("entering");
  const cameraTargetRef = useRef<CameraInput>({ yaw: 0, pitch: 0 });
  const invalidateRef = useRef<(() => void) | null>(null);

  const handleRegisterInvalidate = useCallback((inv: () => void) => {
    invalidateRef.current = inv;
  }, []);
  const [sceneDebug, setSceneDebug] = useState<ExitSceneDebugState>(
    DEFAULT_EXIT_SCENE_DEBUG,
  );
  const [hideSnapshot, setHideSnapshot] = useState(false);
  const [snapshotInstant, setSnapshotInstant] = useState(false);
  const [stageFrame, setStageFrame] = useState(() => getStageViewport());
  const curtainLeftRef = useRef<HTMLDivElement>(null);
  const curtainRightRef = useRef<HTMLDivElement>(null);
  const curtainTopRef = useRef<HTMLDivElement>(null);
  const curtainBottomRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);
  const failureRef = useRef(onFailure);

  const handleCurtainsProgress = useCallback((openProgress: number) => {
    const p = MathUtils.clamp(openProgress, 0, 1);
    const leftEl = curtainLeftRef.current;
    const rightEl = curtainRightRef.current;
    const topEl = curtainTopRef.current;
    const bottomEl = curtainBottomRef.current;

    if (leftEl) leftEl.style.transform = `translate3d(-${p * 100}%, 0, 0)`;
    if (rightEl) rightEl.style.transform = `translate3d(${p * 100}%, 0, 0)`;
    if (topEl) topEl.style.transform = `translate3d(0, -${p * 100}%, 0)`;
    if (bottomEl) bottomEl.style.transform = `translate3d(0, ${p * 100}%, 0)`;
  }, []);

  useEffect(() => {
    failureRef.current = onFailure;
  }, [onFailure]);

  useEffect(() => {
    if (isProjection) return;
    soundManager.startRetroBeat();
    return () => {
      soundManager.stopRetroBeat();
    };
  }, [isProjection]);

  useEffect(() => {
    if (phase === "returning") {
      soundManager.stopRetroBeat();
    }
  }, [phase]);

  useEffect(() => {
    const syncStage = () => setStageFrame(getStageViewport());
    syncStage();
    window.addEventListener("resize", syncStage);
    return () => window.removeEventListener("resize", syncStage);
  }, []);

  useEffect(() => {
    let cancelled = false;

    preloadMacintoshModel()
      .then((loadedModel) => {
        if (cancelled) return;
        setMacintosh(loadedModel);
      })
      .catch((error) => {
        console.error("Exit scene model failed to load:", error);
        if (!cancelled) failureRef.current();
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || phase === "returning") return;
      event.preventDefault();
      event.stopPropagation();
      setPhase("returning");
    };
    const handleResize = () => onComplete();

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [onComplete, phase]);

  const handleFirstFrame = useCallback(() => {
    if (readyRef.current) return;

    readyRef.current = true;
    onReady();
    window.requestAnimationFrame(() => setHideSnapshot(true));
  }, [onReady]);

  const handleReturned = useCallback(() => {
    // Instantly cover the WebGL view with the 2D snapshot (no fade through the
    // dark room clear-color), then hand control back to the live desktop.
    setSnapshotInstant(true);
    setHideSnapshot(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => onComplete());
    });
  }, [onComplete]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (EXIT_SCENE_DEBUG || phase !== "exploring") return;

    const width = window.innerWidth || 1024;
    const height = window.innerHeight || 768;
    const normX = (event.clientX - width / 2) / (width / 2);
    const normY = (event.clientY - height / 2) / (height / 2);

    const SENSITIVITY = 1.6;
    const MAX_YAW = MathUtils.degToRad(42);
    const MAX_PITCH = MathUtils.degToRad(18);

    cameraTargetRef.current = {
      yaw: MathUtils.clamp(-normX * SENSITIVITY * MAX_YAW, -MAX_YAW, MAX_YAW),
      pitch: MathUtils.clamp(normY * SENSITIVITY * MAX_PITCH, -MAX_PITCH, MAX_PITCH),
    };
    invalidateRef.current?.();
  };

  const handleClick = useCallback(() => {
    if (EXIT_SCENE_DEBUG || phase !== "exploring") return;
    setPhase("returning");
  }, [phase]);

  const rightWidth = Math.max(
    0,
    (typeof window !== "undefined" ? window.innerWidth : 1024) -
      (stageFrame.left + stageFrame.width),
  );
  const bottomHeight = Math.max(
    0,
    (typeof window !== "undefined" ? window.innerHeight : 768) -
      (stageFrame.top + stageFrame.height),
  );

  return (
    <div
      className={s.shell}
      data-exit-scene=""
      role="dialog"
      aria-label="A low-poly room with a Macintosh computer"
      onPointerMove={handlePointerMove}
      onClick={isProjection ? undefined : handleClick}
    >
      {macintosh && (
        <Suspense fallback={null}>
          <Canvas
            className={s.canvas}
            shadows
            camera={{
              fov: CAMERA_FOV,
              near: 0.05,
              far: 30,
              position: (() => {
                const crt = sceneDebug.crt;
                const tiltX =
                  macintosh.screen.rotX + MathUtils.degToRad(crt.tiltXDeg);
                const tiltY =
                  macintosh.screen.rotY + MathUtils.degToRad(crt.tiltYDeg);
                const tiltZ =
                  macintosh.screen.rotZ + MathUtils.degToRad(crt.tiltZDeg);
                const localOffset = new Vector3(
                  crt.offsetX,
                  crt.offsetY,
                  crt.offsetZ,
                ).applyEuler(new Euler(tiltX, tiltY, tiltZ, "XYZ"));
                const center = new Vector3(
                  macintosh.screen.x + localOffset.x,
                  DESK_TOP_Y + macintosh.screen.y + localOffset.y,
                  MAC_Z + macintosh.screen.z + localOffset.z,
                );
                const canvasHeight =
                  typeof window !== "undefined" ? window.innerHeight : 768;
                const distance = getNearDistance(
                  macintosh.screen.height * crt.heightScale,
                  canvasHeight,
                  stageFrame.height,
                );
                const { normal } = getScreenBasis(tiltX, tiltY, tiltZ);
                const near = center.addScaledVector(normal, distance);
                return [near.x, near.y, near.z] as [
                  number,
                  number,
                  number,
                ];
              })(),
            }}
            dpr={[1, 2]}
            frameloop={EXIT_SCENE_DEBUG ? "always" : "demand"}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
            }}
          >
            <RoomScene
              projection={projection}
              cameraTargetRef={cameraTargetRef}
              macintosh={macintosh}
              onCurtainsProgress={handleCurtainsProgress}
              onEntered={() => setPhase("exploring")}
              onFirstFrame={handleFirstFrame}
              onMacClick={handleClick}
              onRegisterInvalidate={handleRegisterInvalidate}
              onReturned={handleReturned}
              phase={phase}
              reducedMotion={reducedMotion}
              sceneDebug={sceneDebug}
              snapshotCanvas={snapshotCanvas}
              stageFrame={stageFrame}
            />
          </Canvas>
        </Suspense>
      )}

      {/* Snapshot frame matching 2D stage dimensions */}
      <div
        className={s.snapshotFrame}
        style={{
          left: stageFrame.left,
          top: stageFrame.top,
          width: stageFrame.width,
          height: stageFrame.height,
        }}
      >
        <SnapshotLayer
          canvas={snapshotCanvas}
          hidden={hideSnapshot}
          instant={snapshotInstant}
        />
      </div>

      {/* Letterbox / Pillarbox curtains that slide open in sync with camera */}
      <div
        ref={curtainLeftRef}
        className={`${s.curtain} ${s.curtainLeft}`}
        style={{ width: Math.ceil(stageFrame.left) }}
        aria-hidden="true"
      />
      <div
        ref={curtainRightRef}
        className={`${s.curtain} ${s.curtainRight}`}
        style={{ width: Math.ceil(rightWidth) }}
        aria-hidden="true"
      />
      <div
        ref={curtainTopRef}
        className={`${s.curtain} ${s.curtainTop}`}
        style={{ height: Math.ceil(stageFrame.top) }}
        aria-hidden="true"
      />
      <div
        ref={curtainBottomRef}
        className={`${s.curtain} ${s.curtainBottom}`}
        style={{ height: Math.ceil(bottomHeight) }}
        aria-hidden="true"
      />

      {!projection && <MacButton
        className={s.returnButton}
        onClick={() => setPhase("returning")}
      >
        Return to desktop
      </MacButton>}

      {EXIT_SCENE_DEBUG && ExitSceneLeva && (
        <Suspense fallback={null}>
          <div
            className={s.levaContainer}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <ExitSceneLeva onChange={setSceneDebug} />
          </div>
        </Suspense>
      )}
    </div>
  );
}
