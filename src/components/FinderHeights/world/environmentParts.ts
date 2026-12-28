import * as THREE from "three";

export function batch(geometry: THREE.BufferGeometry) {
  const shape = new THREE.Object3D();
  const parts: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];
  const outline: number[] = [];
  const edges = new THREE.EdgesGeometry(geometry, 35);
  const corners = edges.getAttribute("position");
  const point = new THREE.Vector3();

  function add(
    color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, lined = false, rotation = 0,
  ) {
    shape.position.set(x, y, z);
    shape.scale.set(w, h, d);
    shape.rotation.z = rotation;
    shape.updateMatrix();
    parts.push({ matrix: shape.matrix.clone(), color: new THREE.Color(color) });
    if (lined) {
      for (let i = 0; i < corners.count; i++) {
        point.fromBufferAttribute(corners, i).applyMatrix4(shape.matrix);
        outline.push(point.x, point.y, point.z);
      }
    }
  }

  function build(parent: THREE.Object3D) {
    const normal = geometry.getAttribute("normal");
    const shades = [];
    for (let i = 0; i < normal.count; i++) {
      const l = 0.72 + normal.getY(i) * 0.28 - normal.getX(i) * 0.22;
      shades.push(l, l, l);
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
    const mesh = new THREE.InstancedMesh(
      geometry, new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      parts.length,
    );
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    parent.add(mesh);
    edges.dispose();
    if (outline.length) {
      const lines = new THREE.BufferGeometry();
      lines.setAttribute("position", new THREE.Float32BufferAttribute(outline, 3));
      parent.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x000000 })));
    }
    return mesh;
  }
  return { add, build };
}

export function pedestrians(scene: THREE.Scene, night: boolean) {
  const ink = 0x000000, paper = 0xffffff;
  const boxes = batch(new THREE.BoxGeometry());
  const spheres = batch(new THREE.SphereGeometry(.5, 12, 8));
  const coats = batch(new THREE.CylinderGeometry(.31, .54, 1, 10));
  const parasols = batch(new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2));
  const batches = [boxes, spheres, coats, parasols];
  const counts = [0, 0, 0, 0];
  const people = Array.from({ length: 18 }, (_, i) => {
    const row = Math.floor(i / 6) * 16 - 16;
    const back = i % 3 === 2;
    const style = i % 4;
    const parts: {
      shape: number; index: number; x: number; y: number; z: number;
      w: number; h: number; d: number; swing: number; angle: number;
    }[] = [];
    function piece(
      shape: number, color: number, x: number, y: number, z: number,
      w: number, h: number, d: number, swing = 0, angle = 0,
    ) {
      batches[shape].add(color, x, y, z, w, h, d);
      parts.push({ shape, index: counts[shape]++, x, y, z, w, h, d, swing, angle });
    }
    const black = night ? 0x171717 : ink;
    if (style === 3) {
      piece(0, ink, 0, 4, 0, 8.3, 3.8, 3.2);
      piece(0, paper, 0, 4, 0, 7.7, 3.2, 3.35);
      piece(0, ink, 3.9, 5.35, 0, 3.4, 2.8, 3.4);
      piece(0, ink, 5.45, 5, 0, 1.5, 1.4, 2.4);
      piece(0, ink, 2.87, 7.08, 0, 1.7, 2, 3, 0, .35);
      piece(0, ink, -5, 5.35, 0, .7, 3.8, .7, .5, .82);
      for (const sign of [-1, 1]) {
        piece(1, paper, 4.3, 5.97, sign * 1.72, .9, .9, .3);
        for (const x of [-2.7, 2.7]) {
          piece(0, ink, x, 1.75, sign * 1.04, 1, 3.5, 1, sign * Math.sign(x));
        }
      }
    } else {
      if (style === 1) {
        piece(2, black, 0, 7.9, 0, 4.2, 4.7, 4.4);
        piece(1, ink, -1.28, 11.73, 0, 3.38, 3.38, 3.38);
        piece(1, paper, .45, 12, 0, 3.64, 3.64, 3.64);
        piece(1, ink, .73, 12, 0, 3.32, 3.32, 3.91);
      } else {
        piece(0, ink, 0, 7.55, 0, 3.36, 4.46, 3.68);
        piece(0, paper, 0, 7.55, 0, 3.46, 3.8, 3.78);
        piece(1, black, .37, 12, 0, 3.46, 3.46, 3.46);
      }
      piece(0, ink, 0, 10.1, 0, 1.4, 1.4, 1.4);
      if (style === 0) {
        piece(0, ink, .22, 13.03, 0, 4.56, .91, 4.28);
        piece(0, ink, .1, 13.76, 0, 2.98, 1.1, 2.98);
        piece(0, paper, .1, 13.59, 0, 3, .19, 3);
      } else if (style === 2) {
        piece(0, ink, 3.3, 11.79, 1.4, .33, 6, .33);
        piece(0, ink, 2.3, 9.16, 1.4, 2.4, .65, .65);
        piece(3, ink, 2.8, 13.89, .6, 9.3, 6.14, 9.3);
        piece(3, paper, 2.8, 14.13, .6, 9, 6.1, 9);
        piece(0, ink, 2.8, 17.12, .6, .34, .84, .34);
        piece(3, ink, 2.8, 14.16, .6, .3, 6.26, 9.1);
        piece(3, ink, 2.8, 14.16, .6, 9.1, 6.26, .3);
      }
      for (const sign of [-1, 1]) {
        piece(1, paper, style === 1 ? 2.14 : 1.84, 12.21, sign * .72, .48, .55, .44);
        piece(0, ink, 0, 3.02, sign * .89, 1.12, 5.54, 1.12, sign);
        piece(0, ink, .36, .44, sign * .89, 1.92, .85, 1.17, sign * 2);
        if (style !== 2 || sign < 0) {
          piece(0, ink, 0, 8, sign * 2.14, 1.07, 3.87, .85, -sign);
          if (style === 1) piece(0, paper, 0, 8, sign * 2.58, .62, 3.38, .16, -sign);
        }
      }
    }
    return {
      parts, style, z: row + (back ? -4.95 : i % 2 ? 5.42 : 4.72),
      center: back ? 0 : i % 6 < 3 ? -8 : 8, range: back ? 21 : 4,
    };
  });

  const meshes = batches.map((b) => {
    const mesh = b.build(scene);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  });
  const heads = meshes[1];
  const distantHeads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.54), new THREE.MeshBasicMaterial(), heads.count);
  distantHeads.instanceColor = heads.instanceColor;
  distantHeads.instanceMatrix = heads.instanceMatrix;
  distantHeads.frustumCulled = false;
  scene.add(distantHeads);
  const transform = new THREE.Object3D();
  const unit = .12;
  let frame = -1;
  return (time: number, distant: boolean) => {
    distantHeads.visible = distant;
    heads.visible = !distant;
    const nextFrame = Math.floor(time * 15);
    if (distant && frame === nextFrame) return;
    frame = nextFrame;
    people.forEach(({ parts, center, range, z, style }, i) => {
      const travel = (time * (10 + i % 6) / 7.5 + i * 137 / 7.5) % (range * 4);
      const dir = travel < 2 * range ? 1 : -1;
      const x = center + range - Math.abs(2 * range - travel);
      const ground = Math.abs(Math.abs(x) - 8) < 1.5 ? -.08 : 0;
      const stride = Math.sin((time + i) * (style === 3 ? 15 : 10) + style * 1.3);
      for (const p of parts) {
        const bob = p.y > 5 && style !== 3 ? Math.abs(stride) * .65 : 0;
        const swing = stride * p.swing;
        const lift = p.y < 1 ? Math.max(swing * .5, 0) : 0;
        transform.position.set(x + dir * (p.x + swing) * unit, ground + (p.y + bob + lift) * unit, z + dir * p.z * unit);
        transform.rotation.z = dir * (p.angle + (Math.abs(p.swing) === 1 ? swing * .38 : 0));
        transform.scale.set(p.w * unit, p.h * unit, p.d * unit);
        transform.updateMatrix();
        meshes[p.shape].setMatrixAt(p.index, transform.matrix);
      }
    });
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
}
