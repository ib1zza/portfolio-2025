import * as THREE from "three";
import { boatAt } from "../island";
import { batch } from "./environmentParts";

const black = 0x000000, white = 0xffffff;

function hull() {
  const deck = [[-27, -5], [-22, -9], [16, -10.5], [23, -6.5], [27, 0],
    [23, 6.5], [16, 10.5], [-22, 9], [-27, 5]];
  const vertices: number[] = [];
  const colors: number[] = [];
  const rings = [[0, .9, .74], [3.55, .955, .89], [4.45, .968, .91], [7, 1, 1]];
  function vertex(i: number, ring: number, tint: number) {
    const [x, z] = deck[i];
    const [y, a, b] = rings[ring];
    vertices.push(x * a, y, z * b);
    colors.push(tint, tint, tint);
  }
  for (let i = 0; i < deck.length; i++) {
    const j = (i + 1) % deck.length;
    for (let r = 0; r < rings.length - 1; r++) {
      const t = r === 1 ? 1 : 0;
      vertex(i, r, t); vertex(j, r, t); vertex(i, r + 1, t);
      vertex(i, r + 1, t); vertex(j, r, t); vertex(j, r + 1, t);
    }
    vertex(i, 3, 1); vertex(j, 3, 1);
    vertices.push(0, 7, 0);
    colors.push(1, 1, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

export function addFerry(scene: THREE.Scene, night: boolean) {
  const boat = new THREE.Group();
  scene.add(boat);
  boat.scale.setScalar(1 / 7.5);
  boat.add(hull());
  const cabin = batch(new THREE.BoxGeometry());
  const box = cabin.add;
  box(white, -2.5, 13, 0, 31, 12, 12, true);
  box(white, -2.5, 19.35, 0, 33, .7, 14, true);
  box(white, 7, 20, 0, 6, .6, 7, true);
  box(black, -25, 7.15, 0, .8, .26, 6);
  for (const sign of [-1, 1]) {
    box(black, -2.5, 13.5, 3 * sign, 31.3, 5, 4);
    if (night) box(white, -2.5, 13.5, 3 * sign, 31.6, 2, 2);
  }
  cabin.build(boat).material.vertexColors = false;
  const stack = batch(new THREE.CylinderGeometry(.5, .5, 1, 16));
  stack.add(black, -8, 23.5, 0, 4.5, 9, 4.5);
  stack.add(white, -8, 25, 0, 4.65, 1, 4.65);
  stack.add(black, -8, 28, 0, 6, 1.4, 6);
  stack.build(boat).material.vertexColors = false;
  const windows = batch(new THREE.CylinderGeometry(.5, .5, 1, 16).rotateX(Math.PI / 2));
  for (const x of [-14, -8, -2, 4, 10]) {
    windows.add(black, x, 13, 0, 4.2, 4.2, 12.35);
    const d = night ? 2.7 : 1.1;
    windows.add(white, x, 13, 0, d, d, 12.6);
  }
  windows.build(boat).material.vertexColors = false;
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshBasicMaterial(), 8);
  const wake = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ color: night ? white : black }), 10);
  boat.add(puffs, wake);
  // Cover a full drift cycle in boat coordinates, including the largest puff and wave.
  puffs.boundingSphere = new THREE.Sphere(new THREE.Vector3(-13.5, 35.5, 0), 11);
  wake.boundingSphere = new THREE.Sphere(new THREE.Vector3(-34.5, .38, 0), 21);
  const transform = new THREE.Object3D();
  for (let i = 0; i < 8; i++) puffs.setColorAt(i, new THREE.Color(i % 2 ? white : black));
  return (time: number) => {
    const { x, y, dx } = boatAt(time);
    boat.position.set((x + 2 * y) / 15, -1.96 + .034 * Math.sin(time * 1.5), (2 * y - x) / 15);
    boat.rotation.y = (x > 0 ? Math.PI / 2 : 0) + (dx < 0 ? Math.PI : 0);
    for (let i = 0; i < 4; i++) {
      const age = (time * 1.3 + i * .25) % 1;
      const r = 1 + age * 1.5;
      transform.position.set(-8 - age * 11, 30 + age * 11, Math.sin(age * 5) * 2);
      transform.scale.setScalar(r);
      transform.updateMatrix();
      puffs.setMatrixAt(2 * i, transform.matrix);
      transform.scale.set(r - .75, r - .75, age > .27 ? r + .26 : .1);
      transform.updateMatrix();
      puffs.setMatrixAt(2 * i + 1, transform.matrix);
    }
    transform.scale.set(4.5, .14, .8);
    for (let i = 0; i < 10; i++) {
      const drift = (time * 8 + Math.floor(i / 2) * 5) % 25;
      transform.position.set(-22 - drift, .38, (i % 2 ? 1 : -1) * (4 + drift * .28));
      transform.updateMatrix();
      wake.setMatrixAt(i, transform.matrix);
    }
    wake.instanceMatrix.needsUpdate = puffs.instanceMatrix.needsUpdate = true;
  };
}
