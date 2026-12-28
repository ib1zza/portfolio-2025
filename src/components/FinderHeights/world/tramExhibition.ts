import {
  CanvasTexture, Group, Mesh, MeshBasicMaterial, NearestFilter, PlaneGeometry, Raycaster, Vector2,
  type PerspectiveCamera, type Scene,
} from "three";
import { exhibits } from "../exhibits";
import { landmark } from "../landmarks";
import { createProjection } from "../projection";
import type { TramPose } from "./contracts";
import { tramAt, tramSecondsAt } from "./tramPath";

const posterWidth = 1.33;

export function createExhibition(scene: Scene, wake: () => void) {
  const gallery = new Group();
  scene.add(gallery);
  const reel = createProjection(wake);
  const geometry = new PlaneGeometry(posterWidth, 1);
  const stations = exhibits.map(({ id, title, film }) => {
    const stop = tramAt(tramSecondsAt(id));
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "black";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = "white";
    c.fillRect(8, 8, 496, 368);
    c.fillStyle = "black";
    c.fillRect(14, 14, 484, 276);
    c.fillRect(14, 298, 484, 72);
    c.fillStyle = "white";
    c.font = "bold 40px monospace";
    c.textAlign = "center";
    c.fillText(title, 256, 348, 458);
    c.fillRect(18, 18, 476, 268);
    c.save();
    c.translate(256, 210);
    c.scale(2.15, 2.15);
    landmark(c, id, 0, false);
    c.restore();
    const map = new CanvasTexture(canvas);
    map.generateMipmaps = false;
    map.minFilter = map.magFilter = NearestFilter;
    const sign = new Mesh(geometry, new MeshBasicMaterial({ map }));
    sign.position.set(stop.x + .875 * Math.sin(stop.yaw), 1.74, stop.z - 1.95);
    gallery.add(sign);
    return { stop, sign, film, c };
  });
  const ray = new Raycaster();
  return {
    frame(pose: TramPose, time: number) {
      for (const { stop, sign, film, c } of stations) {
        // Keep printed posters in the world. Only the nearest screen needs a new frame.
        if (film && Math.hypot(pose.x - stop.x, pose.z - stop.z) < 8 && reel.render(film, time)) {
          c.drawImage(reel.canvas, 18, 18, 476, 268);
          sign.material.map!.needsUpdate = true;
        }
      }
    },
    pick(u: number, v: number, camera: PerspectiveCamera, pose: TramPose) {
      if (!pose.stopped) return false;
      ray.setFromCamera(new Vector2(2 * u - 1, 1 - 2 * v), camera);
      return ray.intersectObject(stations[pose.stop].sign).length > 0;
    },
    dispose() {
      reel.dispose();
      gallery.removeFromParent();
      geometry.dispose();
      for (const { sign } of stations) {
        sign.material.map!.dispose();
        sign.material.dispose();
      }
    },
  };
}
