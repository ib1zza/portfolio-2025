import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Scene, SphereGeometry } from "three";
import { expect, it } from "vitest";
import { addFerry } from "./environmentFerry";
import { visibleInstances } from "./visibleInstances";

it("retains edge silhouettes, restores color with position, and skips unchanged uploads", () => {
  const mesh = new InstancedMesh(new SphereGeometry(.5), new MeshBasicMaterial(), 3);
  const transform = new Matrix4();
  const tint = new Color();
  for (const [i, x] of [-8, 0, 5.4].entries()) {
    mesh.setMatrixAt(i, transform.makeTranslation(x, 0, -5));
    mesh.setColorAt(i, tint.setRGB(i / 2, 0, 0));
  }
  const camera = new PerspectiveCamera(90, 1, .1, 100);
  const cull = visibleInstances(mesh);
  cull(camera);
  expect(mesh.count).toBe(2);
  mesh.getColorAt(0, tint);
  expect(tint.r).toBe(.5);
  const version = mesh.instanceMatrix.version;
  cull(camera);
  expect(mesh.instanceMatrix.version).toBe(version);
  camera.rotation.y = Math.PI;
  camera.updateMatrixWorld();
  cull(camera);
  expect(mesh.count).toBe(0);
  camera.rotation.y = 0;
  camera.aspect = 2;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  cull(camera);
  expect(mesh.count).toBe(3);
  for (const [i, x] of [-8, 0, 5.4].entries()) {
    mesh.getMatrixAt(i, transform);
    mesh.getColorAt(i, tint);
    expect(transform.elements[12]).toBeCloseTo(x);
    expect(tint.r).toBe(i / 2);
  }
});

it("keeps all smoke and wake vertices inside the ferry bounds throughout a drift cycle", () => {
  const scene = new Scene();
  const update = addFerry(scene, false);
  const moving: InstancedMesh[] = [];
  scene.traverse((part) => {
    if (part instanceof InstancedMesh && part.boundingSphere) moving.push(part);
  });
  expect(moving).toHaveLength(2);
  for (const mesh of moving) mesh.geometry.computeBoundingSphere();
  const transform = new Matrix4();
  for (let frame = 0; frame < 200; frame++) {
    update(frame / 60);
    for (const mesh of moving) {
      const bounds = mesh.boundingSphere!;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, transform);
        const part = mesh.geometry.boundingSphere!.clone().applyMatrix4(transform);
        expect(part.center.distanceTo(bounds.center) + part.radius).toBeLessThan(bounds.radius);
      }
    }
  }
});
