import { DynamicDrawUsage, Frustum, Matrix4, type Camera, type InstancedMesh } from "three";

// The street trees share a draw call, so Three's usual culling only rejects the entire island.
export function visibleInstances(mesh: InstancedMesh) {
  const matrices = mesh.instanceMatrix.clone();
  const colors = mesh.instanceColor?.clone();
  const transform = new Matrix4();
  mesh.geometry.computeBoundingSphere();
  const bounds = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, transform);
    return mesh.geometry.boundingSphere!.clone().applyMatrix4(transform);
  });
  const indices = Int32Array.from(bounds, (_, i) => i);
  const frustum = new Frustum();
  const previous = new Matrix4();
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.instanceColor?.setUsage(DynamicDrawUsage);

  return (camera: Camera) => {
    transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (previous.equals(transform)) return;
    previous.copy(transform);
    frustum.setFromProjectionMatrix(transform);
    let count = 0;
    let changed = false;
    for (let i = 0; i < bounds.length; i++) {
      if (!frustum.intersectsSphere(bounds[i])) continue;
      if (indices[count] !== i) {
        indices[count] = i;
        mesh.instanceMatrix.copyAt(count, matrices, i);
        if (colors) mesh.instanceColor!.copyAt(count, colors, i);
        changed = true;
      }
      count++;
    }
    mesh.count = count;
    if (changed) {
      mesh.instanceMatrix.needsUpdate = true;
      if (colors) mesh.instanceColor!.needsUpdate = true;
    }
  };
}
