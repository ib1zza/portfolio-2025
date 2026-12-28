import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { atlasSize, type Tile } from "./buildingsArt";

export const ink = 0x000000;
export const paper = 0xffffff;
export const stone = 0xe7e7e7;

export function printedPanel(tile: Tile, w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(
      j,
      (tile[0] + uv.getX(j) * tile[2]) / atlasSize,
      1 - (tile[1] + (1 - uv.getY(j)) * tile[3]) / atlasSize,
    );
  }
  return g;
}

export class Architecture {
  x = 0;
  z = 0;
  yaw = 0;
  private solid: THREE.BufferGeometry[] = [];
  private printed: THREE.BufferGeometry[] = [];
  private strokes: number[] = [];
  private colors: number[] = [];
  private parts: {
    pivot: THREE.Group;
    solid: THREE.BufferGeometry[];
    printed: THREE.BufferGeometry[];
    strokes: number[];
    colors: number[];
  }[] = [];

  private place(
    g: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ) {
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    if (this.yaw) g.rotateY(this.yaw);
    g.translate(this.x, 0, this.z);
  }

  paint(
    g: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    tint: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.place(g, x, y, z, rx, ry, rz);
    if (!g.index) {
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    g.deleteAttribute("uv");
    const color = new THREE.Color(tint);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    this.solid.push(g);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.paint(new THREE.BoxGeometry(w, h, d), x, y, z, tint, rx, ry, rz);
  }

  panel(tile: Tile, x: number, y: number, z: number, w: number, h: number) {
    const g = printedPanel(tile, w, h);
    this.place(g, x, y, z, 0, 0, 0);
    this.printed.push(g);
  }

  line(
    x: number,
    y: number,
    z: number,
    x2: number,
    y2: number,
    z2: number,
    tint = ink,
  ) {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    this.strokes.push(
      this.x + c * x + s * z,
      y,
      this.z + c * z - s * x,
      this.x + c * x2 + s * z2,
      y2,
      this.z + c * z2 - s * x2,
    );
    const { r, g, b } = new THREE.Color(tint);
    this.colors.push(r, g, b, r, g, b);
  }

  moving(x: number, y: number, z: number, draw: () => void) {
    const pivot = new THREE.Group();
    pivot.position.set(this.x + x, y, this.z + z);
    const solidStart = this.solid.length;
    const printStart = this.printed.length;
    const strokeStart = this.strokes.length;
    draw();
    const solid = this.solid.splice(solidStart);
    const printed = this.printed.splice(printStart);
    const strokes = this.strokes.splice(strokeStart);
    const colors = this.colors.splice(strokeStart);
    for (let i = 0; i < strokes.length; i += 3) {
      strokes[i] -= pivot.position.x;
      strokes[i + 1] -= pivot.position.y;
      strokes[i + 2] -= pivot.position.z;
    }
    for (const g of [...solid, ...printed]) {
      g.translate(-pivot.position.x, -pivot.position.y, -pivot.position.z);
    }
    this.parts.push({ pivot, solid, printed, strokes, colors });
    return pivot;
  }

  finish(scene: THREE.Object3D, signs?: THREE.MeshBasicMaterial) {
    const distant = !signs;
    const walls = distant
      ? new THREE.MeshBasicMaterial({
          vertexColors: true,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        })
      : new THREE.MeshLambertMaterial({ vertexColors: true });
    const pen = distant
      ? new THREE.LineBasicMaterial({ vertexColors: true, linewidth: 1 })
      : null;
    function outline(
      parent: THREE.Object3D,
      strokes: number[],
      colors: number[],
    ) {
      if (!pen || !strokes.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(strokes, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const lines = new THREE.LineSegments(g, pen);
      lines.name = "Finder Heights · building outlines";
      parent.add(lines);
    }
    function attach(
      parent: THREE.Object3D,
      geometries: THREE.BufferGeometry[],
      material: THREE.Material,
    ) {
      if (!geometries.length) return;
      const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
      mesh.name =
        material === walls
          ? "Finder Heights · buildings"
          : "Finder Heights · shop fronts";
      mesh.castShadow = mesh.receiveShadow = !distant && material === walls;
      parent.add(mesh);
      for (const g of geometries) g.dispose();
    }
    attach(scene, this.solid, walls);
    if (signs) attach(scene, this.printed, signs);
    outline(scene, this.strokes, this.colors);
    for (const { pivot, solid, printed, strokes, colors } of this.parts) {
      attach(pivot, solid, walls);
      if (signs) attach(pivot, printed, signs);
      outline(pivot, strokes, colors);
      scene.add(pivot);
    }
  }
}
