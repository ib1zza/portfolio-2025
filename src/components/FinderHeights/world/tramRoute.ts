import {
  BoxGeometry, BufferGeometry, Group, InstancedMesh, LineBasicMaterial,
  LineLoop, LineSegments, Mesh, MeshBasicMaterial, Object3D, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { batch } from "./environmentParts";
import { tramAt, tramSecondsAt, tramStops, tramTrack } from "./tramPath";
import { platformBadge, platformSign } from "./tramSigns";

const ink = 0x000000;
const paper = 0xffffff;

export function track(material: MeshBasicMaterial) {
  const group = new Group();
  group.name = "Finder Heights track";
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), tramTrack.length * 3);
  mesh.name = "Rails and sleepers";
  const piece = new Object3D();
  const wire: Vector3[] = [];
  const lines: Vector3[] = [];
  let start = tramTrack[0];
  let index = 0;
  function place() {
    piece.updateMatrix();
    mesh.setMatrixAt(index++, piece.matrix);
  }
  tramTrack.forEach(({ x, z, yaw }, i) => {
    wire.push(new Vector3(x, 3.86, z));
    const next = tramTrack[(i + 1) % tramTrack.length];
    // Both routes use the east straight. Build this section only once.
    const shared = x > 0 && yaw === -Math.PI && next.x === x;
    if (i % 3 === 0 && !shared) {
      piece.rotation.y = yaw;
      piece.position.set(x, -0.067, z);
      piece.scale.set(1.95, 0.025, 0.105);
      place();
      const dx = Math.cos(yaw);
      const dz = -Math.sin(yaw);
      lines.push(new Vector3(x - dx, -0.035, z - dz), new Vector3(x + dx, -0.035, z + dz));
    }
    // One long beam per straight, short chords through the bends.
    const after = tramTrack[(i + 2) % tramTrack.length];
    if (i < tramTrack.length - 1 && yaw === next.yaw && yaw === after.yaw) return;
    const from = start;
    start = next;
    if (shared) return;
    for (const offset of [-0.75, 0.75]) {
      const ax = from.x + Math.cos(from.yaw) * offset;
      const az = from.z - Math.sin(from.yaw) * offset;
      const bx = next.x + Math.cos(next.yaw) * offset;
      const bz = next.z - Math.sin(next.yaw) * offset;
      piece.position.set((ax + bx) / 2, -0.035, (az + bz) / 2);
      piece.rotation.y = Math.atan2(bx - ax, bz - az);
      piece.scale.set(0.085, 0.05, Math.hypot(bx - ax, bz - az) + 0.01);
      place();
      lines.push(new Vector3(ax, -0.02, az), new Vector3(bx, -0.02, bz));
    }
  });
  mesh.count = index;
  const cable = new LineLoop(new BufferGeometry().setFromPoints(wire), new LineBasicMaterial());
  const map = new LineSegments(new BufferGeometry().setFromPoints(lines), cable.material);
  map.name = "Map rails";
  group.add(mesh, cable);
  platforms(group, material);
  return {
    group,
    map,
    setNight(night: boolean) {
      mesh.material.color.setHex(night ? paper : ink);
      cable.material.color.copy(mesh.material.color);
    },
  };
}

function platforms(group: Group, material: MeshBasicMaterial) {
  const signs = batch(new BoxGeometry());
  const names: BufferGeometry[] = [];
  const box = signs.add;
  for (const i of tramStops) {
    const stop = tramAt(tramSecondsAt(i));
    const direction = -Math.sin(stop.yaw);
    const x = stop.x + 3.1 * direction;
    const z = stop.z - 2.25;
    box(ink, x, 1.99, z, 0.075, 3.98, 0.075);
    box(ink, x, 3.91, z + 1.19, 0.055, 0.065, 2.45);
    box(ink, x, 0.22, z, 0.18, 0.44, 0.18);
    box(paper, x, 0.45, z, 0.18, 0.06, 0.18);
    box(ink, x, 2.25, z, 0.83, 0.64, 0.095);
    // Centre the lettering in the first pane of the retracted door.
    const board = stop.x + 1.735 * direction;
    box(ink, board, 2.17, z, 0.86, 0.46, 0.085);
    box(ink, x - direction * 0.89, 2.45, z, 1.78, 0.06, 0.06);
    for (const dx of [-0.32, 0.32]) box(ink, board + dx, 2.39, z, 0.04, 0.13, 0.04);
    for (const side of [-1, 1]) {
      const yaw = side < 0 ? Math.PI : 0;
      names.push(platformSign(i).rotateY(yaw).translate(board, 2.17, z + side * 0.045));
      names.push(platformBadge().rotateY(yaw).translate(x, 2.25, z + side * 0.05));
    }
    for (let j = -4; j <= 4; j++) {
      box(ink, stop.x + 2.5 * direction + j * 0.22, 0.008, stop.z - 2.15, 0.13, 0.014, 0.12);
    }
  }
  signs.build(group);
  const lettering = new Mesh(mergeGeometries(names), material);
  lettering.name = "Tram platform signs";
  group.add(lettering);
}
