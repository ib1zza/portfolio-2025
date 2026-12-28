import { act } from "react";
import { createRoot, extend } from "@react-three/fiber";
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";

import type { ProjectModel } from "../../data/portfolio";
import { ModelScene } from "./ProjectModelViewer";

const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@react-three/fiber", async (importOriginal) => ({
  ...await importOriginal<typeof import("@react-three/fiber")>(),
  useLoader: load,
}));
extend(THREE);

async function renderScene(model: ProjectModel) {
  const scene = new THREE.Scene();
  const root = createRoot(document.createElement("canvas"));
  await root.configure({
    scene,
    frameloop: "never",
    gl: { render: vi.fn(), setPixelRatio: vi.fn(), setSize: vi.fn() } as unknown as THREE.WebGLRenderer,
  });
  const render = (wireframe?: boolean) => act(async () => {
    root.render(
      <ModelScene
        model={model}
        wireframe={wireframe}
        isActive={false}
        rotationRef={{ current: { x: 0, y: 0 } }}
        isDraggingRef={{ current: false }}
      />,
    );
  });
  await render(false);
  return { scene, render, unmount: () => act(async () => root.unmount()) };
}

describe("project model wireframe", () => {
  it("switches all three GLB instances in place and releases only derived edge buffers", async () => {
    const source = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);
    const sourceMaterial = new THREE.MeshBasicMaterial();
    const original = new THREE.Mesh(geometry, sourceMaterial);
    source.add(original);
    load.mockReturnValue({ scene: source });
    const disposeSource = vi.spyOn(geometry, "dispose");
    const { scene, render, unmount } = await renderScene({
      kind: "macintosh", label: "Computer", src: "/base.glb",
      extras: [{ src: "/extra.glb", position: [1, 0, 0] }],
      logo: { src: "/logo.glb", position: [0, 1, 0] },
    });

    const surfaces: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [];
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) surfaces.push(object);
    });
    expect(surfaces).toHaveLength(3);
    const drawings = surfaces.map((mesh) => mesh.children[0] as THREE.LineSegments);
    expect(drawings.every((drawing) => drawing.isLineSegments)).toBe(true);
    expect(surfaces.every((mesh) => mesh.material.visible && mesh.geometry === geometry)).toBe(true);
    const releaseEdges = vi.spyOn(drawings[0].geometry, "dispose");
    const bounds = new THREE.Box3().setFromObject(scene);

    await render(true);
    expect(surfaces.every((mesh, i) => !mesh.material.visible && mesh.children[0] === drawings[i])).toBe(true);
    expect(new THREE.Box3().setFromObject(scene).equals(bounds)).toBe(true);
    await render(false);
    expect(surfaces.every((mesh) => mesh.material.visible)).toBe(true);

    await unmount();
    expect(releaseEdges).toHaveBeenCalledTimes(1);
    expect(disposeSource).not.toHaveBeenCalled();
    expect(source.children).toEqual([original]);
    expect(original.children).toHaveLength(0);
    expect(original.material).toBe(sourceMaterial);
  });

  it("keeps procedural printer blocks outlined in documents and opens the same geometry into wireframe", async () => {
    const { scene, render, unmount } = await renderScene({ kind: "printer", label: "Printer" });
    await render();
    const blocks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.children.length) blocks.push(object);
    });
    expect(blocks).toHaveLength(5);
    expect(blocks.every((block) => block.material.isMeshBasicMaterial && block.material.visible)).toBe(true);
    await render(true);
    for (const block of blocks) {
      const wire = block.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      expect(block.material.visible).toBe(false);
      expect(wire.material.wireframe).toBe(true);
      expect(wire.geometry).toBe(block.geometry);
      expect(wire.scale.toArray()).toEqual([1, 1, 1]);
    }
    await unmount();
  });
});
