import * as THREE from "three";
import { batch } from "./environmentParts";

export function addSky(scene: THREE.Object3D, night: boolean) {
  const sky = batch(new THREE.BoxGeometry());
  const ink = night ? 0xffffff : 0;
  let seed = 42;
  function noise() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  if (night) {
    const direction = new THREE.Vector3();
    for (let i = 0; i < 420; i++) {
      direction.setFromSphericalCoords(112, Math.acos(.08 + noise() * .91), i * 2.39996);
      const { x, y, z } = direction;
      sky.add(ink, x, y, z, .33, .33, .33);
      if (i % 19 === 0) {
        sky.add(ink, x, y, z, .23, 1.6, .23);
        sky.add(ink, x, y, z, 1.34, .23, .23);
        sky.add(ink, x, y, z, .23, .23, 1.34);
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const h = 16 + noise() * 24;
    for (let j = 0; j < 6; j++) {
      const w = 5.2 + noise() * 8.8;
      sky.add(ink, Math.sin(angle) * 101 + j * Math.cos(angle), h - j * .5, Math.cos(angle) * 101 - j * Math.sin(angle),
        Math.abs(Math.cos(angle)) > .7 ? w : .08, .27, Math.abs(Math.cos(angle)) > .7 ? .08 : w);
    }
  }
  const background = sky.build(scene);
  background.material.fog = background.material.vertexColors = false;

  background.material.depthWrite = false;
  const disc = new THREE.Group();
  disc.renderOrder = scene.renderOrder;
  const stripes = batch(new THREE.BoxGeometry());
  for (let i = -33; i <= 33; i++) {
    const width = Math.sqrt(34 ** 2 - i ** 2);
    const cut = Math.sqrt(Math.max(0, 31 ** 2 - (i - 10) ** 2));
    const right = night && cut ? Math.min(width, 13 - cut) : width;
    if (right <= -width) continue;
    if (!night && i <= -6 && (-6 - i) % 4 < 1 + Math.floor((-6 - i) / 12)) continue;
    stripes.add(ink, (right - width) / 8, i / 4, 0, (right + width) / 4, .251, .12);
  }
  const glow = stripes.build(disc).material;
  glow.fog = glow.vertexColors = false;
  glow.depthWrite = false;
  disc.position.set(-96, 31, 12);
  disc.lookAt(0, 0, 0);
  scene.add(disc);

  const birds = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ color: ink, fog: false }), 18);
  birds.material.depthWrite = false;
  birds.frustumCulled = false;
  scene.add(birds);
  const wing = new THREE.Object3D();
  wing.scale.set(1.46, .16, .18);
  return (time: number) => {
    background.rotation.y = time * .004;
    for (let i = 0; i < 9; i++) {
      const x = 26 + Math.sin(i * 18 + time * .24) * 18;
      const y = 16 + Math.cos(i + time * .42) * 5;
      const angle = .46 + Math.sin(time * 3 + i) * .36;
      for (const sign of [-1, 1]) {
        wing.position.set(x + sign * .7 * Math.cos(angle), y, 56);
        wing.rotation.z = sign * angle;
        wing.updateMatrix();
        birds.setMatrixAt(2 * i + (sign > 0 ? 1 : 0), wing.matrix);
      }
    }
    birds.instanceMatrix.needsUpdate = true;
  };
}
