import { faces, parts, tabs } from "./net";
import type { Face, FaceId, Point, Tab } from "./types";

type Vector = readonly [number, number, number];
type Plane = { origin: Vector; u: Vector; v: Vector; normal: Vector };
type Panel = Face | Tab;
type Edge = { a: Vector; b: Vector };
export type Placement = {
  part: Panel;
  plane: Plane;
  points: Vector[];
  area: number;
  depth: number;
};

const rightAngle = Math.PI / 2;
const shoulder = Math.asin(3 / 5);
const flat: Plane = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], normal: [0, 0, 1] };

function mix(a: Vector, b: Vector, scaleA: number, scaleB: number): Vector {
  return [a[0] * scaleA + b[0] * scaleB, a[1] * scaleA + b[1] * scaleB, a[2] * scaleA + b[2] * scaleB];
}

export function at(plane: Plane, x: number, y: number): Vector {
  return mix(plane.origin, mix(plane.u, plane.v, x, y), 1, 1);
}

function hinge(base: Plane, vertical: boolean, angle: number, x: number, y: number, dx = 0, dy = 0): Plane {
  const c = Math.cos(angle), s = Math.sin(angle);
  const local: Plane = {
    origin: at(base, x, y),
    u: vertical ? mix(base.u, base.normal, c, -s) : base.u,
    v: vertical ? base.v : mix(base.v, base.normal, c, s),
    normal: vertical ? mix(base.normal, base.u, c, s) : mix(base.normal, base.v, c, -s),
  };
  return { ...local, origin: at(local, -dx, -dy) };
}

function ease(t: number, from: number, to: number) {
  const n = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return n * n * (3 - 2 * n);
}

// Each child pivots about an edge of its parent. The rear seam closes before the covers.
export function foldNet(t: number): Map<string, Plane> {
  const side = rightAngle * ease(t, .12, .68);
  const backTurn = rightAngle * ease(t, .19, .72);
  const crown = shoulder * ease(t, .43, .76);
  const lid = rightAngle * ease(t, .5, 1);
  const left = hinge(flat, true, -side, 0, 4, 60);
  const right = hinge(flat, true, side, 70, 4);
  const body: Record<FaceId, Plane> = {
    front: flat,
    left, right,
    back: hinge(right, true, backTurn, 60, 0, 0, 4),
    top: hinge(flat, false, lid, 3, 0, 0, 60),
    bottom: hinge(flat, false, -lid, 0, 104),
    bevelLeft: hinge(left, false, crown, 0, 0, 0, 5),
    bevelRight: hinge(right, false, crown, 0, 0, 0, 5),
  };
  const planes = new Map<string, Plane>(Object.entries(body));
  for (const tab of tabs) {
    const parent = body[tab.parent];
    const panel = faces.find((part) => part.id === tab.parent)!;
    const prep = ease(t, 0, .38);
    const angle = rightAngle * prep;
    if (tab.side === "right") {
      planes.set(tab.id, hinge(parent, true, angle, panel.width, 4));
    } else if (tab.side === "bottom") {
      planes.set(tab.id, hinge(parent, false, -angle, 0, panel.height));
    } else {
      const turn = tab.parent === "top" ? angle : (rightAngle - shoulder) * prep;
      planes.set(tab.id, hinge(parent, false, turn, 0, 0, 0, tab.height));
    }
  }
  return planes;
}

function viewPlane(plane: Plane, yaw: number, pitch: number): Plane {
  const ax = Math.cos(yaw), az = Math.sin(yaw), by = Math.cos(pitch), bz = Math.sin(pitch);
  const turn = ([x, y, z]: Vector): Vector => {
    const distance = z * ax - x * az;
    return [x * ax + z * az, y * by - distance * bz, y * bz + distance * by];
  };
  return { origin: turn(plane.origin), u: turn(plane.u), v: turn(plane.v), normal: turn(plane.normal) };
}

function sideOf({ a, b }: Edge, p: Vector) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function clipAgainst(polygon: Vector[], edge: Edge, sign: number) {
  const result: Vector[] = [];
  let previous = polygon[polygon.length - 1];
  let d = sideOf(edge, previous) * sign;
  for (const point of polygon) {
    const next = sideOf(edge, point) * sign;
    if (d * next < 0) {
      const t = d / (d - next);
      result.push(mix(previous, point, 1 - t, t));
    }
    if (next >= 0) result.push(point);
    previous = point;
    d = next;
  }
  return result;
}

function depthAt({ origin, normal }: Plane, x: number, y: number) {
  return origin[2] - ((x - origin[0]) * normal[0] + (y - origin[1]) * normal[1]) / normal[2];
}

// A long wall may cover only the corner of a flap. Compare depths at the
// actual overlap rather than at the two panels' unrelated centres.
function compareDepth(a: Placement, b: Placement) {
  let poly = a.points;
  const sign = Math.sign(b.area);
  for (let i = 0; i < b.points.length; ++i) {
    const edge = { a: b.points[i], b: b.points[(i + 1) % b.points.length] };
    poly = clipAgainst(poly, edge, sign);
    if (poly.length < 3) return 0;
  }
  let area = 0, x = 0, y = 0;
  for (let i = 0; i < poly.length; ++i) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    area += p[0] * q[1] - p[1] * q[0];
    x += p[0]; y += p[1];
  }
  if (Math.abs(area) < .001) return 0;
  const px = x / poly.length, py = y / poly.length;
  const distance = depthAt(a.plane, px, py) - depthAt(b.plane, px, py);
  if (Math.abs(distance) < .001) return Number("label" in b.part) - Number("label" in a.part);
  return distance;
}

function order(plates: Placement[]) {
  const behind = plates.map(() => new Set<number>());
  for (let i = 0; i < plates.length; ++i) {
    for (let j = 0; j < i; ++j) {
      const d = compareDepth(plates[i], plates[j]);
      if (d > 0) behind[i].add(j);
      if (d < 0) behind[j].add(i);
    }
  }
  const done = new Set<number>();
  const result: Placement[] = [];
  while (done.size < plates.length) {
    let candidate = -1;
    for (let i = 0; i < plates.length; ++i) {
      if (done.has(i)) continue;
      if (candidate < 0 || behind[i].size < behind[candidate].size ||
          (behind[i].size === behind[candidate].size && plates[i].depth < plates[candidate].depth)) candidate = i;
    }
    result.push(plates[candidate]);
    done.add(candidate);
    for (const group of behind) group.delete(candidate);
  }
  return result;
}

export function pose(t: number, yaw: number, pitch: number) {
  const planes = foldNet(t);
  const plates = parts.map((part): Placement => {
    const plane = viewPlane(planes.get(part.id)!, yaw, pitch);
    const points = part.points.map(([x, y]: Point) => at(plane, x, y));
    const depth = points.reduce((sum, p) => sum + p[2], 0) / points.length;
    return { part, plane, points, depth, area: plane.normal[2] };
  });
  const points = plates.flatMap((p) => p.points);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const visible = plates.filter((p) => Math.abs(p.area) > .0001 && (t < 1 || (p.area > 0 && !("label" in p.part))));
  return { placements: order(visible), box: [x, y, w, h] as const };
}
