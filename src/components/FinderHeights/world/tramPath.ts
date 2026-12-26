import type { TramPose } from "./contracts";

const radius = 3.6;
const edge = 23.67;
const tangent = edge - radius;
const approach = tangent - 16;
const middle = 16 - 2 * radius;
const bend = Math.PI * radius / 2;
const acceleration = 2.8;
const turnSpeed = 3.15;
const maxSpeed = 5.2;
const dwell = 3.8;
const doorTime = 0.5;

type Section = number | "left" | "right";

function straight(length: number, entry: number, exit: number) {
  const peak = Math.min(maxSpeed, Math.sqrt(acceleration * length + (entry ** 2 + exit ** 2) / 2));
  const up = (peak - entry) / acceleration;
  const down = (peak - exit) / acceleration;
  const run = (entry + peak) * up / 2;
  const cruise = (length - run - (exit + peak) * down / 2) / peak;
  const duration = up + cruise + down;
  return {
    duration,
    distance(t: number) {
      if (t <= up) return entry * t + acceleration * t * t / 2;
      if (t <= up + cruise) return run + peak * (t - up);
      const remaining = duration - t;
      return length - exit * remaining - acceleration * remaining ** 2 / 2;
    },
  };
}

function platform(stop: number) {
  return {
    x: (stop % 3 - 1) * 16,
    z: Math.floor(stop / 3) * 16 - 8,
    yaw: stop >= 3 && stop <= 5 ? -1.5 * Math.PI : -Math.PI / 2,
  };
}

function leg(stop: number, ...sections: Section[]) {
  let start = platform(stop);
  let time = dwell;
  const segments = sections.map((section, i) => {
    const { x, z, yaw } = start;
    const length = typeof section === "number" ? section : bend;
    const turn = section === "left" ? 1 : section === "right" ? -1 : 0;
    const motion = turn
      ? { duration: bend / turnSpeed, distance: (t: number) => t * turnSpeed }
      : straight(length, i ? turnSpeed : 0, i < sections.length - 1 ? turnSpeed : 0);
    function at(d: number) {
      if (!turn) return { x: x - d * Math.sin(yaw), z: z - d * Math.cos(yaw), yaw };
      const angle = yaw + turn * d / radius;
      return {
        x: x + turn * radius * (Math.cos(angle) - Math.cos(yaw)),
        z: z - turn * radius * (Math.sin(angle) - Math.sin(yaw)),
        yaw: angle,
      };
    }
    const from = time;
    time += motion.duration;
    start = at(length);
    return { at, length, from, until: time, ...motion };
  });
  return { stop, segments, duration: time };
}

// Map and Walk share the very same straight lines, quarter turns and station clock.
const legs = [
  leg(4, 16),
  leg(3, approach, "left", middle, "left", approach),
  leg(6, 16),
  leg(7, 16),
  leg(8, approach, "left", 24 - radius + tangent, "left",
    2 * tangent, "left", tangent - 8 - radius, "left", approach),
  leg(0, 16),
  leg(1, 16),
  leg(2, approach, "right", middle, "right", approach),
  leg(5, 16),
];

export const tramPeriod = legs.reduce((total, leg) => total + leg.duration, 0);
export const tramStops = legs.map(({ stop }) => stop);
export const tramTrack = legs.flatMap(({ segments }) => segments.flatMap(({ at, length }) => {
  const count = Math.ceil(length / 0.39);
  return Array.from({ length: count }, (_, i) => at(length * i / count));
}));

export function tramSecondsAt(stop: number) {
  let seconds = 0;
  for (const leg of legs) {
    if (leg.stop === stop) return seconds;
    seconds += leg.duration;
  }
  return 0;
}

function clock(seconds: number) {
  let t = (seconds + doorTime) % tramPeriod;
  if (t < 0) t += tramPeriod;
  let index = 0;
  while (index < legs.length - 1 && t >= legs[index].duration) {
    t -= legs[index++].duration;
  }
  return { t, index };
}

// The destination blind advances one notch as the doors close.
export function tramBlind(seconds: number) {
  const { t, index } = clock(seconds);
  const p = Math.min(1, Math.max(0, 1 + (t - dwell) / doorTime));
  return index + p * p * (3 - 2 * p);
}

export function tramAt(seconds: number): TramPose {
  const { t, index } = clock(seconds);
  const { stop, segments } = legs[index];
  const point = platform(stop);
  if (t >= dwell) {
    let i = 0;
    while (i < segments.length - 1 && t >= segments[i].until) i++;
    const section = segments[i];
    const d = section.distance(t - section.from);
    // The body bridges the two bogies, each following its own point on the rail.
    const offset = (19 + 12) / 16;
    const front = d + offset > section.length && i + 1 < segments.length
      ? segments[i + 1].at(d + offset - section.length) : section.at(d + offset);
    const rear = d < offset && i > 0
      ? segments[i - 1].at(segments[i - 1].length + d - offset) : section.at(d - offset);
    point.x = (front.x + rear.x) / 2;
    point.z = (front.z + rear.z) / 2;
    const yaw = Math.atan2(rear.x - front.x, rear.z - front.z);
    point.yaw = yaw + 2 * Math.PI * Math.round((point.yaw - yaw) / (2 * Math.PI));
  }
  const door = Math.max(0, Math.min(1, t / doorTime, (dwell - t) / doorTime));
  return {
    ...point, stop, nextStop: legs[(index + 1) % legs.length].stop,
    stopped: t < dwell, doors: door * door * (3 - 2 * door),
  };
}

export function createRoute() {
  let seconds = 0;
  return {
    advance(dt: number) {
      seconds += dt;
      return tramAt(seconds);
    },
    getTime: () => seconds,
    setTime(t: number) {
      if (Number.isFinite(t)) seconds = t;
    },
    summon(stop: number) {
      if (legs.some((leg) => leg.stop === stop)) seconds = tramSecondsAt(stop);
    },
    hold() {
      const { t } = clock(seconds);
      if (t < dwell) seconds -= Math.max(0, t - (dwell - doorTime - 2.4));
    },
  };
}
