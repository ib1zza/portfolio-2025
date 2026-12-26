import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, EdgesGeometry, Group,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  Object3D, PlaneGeometry, type BufferGeometry, type Matrix4,
} from "three";
import type { TramPose } from "./contracts";
import { passengerSign } from "./tramSigns";

const ink = 0x000000;
const paper = 0xffffff;
const halfPi = Math.PI / 2;

function pieces(geometry: BufferGeometry, material: MeshBasicMaterial) {
  const transform = new Object3D();
  const parts: { matrix: Matrix4; color: Color }[] = [];
  function add(
    color: number, x: number, y: number, z: number,
    width: number, height: number, depth: number, rx = 0, ry = 0, rz = 0,
  ) {
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    parts.push({ matrix: transform.matrix.clone(), color: new Color(color) });
  }
  function finish(parent: Group) {
    const mesh = new InstancedMesh(geometry, material, parts.length);
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    parent.add(mesh);
    return mesh;
  }
  return { add, finish };
}

type Add = ReturnType<typeof pieces>["add"];

export function createMapTram() {
  const body = new Group();
  body.name = "Map tram";
  const faces = pieces(new PlaneGeometry(), new MeshBasicMaterial({ side: DoubleSide }));
  const rect = faces.add;
  for (const sign of [-1, 1]) {
    const side = (color: number, x: number, y: number, z: number, w: number, h: number) =>
      rect(color, sign * x, y, z, w, h, 1, 0, halfPi);
    side(ink, 0.988, 1.5, 0, 7, 1.88);
    side(paper, 0.99, 1.5, 0, 6.85, 1.68);
    side(ink, 1, 0.95, 0, 6.75, 0.5);
    side(paper, 1.01, 1, 0, 6.5, 0.105);
    for (const along of [-19, -12, 12, 19]) {
      side(ink, 0.82, 0.35, -along / 8, 0.57, 0.57);
      side(paper, 0.84, 0.35, -along / 8, 0.24, 0.24);
    }
    for (const [i, along] of [-23, -15, -7, 1, 9, 17, 23].entries()) {
      const z = -along / 8;
      side(ink, 1, 1.8, z, i < 5 ? 0.75 : 0.5, 0.8);
      if (i < 5 && i !== 2) {
        const head = z - (i % 2 - 0.5) * 0.25;
        side(paper, 1.01, 1.85, head, 0.25, 0.25);
        side(paper, 1.01, 1.51, head, 0.36, 0.16);
      } else {
        side(paper, 1.01, 2, z + 0.12, 0.11, 0.22);
      }
    }
    rect(ink, 0, 1.5, sign * 3.48, 2, 1.88, 1);
    rect(paper, 0, 1.5, sign * 3.5, 1.84, 1.7, 1);
    rect(ink, 0, 0.95, sign * 3.51, 1.9, 0.5, 1);
    for (const x of [-0.48, 0.48]) rect(ink, x, 1.8, sign * 3.51, 0.7, 0.81, 1);
    rect(ink, 0, 2.71, sign * 2.18, 0.24, 0.88, 1, halfPi);
    rect(paper, 0, 2.55, sign * 3.31, 2, 0.485, 1, -sign * 0.896);
    rect(paper, sign * 0.85, 2.55, 0, 0.425, 7, 1, halfPi, -sign * Math.PI / 4);
  }
  rect(paper, 0, 1, -3.52, 0.32, 0.32, 1);
  rect(paper, 0, 2.7, 0, 1.41, 6.26, 1, halfPi);
  rect(ink, 0, 2.71, 0, 0.18, 1.5, 1, halfPi);
  rect(ink, 0, 3.3, 0, 1.12, 0.82, 1, 0, halfPi, 0.65);
  for (const sign of [-1, 1]) {
    rect(paper, sign * 0.01, 3.3, 0, 0.88, 0.59, 1, 0, halfPi, 0.65);
  }
  rect(ink, 0, 3.85, -0.25, 1, 0.14, 1);
  faces.finish(body);
  return body;
}

function roof(body: Group, material: MeshBasicMaterial, box: Add) {
  const shape = new BoxGeometry(2, 0.3, 7);
  const corners = shape.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    if (corners.getY(i) < 0) continue;
    corners.setX(i, corners.getX(i) * 0.7);
    corners.setZ(i, corners.getZ(i) * 25 / 28);
  }
  shape.translate(0, 2.55, 0);
  const outline = new EdgesGeometry(shape);
  body.add(new Mesh(shape, material), new LineSegments(outline, new LineBasicMaterial({ color: ink })));
  box(ink, 0, 2.385, 0, 2, 0.04, 7);
  for (const sign of [-1, 1]) {
    box(ink, 0, 2.725, sign * 2.18, 0.21, 0.05, 0.88);
  }
  box(ink, 0, 2.73, 0, 0.18, 0.06, 1.5);
  box(ink, 0, 2.74, 0, 0.5, 0.07, 0.24);

  // The asymmetric diamond follows the four bends in transit.tram.
  const bow = [[0.25, 2.77], [0.75, 3.37], [-0.25, 3.87], [-0.75, 3.27]];
  bow.forEach(([z, y], i) => {
    const [u, v] = bow[(i + 1) % bow.length];
    box(ink, 0, (v + y) / 2, (u + z) / 2, 0.07, 0.055,
      Math.hypot(u - z, v - y) + 0.04, -Math.atan2(v - y, u - z));
  });
  box(ink, 0, 3.875, -0.25, 1, 0.05, 0.085);
}

function interior(box: Add) {
  box(ink, 0, 0.555, 0, 1.97, 0.09, 6.96);
  box(paper, 0, 0.603, 0, 1.88, 0.016, 6.83);
  for (let i = -7; i <= 7; i++) {
    box(ink, i * 0.115, 0.613, 0, 0.012, 0.005, 6.8);
  }
  for (const side of [-1, 1]) {
    box(ink, side * 0.76, 0.8, 0.81, 0.29, 0.38, 4.68);
    box(ink, side * 0.69, 0.99, 0.81, 0.49, 0.12, 4.75);
    box(ink, side * 0.9, 1.21, 0.81, 0.08, 0.44, 4.75);
    for (let i = 0; i < 6; i++) {
      const z = i * 0.79 - 1.16;
      box(paper, side * 0.69, 1.052, z, 0.46, 0.03, 0.75);
      box(paper, side * 0.855, 1.24, z, 0.025, 0.31, 0.745);
      for (let j = -3; j <= 3; j++) {
        box(ink, side * 0.838, 1.24, z + j * 0.09, 0.014, 0.27, 0.016, 0.28);
        box(ink, side * 0.59, 1.068, z + j * 0.09, 0.022, 0.004, 0.022);
        box(ink, side * 0.68, 1.068, z + j * 0.09 + 0.045, 0.022, 0.004, 0.022);
        box(ink, side * 0.77, 1.068, z + j * 0.09, 0.022, 0.004, 0.022);
      }
    }
    for (const z of [-1.57, 0.4, 3.16]) {
      box(ink, side * 0.47, 1.48, z, 0.044, 1.75, 0.044);
      box(paper, side * 0.47, 1.5, z, 0.047, 0.38, 0.047);
    }
    box(ink, side * 0.47, 2.32, 0.81, 0.055, 0.055, 4.84);
    box(paper, side * 0.28, 2.35, 0, 0.12, 0.04, 5.72);
    for (const z of [-2.18, -1, -0.28, 1.04, 1.88, 2.57]) {
      const x = side * (z < -1.75 ? 0.72 : 0.47);
      box(ink, x, 2.28, z, 0.025, 0.2, 0.025);
      for (const sign of [-1, 1]) {
        box(ink, x, 2.13, z + sign * 0.041, 0.026, 0.17, 0.025, -sign * 0.52);
      }
      box(ink, x, 2.055, z, 0.029, 0.03, 0.185);
    }
    for (let i = -3; i <= 3; i++) {
      box(ink, side * 0.83, 0.62, -2.5 + i * 0.18, 0.17, 0.01, 0.075, 0, 0.45);
    }
  }
  box(ink, 0, 1.19, -3.27, 1.45, 0.12, 0.32);
  for (let i = -3; i <= 3; i++) {
    box(paper, i * 0.095, 1.27, -3.19, 0.066, 0.05, 0.08);
  }
  box(ink, 0.5, 1.34, -3.21, 0.04, 0.23, 0.04, -0.3);
  box(ink, 0.5, 1.46, -3.25, 0.15, 0.05, 0.055);
}

export function createTramModel(signs: MeshBasicMaterial) {
  const body = new Group();
  body.name = "Tram No. 9";
  const enamel = new MeshBasicMaterial();
  const cube = new BoxGeometry();
  const plane = new PlaneGeometry();
  const frame = pieces(cube, enamel);
  const panes = pieces(plane, enamel);
  const wheels = pieces(new CylinderGeometry(0.5, 0.5, 1, 20), enamel);
  const badges = pieces(new CircleGeometry(0.5, 20), enamel);
  const lights = pieces(new CircleGeometry(0.5, 20), new MeshBasicMaterial());
  const box = frame.add;
  const doors: Group[] = [];
  roof(body, enamel, box);
  interior(box);
  const destination = passengerSign(signs);
  body.add(destination.panel);
  box(ink, 0, 2.225, -1.9, 0.86, 0.23, 0.075);
  for (const side of [-1, 1]) {
    box(paper, 0.23 * side, 2.355, -1.9, 0.035, 0.055, 0.035);
  }

  // Map coordinates use 8 units per horizontal metre and 10 vertically.
  for (const side of [-1, 1]) {
    const yaw = side * halfPi;
    box(ink, side * 0.75, 0.4, 0, 0.15, 0.2, 5.5);
    for (const along of [-19, -12, 12, 19]) {
      const z = -along / 8;
      wheels.add(ink, side * 0.75, 0.35, z, 0.64, 0.19, 0.64, 0, 0, halfPi);
      wheels.add(paper, side * 0.858, 0.35, z, 0.26, 0.03, 0.26, 0, 0, halfPi);
      wheels.add(ink, side * 0.88, 0.35, z, 0.105, 0.025, 0.105, 0, 0, halfPi);
    }
    box(paper, side * 0.92, 0.995, 0.875, 0.085, 0.81, 5.25);
    box(ink, side * 0.966, 0.95, 0.875, 0.008, 0.5, 5.02);
    box(paper, side * 0.971, 1, 0.875, 0.005, 0.055, 4.91);
    box(paper, side * 0.92, 2.295, 0, 0.085, 0.19, 7);
    box(paper, side * 0.95, 1.49, -3.375, 0.045, 1.78, 0.25);
    for (const z of [-1.64, -0.625, 0.375, 1.375, 2.375, 3.375]) {
      box(paper, side * 0.92, 1.8, z, 0.085, 0.81, 0.25);
    }
    for (const z of [-3.24, -1.75, 3.47]) {
      box(ink, side * 0.92, 1.49, z, 0.09, 1.79, 0.04);
    }
    // One-sided window artwork preserves the passenger's unobstructed view.
    for (const [i, along] of [-23, -15, -7, 1, 9].entries()) {
      const z = -along / 8;
      panes.add(ink, side * 0.966, 1.8, z, 0.754, 0.81, 1, 0, yaw);
      if (i !== 2) {
        const head = z - (i % 2 - 0.5) * 0.25;
        badges.add(paper, side * 0.971, 1.85, head, 0.265, 0.265, 1, 0, yaw);
        panes.add(paper, side * 0.971, 1.51, head, 0.34, 0.16, 1, 0, yaw);
      } else {
        panes.add(paper, side * 0.971, 2, z + 0.24, 0.075, 0.21, 1, 0, yaw);
      }
    }
    const door = new Group();
    const panel = pieces(cube, enamel);
    const window = pieces(plane, enamel);
    for (const z of [-17 / 8, -23 / 8]) {
      panel.add(paper, side * 0.925, 1, z, 0.016, 0.8, 0.748);
      panel.add(ink, side * 0.934, 0.95, z, 0.004, 0.5, 0.74);
      panel.add(paper, side * 0.938, 1, z, 0.002, 0.055, 0.74);
      for (const edge of [-1, 1]) {
        panel.add(paper, side * 0.925, 1.8, z + edge * 0.31, 0.016, 0.81, 0.13);
      }
      panel.add(ink, side * 0.926, 1.72, z + 0.36, 0.02, 1.09, 0.025);
      window.add(ink, side * 0.934, 1.8, z, 0.5, 0.81, 1, 0, yaw);
      window.add(paper, side * 0.938, 2, z + 0.14, 0.065, 0.21, 1, 0, yaw);
    }
    panel.finish(door);
    window.finish(door);
    doors.push(door);
    body.add(door);
  }
  for (const end of [-1, 1]) {
    const yaw = end > 0 ? 0 : Math.PI;
    box(paper, 0, 0.943, end * 3.415, 1.93, 0.705, 0.08);
    box(ink, 0, 0.95, end * 3.46, 1.92, 0.5, 0.02);
    box(paper, 0, 2.34, end * 3.415, 1.93, 0.08, 0.08);
    box(ink, 0, 1.8, end * 3.415, 0.022, 1.01, 0.08);
    panes.add(paper, 0, 1.8, end * 3.461, 1.93, 1.01, 1, 0, yaw);
    for (const side of [-1, 1]) {
      box(paper, side * 0.95, 1.8, end * 3.415, 0.05, 1.01, 0.08);
      panes.add(ink, side * 0.475, 1.8, end * 3.465, 0.7, 0.805, 1, 0, yaw);
      panes.add(paper, side * 0.475 - 0.225, 1.95, end * 3.47, 0.075, 0.3, 1, 0, yaw);
      if (end > 0) lights.add(paper, side * 0.475, 0.9, 3.48, 0.16, 0.16, 1);
    }
  }
  wheels.add(ink, 0, 1, -3.465, 0.46, 0.055, 0.46, halfPi);
  badges.add(paper, 0, 1, -3.498, 0.15, 0.15, 1, 0, Math.PI);
  lights.add(paper, 0, 1, -3.5, 0.33, 0.33, 1, 0, Math.PI);

  frame.finish(body);
  panes.finish(body);
  badges.finish(body);
  wheels.finish(body);
  const lamps = lights.finish(body);
  return {
    body,
    update(pose: TramPose, night: boolean, seconds: number) {
      destination.update(pose, seconds);
      const open = pose.doors;
      // Clear the window trim before sliding along the outside of the car.
      doors.forEach((door, i) => {
        door.position.x = (i === 0 ? -1 : 1) * 0.061 * Math.min(1, open * 5);
        door.position.z = 1.5 * Math.max(0, (open - 0.2) / 0.8);
      });
      lamps.visible = seconds % (night ? 5 : 2.4) < (night ? 4.8 : 1.65);
    },
  };
}
