import { CanvasTexture, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { places } from "../island";
import type { TramPose } from "./contracts";
import { tramBlind, tramStops } from "./tramPath";

const width = 320;
const headers = 80 + places.length * 80;
const blind = headers + places.length * 2 * 28;
const height = blind + (tramStops.length + 1) * 52;
const ink = "#000";
const paper = "#fff";

function paintSigns() {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d")!;
  c.fillStyle = ink;
  c.fillRect(0, 0, width, canvas.height);
  c.textAlign = "center";
  c.textBaseline = "middle";
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function label(color: string, text: string, size: number, x: number, y: number, w: number) {
    c.fillStyle = color;
    c.font = size + "px 'ChiKareGo2', monospace";
    c.fillText(text, x, y, w);
  }
  label(paper, "9", 66, 26, 42, 42);
  rect(paper, 64, 0, 76, 57);
  rect(ink, 72, 10, 31, 32);
  for (const x of [75, 89]) {
    rect(paper, x, 14, 11, 13);
    rect(ink, x + 3, 42, 5, 5);
  }
  rect(paper, 85, 34, 5, 4);
  label(ink, "9", 41, 122, 30, 22);
  for (const { id, name } of places) {
    c.setTransform(1, 0, 0, 1, 0, 80 + id * 80);
    rect(paper, 4, 4, 312, 72);
    rect(ink, 7, 7, 306, 66);
    rect(paper, 10, 10, 300, 60);
    for (const x of [16, 300]) rect(ink, x, 38, 4, 4);
    if (name.length > 10) {
      c.scale(1.65, 1);
      name.split(" ").forEach((word, i) => label(ink, word, 34, 97, 27 + i * 29, 162));
    } else {
      label(ink, name, 44, 160, 42, 270);
    }

    for (const next of [0, 1]) {
      c.setTransform(1, 0, 0, 1, 0, headers + (2 * id + next) * 28);
      label(paper, next ? "NEXT" : "NOW", 26, 40, 16, 76);
      rect(paper, 88, 14, 160, 2);
      tramStops.forEach((stop, i) => {
        const x = 88 + i * 19;
        if (id === stop) {
          rect(paper, x - 6, 9, 12, 12);
        } else {
          rect(paper, x - 4, 11, 8, 8);
          rect(ink, x - 2, 13, 4, 4);
        }
      });
      for (let i = 0; i < 5; i++) rect(paper, 248 + i * 2, 10 + i, 2, 10 - 2 * i);
    }
  }
  // Repeat the first stop so the last departure rolls in the same direction.
  [...tramStops, tramStops[0]].forEach((stop, i) => {
    c.setTransform(1, 0, 0, 1, 0, blind + i * 52);
    rect(paper, 2, 2, 260, 48);
    label(ink, places[stop].name, 39, 132, 28, 248);
  });
  const map = new CanvasTexture(canvas);
  map.magFilter = map.minFilter = NearestFilter;
  map.generateMipmaps = false;
  return map;
}

export function signMaterial() {
  const material = new MeshBasicMaterial();
  // The overhead map never needs the street artwork.
  material.onBeforeRender = () => {
    if (!material.map) material.map = paintSigns();
  };
  return material;
}

function tile(panel: BufferGeometry, face: number, x: number, y: number, w: number, h: number) {
  const uv = panel.attributes.uv;
  for (let i = 0; i < 4; i++) {
    uv.setXY(4 * face + i, (x + (i % 2) * w) / width, 1 - (y + (i < 2 ? 0 : h)) / height);
  }
  uv.needsUpdate = true;
}

export function platformBadge() {
  const panel = new PlaneGeometry(0.76, 0.57);
  tile(panel, 0, 64, 0, 76, 57);
  return panel;
}

export function platformSign(stop: number) {
  const panel = new PlaneGeometry(0.84, 0.44);
  tile(panel, 0, 0, 80 + stop * 80, 320, 80);
  return panel;
}

export function passengerSign(material: MeshBasicMaterial) {
  const number = new PlaneGeometry(0.14, 0.21).translate(-0.35, 2.225, -1.86);
  const status = new PlaneGeometry(0.7, 0.074).translate(0.07, 2.293, -1.86);
  const name = new PlaneGeometry(0.7, 0.136).translate(0.07, 2.188, -1.86);
  const outside = new PlaneGeometry(1.54, 0.3).translate(0.14, 2.3, 3.48);
  const badge = new PlaneGeometry(0.28, 0.3).translate(-0.77, 2.3, 3.48);
  tile(number, 0, 0, 0, 52, 80);
  tile(badge, 0, 0, 0, 52, 80);
  const faces = mergeGeometries([
    status, name, outside, outside.clone().rotateY(Math.PI), number, badge, badge.clone().rotateY(Math.PI),
  ]);
  const panel = new Mesh(faces, material);
  panel.name = "Tram destination";
  let position = -1;
  let header = -1;
  function update({ stopped, stop, nextStop }: TramPose, seconds: number) {
    const row = tramBlind(seconds);
    const next = !stopped || Math.round(row) > tramStops.indexOf(stop);
    const title = next ? 2 * nextStop + 1 : 2 * stop;
    if (header !== title) {
      tile(faces, 0, 0, headers + title * 28, 264, 28);
      header = title;
    }
    if (position === row) return;
    for (const face of [1, 2, 3]) tile(faces, face, 0, blind + row * 52, 264, 52);
    position = row;
  }
  return { panel, update };
}
