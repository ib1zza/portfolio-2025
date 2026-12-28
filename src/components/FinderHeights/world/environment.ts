import * as THREE from "three";
import { batch, pedestrians } from "./environmentParts";
import { harbor } from "./environmentHarbor";
import { visibleInstances } from "./visibleInstances";

export function addEnvironment(scene: THREE.Scene, night: boolean, camera: THREE.Camera) {
  const blocks = batch(new THREE.BoxGeometry());
  const edgeStripes = batch(new THREE.BoxGeometry());
  const hatching = batch(new THREE.PlaneGeometry().rotateX(-Math.PI / 2));
  const crowns = batch(new THREE.IcosahedronGeometry(.54));
  const spheres = batch(new THREE.SphereGeometry(.5, 12, 8));
  const box = blocks.add, ball = spheres.add;
  const black = 0x000000, white = 0xffffff;
  const paper = night ? black : white;
  const ink = night ? white : black;
  const grid = [-16, 0, 16];
  const edge = 396 / 15;
  const lines: number[] = [];
  function line(x: number, z: number, u: number, v: number, y = -.07) {
    lines.push(x, y, z, u, y, v);
  }

  function tree(x: number, z: number, y = 0) {
    box(black, x, y + .78, z, .26, 1.56, .26);
    crowns.add(black, x, y + 1.75, z, 1.25, 1.42, 1.25);
    crowns.add(white, x + .24, y + 2.03, z + .47, .38, .38, .38);
    for (const [offset, height, radius] of [[-3, 11, 5], [3, 12, 5], [0, 16, 6]]) {
      const px = x + offset * .126, py = y + height * .126;
      const d = radius * .252;
      ball(black, px, py, z, d, d, d);
      for (const sign of [-1, 1]) {
        const spot = night ? .23 : .39;
        ball(white, px - .13, py + .24, z + sign * (d / 2 - .11), spot, spot, spot);
      }
    }
  }

  function lamp(x: number, z: number) {
    box(ink, x, 1.27, z, .17, 2.7, .17);
    ball(ink, x, 2.64, z, 1, 1, 1);
    crowns.add(ink, x, 2.64, z, 1, 1, 1);
    crowns.add(paper, x + .24, 2.88, z + .24, .58, .58, .58);
    for (const sign of [-1, 1]) ball(paper, x, 2.64, z + sign * .405, .56, .56, .37);
  }

  box(black, 0, -1.02, 0, edge * 2, 1.88, edge * 2);
  box(paper, 0, -.1, 0, edge * 2, .04, edge * 2);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const r = edge - .045 - i * .2;
      line(-r, sign * r, r, sign * r);
      line(sign * r, -r, sign * r, r);
    }
    for (let i = -26; i <= 26; i += .67) {
      edgeStripes.add(white, i, -1.02, sign * edge, .15, 1.52, .028);
      edgeStripes.add(white, sign * edge, -1.02, i, .028, 1.52, .15);
    }
    for (const x of [-15, 0, 15]) lamp(x, sign * 25.89);
    for (const z of [-16, -8, 8, 16]) tree(sign * 25.89, z, -.08);
    for (let i = -22; i < 22; i += 1.6) {
      box(ink, sign * 8, -.073, i, .09, .01, .8);
      box(ink, i, -.073, sign * 8, .8, .01, .09);
    }
  }

  for (const z of grid) {
    for (const x of grid) {
      box(black, x, -.05, z, 13, .08, 12, true);
      box(white, x, -.024, z, 12.94, .048, 11.94);
      for (const sign of [-1, 1]) {
        for (let i = -6; i <= 6; i++) {
          hatching.add(black, x + i, .005, z + sign * 5.57, .22, 1, .041);
          if (Math.abs(i) < 6) hatching.add(black, x + sign * 6.08, .005, z + i, .041, 1, .22);
        }
      }
      for (let stripe = -3; stripe <= 3; stripe++) {
        if (x < 16) box(ink, x + 8 + stripe * .42, -.066, z + 4.9, .18, .008, 1.43);
        if (z < 16) box(ink, x + 5.46, -.066, z + 8 + stripe * .42, 1.35, .008, .18);
      }
      tree(x - 5.56, z + 3.64);
      tree(x + 5.56, z - 3.64);
      for (let i = 0; i < 12; i++) {
        const u = x + 5.04 + i * .092;
        for (let j = 0; j < 39; j++) {
          if ((i + j) % 2 === 0) hatching.add(black, u, .006, z - 4 + j * .21, .075, 1, .07);
        }
      }
    }
  }
  const border = new THREE.BufferGeometry();
  border.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  scene.add(new THREE.LineSegments(border, new THREE.LineBasicMaterial({ color: ink })));
  blocks.build(scene).material.vertexColors = false;
  const sides = edgeStripes.build(scene);
  const dots = hatching.build(scene);
  dots.material.polygonOffset = false;
  const nearTrees = spheres.build(scene);
  const cullTrees = visibleInstances(nearTrees);
  const farTrees = crowns.build(scene);
  farTrees.material.vertexColors = nearTrees.material.vertexColors = false;
  const walk = pedestrians(scene, night);
  const sail = harbor(scene, night);
  let distant = false;
  let lastTime = -1, lastCamera = -1;
  function update(seconds: number, mapProgress = 0, cameraProgress = mapProgress) {
    const previousDistant = distant;
    distant = mapProgress > (distant ? .78 : .85);
    const stripeHeight = THREE.MathUtils.smootherstep(1 - cameraProgress, .18, .5);
    sides.visible = stripeHeight > 0;
    sides.scale.y = stripeHeight;
    sides.position.y = -1.02 * (1 - stripeHeight);
    if (!distant) cullTrees(camera);
    dots.visible = !distant;
    nearTrees.visible = !distant && nearTrees.count > 0;
    farTrees.visible = distant;
    if (seconds !== lastTime || previousDistant !== distant) walk(seconds, distant);
    if (seconds !== lastTime || cameraProgress !== lastCamera) sail(seconds, cameraProgress);
    lastTime = seconds;
    lastCamera = cameraProgress;
  }
  return update;
}
