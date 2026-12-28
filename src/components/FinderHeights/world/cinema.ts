import {
  BoxGeometry, CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, NearestFilter,
  PlaneGeometry, type PerspectiveCamera, type Scene,
} from "three";
import { createProjection, type Screening } from "../projection";
import { blocks } from "./motorBounds";
import { projectMap } from "./motorMap";

const width = 8.32;
const height = width * 9 / 16;
const centerY = 7.22;
const centerZ = blocks[1].z + 4.62;
const distance = 6.05;

function printMarquee(flipbook: boolean) {
  const panel = document.createElement("canvas");
  panel.width = 880;
  panel.height = 612;
  const c = panel.getContext("2d")!;
  c.fillStyle = "black";
  c.fillRect(0, 0, 880, 612);
  c.fillStyle = "white";
  c.fillRect(2, 2, 876, 608);
  c.fillStyle = "black";
  c.fillRect(6, 6, 868, 600);
  c.fillStyle = "white";
  for (const x of [14, 852]) {
    for (let y = 22; y < 504; y += 30) c.fillRect(x, y, 14, 15);
  }
  for (let x = 25; x < 874; x += 22) {
    for (const y of [14, 506, 596]) {
      c.beginPath();
      c.arc(x, y, 4, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.fillRect(12, 516, 856, 69);
  c.fillStyle = "black";
  c.fillRect(20, 522, 840, 4);
  c.fillRect(20, 575, 840, 4);
  c.textAlign = "center";
  c.font = "bold 42px monospace";
  c.fillText(flipbook ? "F L I P B O O K" : "P R O J E C T   C I N E M A", 440, 565);
  for (const x of [57, 823]) {
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 8 : 21;
      c.lineTo(x + Math.sin(i * Math.PI / 8) * r, 550 + Math.cos(i * Math.PI / 8) * r);
    }
    c.fill();
  }
  return panel;
}

export function createCinema(scene: Scene, wake: () => void, flipbook = false) {
  const reel = createProjection(wake);
  const stage = new Group();
  stage.position.set(blocks[1].x, centerY, centerZ);
  scene.add(stage);
  function panel(canvas: HTMLCanvasElement, w: number, h: number, y: number) {
    const map = new CanvasTexture(canvas);
    map.generateMipmaps = false;
    map.magFilter = map.minFilter = NearestFilter;
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }));
    mesh.position.y = y;
    stage.add(mesh);
    return mesh;
  }
  const face = panel(printMarquee(flipbook), 9.152, 6.3648, -.468);
  const film = panel(reel.canvas, width, height, 0);
  film.position.z = .028;
  const back = new Mesh(new BoxGeometry(9.15, 6.35, .43), new MeshBasicMaterial({ color: 0 }));
  back.position.set(0, -.468, -.226);
  stage.add(back);
  return {
    frame(show: Screening, time: number, camera: PerspectiveCamera, progress: number) {
      if (flipbook !== (typeof show === "object")) {
        flipbook = !flipbook;
        const marquee = face.material.map!;
        marquee.image = printMarquee(flipbook);
        marquee.needsUpdate = true;
      }
      const texture = film.material.map!;
      if (reel.render(show, time)) {
        texture.image = reel.canvas;
        texture.needsUpdate = true;
      }
      camera.position.set(blocks[1].x + .42, centerY - .86, centerZ + distance);
      camera.lookAt(blocks[1].x, centerY - .37, centerZ);
      const span = Math.max(7.84, 11.6 / camera.aspect);
      const fov = camera.fov;
      camera.zoom = 1;
      camera.fov = MathUtils.radToDeg(2 * Math.atan(span / (2 * distance)));
      if (progress === 0) camera.updateProjectionMatrix();
      else projectMap(camera, progress);
      camera.fov = fov;
      camera.updateMatrixWorld();
    },
    dispose() {
      reel.dispose();
      stage.removeFromParent();
      for (const part of [back, face, film]) {
        part.material.map?.dispose();
        part.material.dispose();
        part.geometry.dispose();
      }
    },
  };
}
