import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import clsx from "clsx";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  Box3,
  EdgesGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from "three";
import type { BufferGeometry, Group, Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { ProjectModel } from "../../data/portfolio";
import { useDocumentVisible } from "../../hooks/useDocumentVisible";
import { getAssetPath } from "../../utils/assets";
import s from "./ProjectModelViewer.module.scss";

interface ProjectModelViewerProps {
  className?: string;
  isActive: boolean;
  model: ProjectModel;
  wireframe?: boolean;
  size?: "default" | "large";
  onResetCamera?: (reset: () => void) => void;
}

interface ModelSceneProps {
  wireframe?: boolean;
  isActive: boolean;
  model: ProjectModel;
  rotationRef: RotationRef;
  isDraggingRef: BooleanRef;
}

interface RotationState {
  x: number;
  y: number;
}

interface RotationRef {
  current: RotationState;
}

interface BooleanRef {
  current: boolean;
}

type ModelLogo = NonNullable<ProjectModel["logo"]>;
type ModelExtra = NonNullable<ProjectModel["extras"]>[number];

const white = "#ffffff";
const black = "#000000";
const faceOffset = {
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
};
const paperMaterial = new MeshBasicMaterial({ color: white, ...faceOffset });
const shadedPaperMaterial = new MeshLambertMaterial({
  color: white,
  flatShading: true,
  ...faceOffset,
});
const hiddenMaterial = new MeshBasicMaterial({ visible: false });
const triangleMaterial = new MeshBasicMaterial({ color: black, wireframe: true });
const creaseMaterial = new LineBasicMaterial({ color: "#484848" });

const getModelSources = (model: ProjectModel) =>
  [
    model.src,
    model.logo?.src,
    ...(model.extras?.map((extra) => extra.src) ?? []),
  ]
    .filter((src): src is string => Boolean(src))
    .map(getAssetPath);

const prepareModelClone = (scene: Object3D, targetScale: number) => {
  const object = scene.clone(true);

  const box = new Box3().setFromObject(object);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const maxSize = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetScale / maxSize;

  object.scale.setScalar(scale);
  object.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

  return object;
};

const getGeometry = (type: "sphere" | "cone" | "cylinder") => {
  if (type === "sphere") return <sphereGeometry args={[1, 8, 6]} />;
  if (type === "cone") return <coneGeometry args={[1, 1.8, 4]} />;

  return <cylinderGeometry args={[0.55, 0.55, 1, 8]} />;
};

function Block({
  position,
  scale,
}: {
  position: [number, number, number];
  scale: [number, number, number];
}) {
  return (
    <mesh position={position} scale={scale} material={paperMaterial}>
      <boxGeometry />
    </mesh>
  );
}

function Shape({
  type,
  position,
  scale,
}: {
  type: "sphere" | "cone" | "cylinder";
  position: [number, number, number];
  scale: [number, number, number];
}) {
  return (
    <mesh position={position} scale={scale} material={paperMaterial}>
      {getGeometry(type)}
    </mesh>
  );
}

function ToothModel() {
  return (
    <group>
      <Shape
        type="sphere"
        position={[-0.45, 0.35, 0]}
        scale={[0.65, 0.5, 0.55]}
      />
      <Shape
        type="sphere"
        position={[0.45, 0.35, 0]}
        scale={[0.65, 0.5, 0.55]}
      />
      <Shape
        type="cone"
        position={[-0.32, -0.55, 0]}
        scale={[0.34, 0.8, 0.34]}
      />
      <Shape
        type="cone"
        position={[0.32, -0.55, 0]}
        scale={[0.34, 0.8, 0.34]}
      />
    </group>
  );
}

function ShirtModel() {
  return (
    <group>
      <Block position={[0, 0, 0]} scale={[1.25, 1.05, 0.25]} />
      <Block position={[-0.95, 0.25, 0]} scale={[0.55, 0.35, 0.25]} />
      <Block position={[0.95, 0.25, 0]} scale={[0.55, 0.35, 0.25]} />
      <Block position={[0, 0.74, 0]} scale={[0.42, 0.26, 0.28]} />
    </group>
  );
}

function PrinterModel() {
  return (
    <group>
      <Block position={[0, -0.55, 0]} scale={[1.45, 0.28, 0.75]} />
      <Block position={[-0.7, 0.1, 0]} scale={[0.18, 1.1, 0.18]} />
      <Block position={[0.7, 0.1, 0]} scale={[0.18, 1.1, 0.18]} />
      <Block position={[0, 0.68, 0]} scale={[1.55, 0.18, 0.18]} />
      <Block position={[0, 0.22, 0]} scale={[0.5, 0.28, 0.32]} />
    </group>
  );
}

function ChatModel() {
  return (
    <group>
      <Block position={[0, 0.12, 0]} scale={[1.45, 0.82, 0.22]} />
      <Shape
        type="cone"
        position={[-0.45, -0.55, 0]}
        scale={[0.32, 0.45, 0.22]}
      />
      <Block position={[-0.42, 0.18, 0.25]} scale={[0.16, 0.16, 0.08]} />
      <Block position={[0, 0.18, 0.25]} scale={[0.16, 0.16, 0.08]} />
      <Block position={[0.42, 0.18, 0.25]} scale={[0.16, 0.16, 0.08]} />
    </group>
  );
}

function KanbanModel() {
  return (
    <group>
      <Block position={[0, 0, 0]} scale={[1.65, 1.1, 0.12]} />
      <Block position={[-0.55, 0.15, 0.18]} scale={[0.38, 0.7, 0.08]} />
      <Block position={[0, -0.05, 0.18]} scale={[0.38, 0.7, 0.08]} />
      <Block position={[0.55, 0.2, 0.18]} scale={[0.38, 0.7, 0.08]} />
    </group>
  );
}

function ModelObject({ kind }: { kind: ProjectModel["kind"] }) {
  switch (kind) {
    case "tooth":
      return <ToothModel />;
    case "shirt":
      return <ShirtModel />;
    case "printer":
      return <PrinterModel />;
    case "chat-bubble":
      return <ChatModel />;
    case "kanban-board":
    default:
      return <KanbanModel />;
  }
}

function DownloadedObject({ src, scale = 2.2 }: { src: string; scale?: number }) {
  const gltf = useLoader(GLTFLoader, getAssetPath(src));
  const object = useMemo(
    () => prepareModelClone(gltf.scene, scale),
    [gltf.scene, scale],
  );

  return <primitive object={object} dispose={null} />;
}

function DownloadedModel({ model }: { model: ProjectModel }) {
  if (!model.src) return null;

  return (
    <group
      position={model.position ?? [0, 0, 0]}
      rotation={model.rotation ?? [0, 0, 0]}
    >
      <DownloadedObject src={model.src} scale={model.scale} />
    </group>
  );
}

function ExtraModel({ extra }: { extra: ModelExtra }) {
  return (
    <group
      position={extra.position ?? [0, 0, 0]}
      rotation={extra.rotation ?? [0, 0, 0]}
    >
      <DownloadedObject src={extra.src} scale={extra.scale} />
    </group>
  );
}

function RotatingLogo({ logo }: { logo: ModelLogo }) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    groupRef.current.rotation.y += delta * (logo.rotationSpeed ?? 0.6);
  });

  return (
    <group ref={groupRef} position={logo.position ?? [0, 1.15, 0]}>
      <DownloadedObject src={logo.src} scale={logo.scale ?? 0.8} />
    </group>
  );
}

export function ModelScene({
  isActive,
  model,
  rotationRef,
  isDraggingRef,
  wireframe,
}: ModelSceneProps) {
  const groupRef = useRef<Group>(null);

  const sceneRef = useRef<Group>(null);
  const surfaces = useRef<Mesh[]>([]);
  const documentStyle = wireframe === undefined;

  useLayoutEffect(() => {
    const meshes: Mesh[] = [];
    sceneRef.current?.traverse((object) => {
      if (object instanceof Mesh) meshes.push(object);
    });
    surfaces.current = meshes;

    const edgeGeometries = new Map<BufferGeometry, EdgesGeometry>();
    const drawings = meshes.map((mesh) => {
      const geometry = mesh.geometry;
      const triangleCount =
        (geometry.index?.count ?? geometry.attributes.position.count) / 3;
      let drawing: Mesh | LineSegments;
      // Subpixel triangles on curved hardware and extruded lettering merge into solid ink.
      if (!documentStyle && triangleCount > 180) {
        let edges = edgeGeometries.get(geometry);
        if (!edges) {
          edges = new EdgesGeometry(geometry, 12);
          edgeGeometries.set(geometry, edges);
        }
        drawing = edges.attributes.position.count
          ? new LineSegments(edges, creaseMaterial)
          : new Mesh(geometry, triangleMaterial);
      } else {
        drawing = new Mesh(geometry, triangleMaterial);
      }
      drawing.renderOrder = 1;
      mesh.add(drawing);
      return { mesh, drawing, originalMaterial: mesh.material };
    });

    return () => {
      drawings.forEach(({ mesh, drawing, originalMaterial }) => {
        mesh.remove(drawing);
        mesh.material = originalMaterial;
      });
      edgeGeometries.forEach((edges) => edges.dispose());
      surfaces.current = [];
    };
  }, [model, documentStyle]);

  useLayoutEffect(() => {
    const paper = documentStyle ? paperMaterial : shadedPaperMaterial;
    surfaces.current.forEach((mesh) => {
      mesh.material = wireframe ? hiddenMaterial : paper;
    });
  }, [model, wireframe, documentStyle]);

  useFrame((_, delta) => {
    if (!isActive || !groupRef.current) return;

    const targetRotation = rotationRef.current;
    const easing = isDraggingRef.current ? 0.45 : 0.12;

    if (!isDraggingRef.current) {
      targetRotation.y += delta * 0.15;
    }

    groupRef.current.rotation.y +=
      (targetRotation.y - groupRef.current.rotation.y) * easing;
    groupRef.current.rotation.x +=
      (targetRotation.x - groupRef.current.rotation.x) * easing;
  });

  return (
    <group ref={sceneRef}>
      {!documentStyle && (
        <>
          <ambientLight intensity={2.2} />
          <directionalLight position={[3, 5, 6]} intensity={1.4} />
        </>
      )}
      <group
        ref={groupRef}
        rotation={[rotationRef.current.x, rotationRef.current.y, 0]}
      >
        {model.src ? (
          <DownloadedModel model={model} />
        ) : (
          <ModelObject kind={model.kind} />
        )}
        {model.extras?.map((extra) => (
          <ExtraModel key={extra.src} extra={extra} />
        ))}
      </group>
      {model.logo && <RotatingLogo logo={model.logo} />}
    </group>
  );
}

export function ProjectModelViewer({
  className,
  isActive,
  model,
  size = "default",
  wireframe,
  onResetCamera,
}: ProjectModelViewerProps) {
  const rotationRef = useRef<RotationState>({ x: -0.15, y: 0.45 });
  const isDraggingRef = useRef(false);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    rotation: RotationState;
  } | null>(null);
  const modelSources = useMemo(() => getModelSources(model), [model]);
  const isDocumentVisible = useDocumentVisible();
  const shouldAnimate = isActive && isDocumentVisible;

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || hasBeenVisible) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      setHasBeenVisible(true);
      observer.disconnect();
    });

    observer.observe(viewer);

    return () => observer.disconnect();
  }, [hasBeenVisible]);

  useEffect(() => {
    if (!hasBeenVisible) return;

    modelSources.forEach((src) => {
      useLoader.preload(GLTFLoader, src);
    });
  }, [hasBeenVisible, modelSources]);

  useEffect(() => {
    if (onResetCamera) {
      onResetCamera(() => {
        rotationRef.current = { x: -0.15, y: 0.45 };
      });
    }
  }, [onResetCamera]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    isDraggingRef.current = true;
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      rotation: { ...rotationRef.current },
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;

    rotationRef.current = {
      x: start.rotation.x + (event.clientY - start.y) * 0.01,
      y: start.rotation.y + (event.clientX - start.x) * 0.01,
    };
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    isDraggingRef.current = false;
  };

  return (
    <div
      ref={viewerRef}
      className={clsx(s.viewer, s[size], className)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {hasBeenVisible ? (
        <Canvas
          className={s.canvas}
          camera={{ position: [0, 0.15, 4.2], fov: 35 }}
          dpr={1}
          frameloop={shouldAnimate ? "always" : "demand"}
          gl={{ antialias: false, powerPreference: "low-power" }}
        >
          <color attach="background" args={[white]} />
          <ModelScene
            isActive={shouldAnimate}
            model={model}
            wireframe={wireframe}
            rotationRef={rotationRef}
            isDraggingRef={isDraggingRef}
          />
        </Canvas>
      ) : (
        <div className={s.viewerFallback} />
      )}
      <div className={s.caption}>{model.label}</div>
    </div>
  );
}
