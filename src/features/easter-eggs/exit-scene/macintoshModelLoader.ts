import {
  Box3,
  Euler,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Texture,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { getAssetPath } from "../../../utils/assets";

export const MACINTOSH_MODEL_PATH = "/models/low-poly_macintosh_plus.glb";
export const CASE_HEIGHT = 1.55;

export interface ScreenRect {
  caseFront: number;
  caseHeight: number;
  caseWidth: number;
  height: number;
  width: number;
  x: number;
  y: number;
  z: number;
  /** Radians — world orientation of the CRT glass mesh. */
  rotX: number;
  rotY: number;
  rotZ: number;
}

export interface MacintoshModel {
  object: Object3D;
  screen: ScreenRect;
}

export const disposeMaterial = (material: Material) => {
  Object.values(material).forEach((value) => {
    if (value instanceof Texture) value.dispose();
  });
  material.dispose();
};

export const disposeObject = (object: Object3D) => {
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return;

    child.geometry.dispose();
    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    materials.forEach(disposeMaterial);
  });
};

export const prepareMacintosh = (scene: Object3D): MacintoshModel => {
  const found = {
    screen: undefined as Mesh | undefined,
    computer: undefined as Mesh | undefined,
  };

  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return;

    if (/screen/i.test(child.name)) {
      // The baked CRT glass stays fixed in model space; our snapshot plane is
      // locked to the same bounds. Hiding the mesh prevents the black glass
      // from peeking out when the camera flies.
      child.visible = false;
      found.screen = child;
      return;
    }
    if (/Computer_Computer/i.test(child.name)) found.computer = child;

    child.castShadow = true;
    child.receiveShadow = true;

    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    const clonedMaterials = materials.map((material) => {
      const clone = material.clone();
      if (clone instanceof MeshStandardMaterial) {
        clone.flatShading = true;
        clone.roughness = 0.82;
        clone.metalness = 0;
      }
      return clone;
    });

    child.material = Array.isArray(child.material)
      ? clonedMaterials
      : clonedMaterials[0];
  });

  // This export is already Y-up with the CRT facing +Z.
  const pivot = new Group();
  pivot.add(scene);

  const measureBox = found.computer
    ? new Box3().setFromObject(found.computer)
    : new Box3().setFromObject(pivot);
  const measureSize = measureBox.getSize(new Vector3());
  const scale = CASE_HEIGHT / Math.max(measureSize.y, 0.001);
  pivot.scale.setScalar(scale);
  pivot.updateMatrixWorld(true);

  const fullBox = new Box3().setFromObject(pivot);
  const screenBox = found.screen
    ? new Box3().setFromObject(found.screen)
    : fullBox.clone();
  const screenCenter = screenBox.getCenter(new Vector3());

  // Anchor on the CRT glass so the snapshot stays centered in the viewport,
  // even though keyboard/mouse make the full AABB asymmetric.
  pivot.position.set(-screenCenter.x, -fullBox.min.y, -screenCenter.z);
  pivot.updateMatrixWorld(true);

  const seatedScreenBox = found.screen
    ? new Box3().setFromObject(found.screen)
    : new Box3().setFromObject(pivot);
  const seatedScreenCenter = seatedScreenBox.getCenter(new Vector3());
  const seatedScreenSize = seatedScreenBox.getSize(new Vector3());
  const seatedCaseBox = found.computer
    ? new Box3().setFromObject(found.computer)
    : new Box3().setFromObject(pivot);
  const seatedCaseSize = seatedCaseBox.getSize(new Vector3());

  // Match the glass mesh orientation — an axis-aligned plane at max.z leaves
  // the top edge floating out when the CRT face is tilted back.
  const screenQuat = new Quaternion();
  const screenScale = new Vector3(1, 1, 1);
  let width = seatedScreenSize.x;
  let height = seatedScreenSize.y;
  let rotX = 0;
  let rotY = 0;
  let rotZ = 0;
  const position = seatedScreenCenter.clone();

  if (found.screen) {
    found.screen.getWorldQuaternion(screenQuat);
    found.screen.getWorldScale(screenScale);
    const euler = new Euler().setFromQuaternion(screenQuat, "XYZ");
    rotX = euler.x;
    rotY = euler.y;
    rotZ = euler.z;

    found.screen.geometry.computeBoundingBox();
    const localBox = found.screen.geometry.boundingBox;
    if (localBox) {
      const localSize = localBox.getSize(new Vector3());
      width = Math.abs(localSize.x * screenScale.x);
      height = Math.abs(localSize.y * screenScale.y);
    }

    const normal = new Vector3(0, 0, 1).applyQuaternion(screenQuat).normalize();
    position.addScaledVector(normal, 0.006);
  } else {
    position.z = seatedScreenBox.max.z + 0.004;
  }

  return {
    object: pivot,
    screen: {
      caseFront: seatedCaseBox.max.z,
      caseHeight: seatedCaseSize.y,
      caseWidth: seatedCaseSize.x,
      height,
      width,
      x: position.x,
      y: position.y,
      z: position.z,
      rotX,
      rotY,
      rotZ,
    },
  };
};

let cachedModelPromise: Promise<MacintoshModel> | null = null;

export const preloadMacintoshModel = () => {
  if (!cachedModelPromise) {
    cachedModelPromise = new GLTFLoader()
      .loadAsync(getAssetPath(MACINTOSH_MODEL_PATH))
      .then((gltf) => prepareMacintosh(gltf.scene))
      .catch((error) => {
        cachedModelPromise = null;
        throw error;
      });
  }
  return cachedModelPromise;
};
