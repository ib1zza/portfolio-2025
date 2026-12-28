import { Box3, MathUtils, Ray, Vector3, type PerspectiveCamera } from "three";
import { projectMap, blendAngle } from "./motorMap";
import { places } from "../island";
import type { Motor, Tram, TramPose } from "./contracts";
import { blocks, limitWalk } from "./motorBounds";

const eye = 1.58;
const seatSeconds = .85;
const streetYaw = 0.9;
const streetPitch = 0.49;
const entrances = blocks.map(({ x, z }) => new Box3(
  new Vector3(x - 1.1, 0, z + 3.9),
  new Vector3(x + 1.1, 2.85, z + 4.2),
));

function sidewalk(stop: number) {
  const block = blocks[stop];
  return new Vector3(block.x + 7.6, eye, block.z + 9.6);
}

function nearest(position: Vector3) {
  let index = 0;
  let distance = Infinity;
  for (const { stop, x, z } of blocks) {
    const d = (position.x - x) ** 2 + (position.z - z - 6) ** 2;
    if (d < distance) {
      distance = d;
      index = stop;
    }
  }
  return index;
}

function platformView(pose: TramPose) {
  for (const stop of [pose.stop, pose.nextStop]) {
    const block = blocks[stop];
    const distance = Math.hypot(pose.x - block.x, pose.z - block.z - 8);
    if (distance < 7) {
      const side = stop >= 3 && stop <= 5 ? -1 : 1;
      return side * Math.PI / 2 * (1 - MathUtils.smoothstep(distance, .6, 7));
    }
  }
  return 0;
}

function passengerPosition(point: Vector3, pose: TramPose, shift = 0) {
  return point.set(pose.x + (shift - 1) * Math.sin(pose.yaw), 1.85, pose.z + (shift - 1) * Math.cos(pose.yaw));
}

function atPlatform(p: Vector3, pose: TramPose) {
  return Math.abs(p.z - pose.z) >= 1.34 && Math.abs(p.x - pose.x) < 8;
}

function approach(angle: number, goal: number, response: number) {
  // Settle below a pixel so the paused camera can stop scheduling frames.
  return Math.abs(goal - angle) < .00001 ? goal : MathUtils.lerp(angle, goal, response);
}

export function createMotor(stop: number, riding: boolean, reduced: boolean): Motor {
  const foot = sidewalk(stop);
  const ray = new Ray();
  const hit = new Vector3();
  const car = new Box3();
  const origin = new Vector3();
  const platform = new Vector3();
  const threshold = new Vector3();
  const seat = new Vector3();
  const view = foot.clone();
  let yaw = riding ? 0 : streetYaw;
  let pitch = riding ? 0 : streetPitch;
  let goalYaw = yaw;
  let goalPitch = pitch;
  let startYaw = 0;
  let startPitch = 0;
  let heading = yaw;
  let windowAngle = 0;
  let seatProgress = 0;
  let seatShift = 0;
  let atWindow = false;
  let centering = 1;
  let fromYaw = 0;
  let fromPitch = 0;
  let exitRequested = false;
  let focus: number | "tram" = -1;
  let transition = 1;
  let duration = 1;
  let leaving = false;
  let projected = false;
  let stride = 0;

  function target(pose: TramPose) {
    if (pose.stopped && pose.doors > 0.6 && atPlatform(ray.origin, pose)) {
      car.min.set(pose.x - 3.5, 0, pose.z - 1);
      car.max.set(pose.x + 3.5, 2.7, pose.z + 1);
      if (ray.intersectBox(car, hit) && hit.distanceTo(ray.origin) < 6.5) return "tram";
    }
    for (let stop = 0; stop < entrances.length; stop++) {
      const box = entrances[stop];
      if (ray.origin.z <= box.max.z) continue;
      if (ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < 10) return stop;
      if (ray.direction.y <= 0 || ray.direction.y >= 0.7) continue;
      const dx = blocks[stop].x - ray.origin.x;
      const dz = blocks[stop].z + 4 - ray.origin.z;
      const distance = Math.hypot(dx, dz);
      const dot = dx * ray.direction.x + dz * ray.direction.z;
      if (distance < 10 && dot > 0.97 * distance * Math.hypot(ray.direction.x, ray.direction.z)) return stop;
    }
    return -1;
  }

  function transfer(tram: Tram, aboard: boolean) {
    const pose = tram.pose;
    tram.hold();
    startYaw = heading;
    startPitch = pitch;
    origin.copy(view);
    const side = aboard && foot.z < pose.z ? -1 : 1;
    passengerPosition(seat, pose, aboard ? 0 : seatShift);
    threshold.set(pose.x - 2.5 * Math.sin(pose.yaw), 1.85, pose.z);
    platform.copy(threshold);
    platform.y = eye;
    platform.z += side * 1.65;
    if (!aboard) foot.copy(sidewalk(pose.stop));
    motor.stop = pose.stop;
    motor.riding = aboard;
    motor.action = "";
    focus = -1;
    exitRequested = false;
    yaw = goalYaw = aboard ? 0 : streetYaw;
    pitch = goalPitch = aboard ? 0 : streetPitch;
    transition = reduced ? 1 : 0;
    const distance = platform.distanceTo(aboard ? origin : foot) + platform.distanceTo(threshold) + threshold.distanceTo(seat);
    duration = Math.max(1.05, distance / 6.1);
  }

  function interact(tram: Tram, aim: number | "tram") {
    if (transition < 1 || motor.mapProgress > 0) return;
    if (motor.riding) {
      if (tram.pose.stopped) transfer(tram, false);
      else exitRequested = true;
    } else if (aim === "tram" && tram.pose.stopped) {
      transfer(tram, true);
    } else if (typeof aim === "number" && aim >= 0) {
      motor.open = aim;
    }
  }

  const motor: Motor = {
    stop, riding, action: "", open: null,
    mapProgress: reduced ? 0 : 1,

    enter() {
      if (!leaving) motor.mapProgress = reduced ? 0 : 1;
      leaving = false;
    },

    leave() {
      exitRequested = false;
      leaving = true;
      motor.action = "";
      if (reduced) motor.mapProgress = 1;
    },

    save() {
      return { x: foot.x, z: foot.z, yaw, pitch };
    },

    restore(saved) {
      if (motor.riding || ![saved.x, saved.z, saved.yaw, saved.pitch].every(Number.isFinite)) return;
      foot.set(saved.x, eye, saved.z);
      view.copy(foot);
      yaw = goalYaw = saved.yaw;
      pitch = goalPitch = MathUtils.clamp(saved.pitch, -1.35, 1.35);
      motor.stop = nearest(foot);
      transition = 1;
      motor.mapProgress = 0;
      leaving = false;
    },

    visit(index, aboard, tram, paused = false) {
      if (motor.riding && aboard && index === motor.stop) return;
      if (motor.riding && !aboard && index === motor.stop && !tram.pose.stopped) {
        if (!paused) {
          exitRequested = true;
          return;
        }
        tram.summon(index);
        passengerPosition(view, tram.pose);
      }
      exitRequested = false;
      const relocated = index !== motor.stop;
      if (relocated || (aboard && (!tram.pose.stopped || tram.pose.stop !== index))) {
        tram.summon(index);
      }
      if (relocated || (!aboard && !motor.riding)) {
        foot.copy(sidewalk(index));
        motor.stop = index;
        yaw = goalYaw = aboard ? 0 : streetYaw;
        pitch = goalPitch = aboard ? 0 : streetPitch;
      }
      if (motor.riding !== aboard) {
        if (relocated || (aboard && (!atPlatform(foot, tram.pose) || foot.distanceTo(sidewalk(index)) > 5))) {
          foot.copy(sidewalk(index));
          view.copy(aboard ? foot : passengerPosition(seat, tram.pose));
        }
        transfer(tram, aboard);
      }
    },

    act(tram) {
      interact(tram, focus);
    },

    pick(u, v, camera: PerspectiveCamera, tram) {
      if (motor.riding) return;
      camera.updateMatrixWorld();
      ray.origin.copy(camera.position);
      ray.direction.set(2 * u - 1, 1 - 2 * v, 0.5).unproject(camera).sub(ray.origin).normalize();
      interact(tram, target(tram.pose));
    },

    update(dt, input, tram, camera, gallery = false) {
      const pose = tram.pose;
      if (exitRequested && pose.stopped && pose.doors > 0.7) transfer(tram, false);
      const flight = motor.mapProgress > 0 || leaving;
      const step = flight ? 0 : Math.min(0.08, dt);
      if (gallery && !atWindow && motor.riding) {
        const target = platformView(pose) - windowAngle;
        fromYaw = target + Math.atan2(Math.sin(yaw - target), Math.cos(yaw - target));
        fromPitch = pitch;
        centering = 0;
      }
      atWindow = gallery && motor.riding;
      if (!atWindow || input.lookX || input.lookY || input.turn) centering = 1;
      if (centering < 1) {
        centering = reduced || flight ? 1 : Math.min(1, centering + step / seatSeconds);
        const remaining = 1 - MathUtils.smootherstep(centering, 0, 1);
        yaw = goalYaw = fromYaw * remaining;
        pitch = goalPitch = fromPitch * remaining;
      }
      goalYaw -= input.lookX + 2.4 * step * input.turn;
      goalPitch = MathUtils.clamp(goalPitch - input.lookY, -1.35, 1.35);
      input.lookX = input.lookY = 0;
      const response = reduced ? 1 : 1 - Math.exp(-24 * step);
      yaw = approach(yaw, goalYaw, response);
      pitch = approach(pitch, goalPitch, response);
      if (!leaving) {
        // The sliding doors cover the front window while the car is at the platform.
        seatProgress = reduced || flight || !motor.riding
          ? Number(atWindow) : MathUtils.clamp(seatProgress + (atWindow ? 1 : -1) * step / seatSeconds, 0, 1);
        const blend = MathUtils.smootherstep(seatProgress, 0, 1);
        seatShift = 1.875 * blend;
        windowAngle = seatProgress > 0 ? platformView(pose) * blend : 0;
      }
      const zoom = 1 + .68 * Math.abs(windowAngle) / (Math.PI / 2) * MathUtils.smoothstep(camera.aspect, .72, 1.4);
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
      heading = yaw + (motor.riding ? pose.yaw + windowAngle : 0);
      if (motor.riding) {
        passengerPosition(view, pose, seatShift);
        motor.stop = pose.stop;
      } else {
        const { forward, right } = input;
        const length = Math.hypot(forward, right);
        const speed = input.sprint ? 6.4 : 3.8;
        const distance = transition < 1 || flight ? 0 : step * speed / Math.max(1, length);
        const c = Math.cos(yaw);
        const s = Math.sin(yaw);
        foot.x += (right * c - forward * s) * distance;
        foot.z -= (right * s + forward * c) * distance;
        limitWalk(foot, pose);
        motor.stop = nearest(foot);
        view.copy(foot);
        if (!reduced && length > 0) {
          stride += distance * length * 3.2;
          view.y += 0.024 * Math.sin(stride);
        }
      }

      let tilt = pitch;
      if (transition < 1) {
        transition = Math.min(1, transition + dt / duration);
        const t = MathUtils.smoothstep(transition, 0, 1);
        const start = motor.riding ? origin : foot;
        const walk = start.distanceTo(platform);
        const stepUp = platform.distanceTo(threshold);
        const aisle = threshold.distanceTo(seat);
        const d = (motor.riding ? t : 1 - t) * (walk + stepUp + aisle);
        if (d < walk) view.lerpVectors(start, platform, d / walk);
        else if (d < walk + stepUp) view.lerpVectors(platform, threshold, (d - walk) / stepUp);
        else view.lerpVectors(threshold, seat, (d - walk - stepUp) / aisle);
        heading = blendAngle(startYaw, heading, t);
        tilt = MathUtils.lerp(startPitch, pitch, t);
      }
      camera.position.copy(view);
      camera.rotation.set(tilt, heading, 0, "YXZ");
      if (flight) {
        const direction = leaving ? 1 : -1;
        const seconds = motor.riding ? 1.8 : 1.25;
        motor.mapProgress = reduced
          ? Number(leaving)
          : MathUtils.clamp(motor.mapProgress + direction * dt / seconds, 0, 1);
        if (motor.mapProgress > 0) {
          projectMap(camera, motor.mapProgress, motor.riding ? pose : undefined, seatShift);
          camera.updateMatrixWorld();
          projected = true;
          motor.action = "";
          focus = -1;
          return;
        }
      }
      if (projected) {
        camera.updateProjectionMatrix();
        projected = false;
      }
      ray.origin.copy(view);
      camera.getWorldDirection(ray.direction);
      focus = motor.riding || transition < 1 ? -1 : target(pose);
      if (transition < 1) motor.action = "";
      else if (motor.riding) {
        motor.action = exitRequested ? "Stop requested" : pose.stopped ? "Exit here" : "Request stop";
      } else if (focus === "tram") motor.action = "Board tram";
      else motor.action = focus < 0 ? "" : "Open " + places[focus].name;
    },
  };
  return motor;
}
