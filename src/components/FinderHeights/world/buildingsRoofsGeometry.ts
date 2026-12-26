import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  Vector3,
  type BufferGeometry,
} from "three";
import { ink, paper, type Architecture } from "./buildingsMesh";

export type Point = [number, number];
export { ink, paper };
export const shade = 0xababab;
export const pi = Math.PI;
export const sides = [-1, 1];

export function chamfer(
  x: number,
  y: number,
  w: number,
  h: number,
  c: number,
): Point[] {
  return [
    [x + c, y],
    [x + w - c, y],
    [x + w, y + c],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c, y + h],
    [x, y + h - c],
    [x, y + c],
  ];
}

function shape(points: Point[]) {
  const s = new Shape();
  s.moveTo(...points[0]);
  for (const p of points.slice(1)) s.lineTo(...p);
  s.closePath();
  return s;
}

export function prism(points: Point[], d: number, holes: Point[][] = []) {
  const outline = shape(points);
  outline.holes = holes.map(shape);
  return new ExtrudeGeometry(outline, {
    depth: d,
    bevelEnabled: false,
  }).translate(0, 0, -d / 2);
}

// Keep the drawing's horizontal and vertical units until the final world transform.
export class Roof {
  constructor(architecture: Architecture, centerZ = 0) {
    this.a = architecture;
    this.center = centerZ;
  }
  protected a: Architecture;
  protected center: number;

  moving(x: number, y: number, z: number, draw: () => void) {
    return this.a.moving(x * 0.14, y * 0.14, (z - this.center) * 0.13, draw);
  }

  put(g: BufferGeometry, x: number, y: number, z: number, tint: number) {
    g.scale(0.14, 0.14, 0.13);
    this.a.paint(g, x * 0.14, y * 0.14, (z - this.center) * 0.13, tint);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint = paper,
    rz = 0,
  ) {
    this.put(new BoxGeometry(w, h, d).rotateZ(rz), x, y, z, tint);
  }

  block(
    u: number,
    v: number,
    u1: number,
    v1: number,
    bottom: number,
    top: number,
    tint = paper,
  ) {
    this.box(
      (u + u1) / 2,
      (bottom + top) / 2,
      (v + v1) / 2,
      u1 - u,
      top - bottom,
      v1 - v,
      tint,
    );
  }

  face(points: Point[], z: number, d: number, tint = paper) {
    this.put(prism(points, d), 0, 0, z, tint);
  }

  disc(x: number, y: number, z: number, r: number, d: number, tint: number) {
    this.put(
      new CylinderGeometry(
        r,
        r,
        d,
        Math.max(10, Math.min(40, Math.ceil(r * 3))),
      ).rotateX(pi / 2),
      x,
      y,
      z,
      tint,
    );
  }

  line(from: number[], to: number[], width: number, tint = ink) {
    const p = new Vector3(...from);
    const q = new Vector3(...to);
    const axis = q.clone().sub(p);
    const geometry = new BoxGeometry(width, width, axis.length() + width * 0.3);
    geometry.lookAt(axis);
    p.lerp(q, 0.5);
    this.put(geometry, p.x, p.y, p.z, tint);
  }
}
