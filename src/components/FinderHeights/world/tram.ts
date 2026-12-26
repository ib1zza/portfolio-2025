import type { Scene } from "three";
import type { Tram } from "./contracts";
import { createMapTram, createTramModel } from "./tramModel";
import { createRoute } from "./tramPath";
import { track } from "./tramRoute";
import { signMaterial } from "./tramSigns";

export function createTram(scene: Scene, night: boolean): Tram {
  const signs = signMaterial();
  const model = createTramModel(signs);
  const map = createMapTram();
  const rails = track(signs);
  map.visible = rails.map.visible = false;
  rails.setNight(night);
  const route = createRoute();
  const pose = route.advance(0);
  scene.add(rails.group, model.body, rails.map, map);

  function update(dt: number) {
    Object.assign(pose, route.advance(dt));
    const body = map.visible ? map : model.body;
    body.position.set(pose.x, -0.04, pose.z);
    body.rotation.y = pose.yaw;
    if (!map.visible) model.update(pose, night, route.getTime());
    return pose;
  }
  update(0);
  return {
    pose,
    update,
    setMapProgress(progress) {
      const distant = progress > (map.visible ? 0.78 : 0.85);
      if (distant === map.visible) return;
      map.visible = rails.map.visible = distant;
      model.body.visible = rails.group.visible = !distant;
      update(0);
    },
    getTime: route.getTime,
    setTime(seconds) {
      route.setTime(seconds);
      update(0);
    },
    summon(stop) {
      route.summon(stop);
      update(0);
    },
    hold() {
      route.hold();
      update(0);
    },
    setNight(enabled) {
      night = enabled;
      rails.setNight(night);
      update(0);
    },
  };
}
