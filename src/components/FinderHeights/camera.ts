import { createProjection, type Screening } from "./projection";
import { portfolio } from "../../data/portfolio";
import {
  createPicker,
  boatAt,
  carAt,
  drawIsland,
  places,
  type Point,
} from "./island";
import { drawStreet, type StreetHit } from "./Street";
import { canvasRect } from "./doorRect";
import { createMotionRecorder } from "./filmstrip/motionRecorder";
import { tramPeriod, tramSecondsAt } from "./world/tramPath";

export type Ride = "Map" | "Tram" | "Ferry" | "Stop" | "Walk";
export type View = {
  ride: Ride;
  stop: number;
  night: boolean;
  paused: boolean;
  show?: Screening;
  gallery?: boolean;
};
export const initial: View = {
  ride: "Map",
  stop: 4,
  night: false,
  paused: false,
};
export function loadView(search = location.search): View {
  const query = new URLSearchParams(search);
  const stop = places.findIndex((p) => p.url === query.get("stop"));
  const ride = query.get("ride");
  const show = portfolio.projects.find((project) => project.id === query.get("show"));
  const paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (show) {
    return { ride: "Stop", stop: 1, night: query.get("night") !== "0", paused, show: show.id };
  }
  return {
    ...initial,
    ...(ride === "Tram" && query.get("line") === "9" && { gallery: true }),
    night: query.has("night") && query.get("night") !== "0",
    paused,
    stop: stop < 0 ? initial.stop : stop,
    ride:
      ride === "Tram" || ride === "Ferry" || ride === "Walk" ? ride : stop < 0 ? "Map" : "Stop",
  };
}

export function routeQuery(view: View) {
  if (typeof view.show === "object") return "";
  const query = new URLSearchParams();
  if (view.show) {
    query.set("show", view.show);
    if (!view.night) query.set("night", "0");
    return "?" + query;
  }
  if (view.ride !== "Map" && view.ride !== "Stop") query.set("ride", view.ride);
  if (view.ride === "Stop" || view.ride === "Walk" || view.ride === "Tram") {
    query.set("stop", places[view.stop].url);
  }
  if (view.ride === "Tram" && view.gallery) query.set("line", "9");
  if (view.night) query.set("night", "1");
  return query.size ? "?" + query : "";
}

export function start(
  canvas: HTMLCanvasElement,
  getView: () => View,
  tramTime: { current: number },
  onStop?: (stop: number) => void,
) {
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const pickAt = createPicker();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let transition: ReturnType<typeof iris> | null = null;
  let view = getView();
  let disposed = false;
  const recorder = createMotionRecorder(canvas, () => !disposed && !view.paused);
  const routeTime = () => tramTime.current < 0 ? tramSecondsAt(view.stop) : tramTime.current;
  let car = carAt(routeTime());
  let streetHits: StreetHit[] = [];
  let projection: ReturnType<typeof createProjection> | undefined;
  let position = view.stop;
  let dragging = false;
  function remaining() {
    const delta = view.stop - position;
    return delta - Math.round(delta / places.length) * places.length;
  }
  let last = 0, id = 0, t = 0;
  let x = 0, y = 0, z = 1;
  function resize(initial = false) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const ratio = Math.max(
      0.35,
      canvas.clientWidth / Math.max(1, canvas.clientHeight),
    );
    const width = Math.max(598, Math.min(1260, Math.round(550 * ratio)));
    const height = Math.max(1, Math.round(width / ratio));
    if (!initial && canvas.width === width && canvas.height === height) return;
    transition = null;
    canvas.width = width;
    canvas.height = height;
    paint();
  }
  const size = () => Math.min(canvas.width / 833, canvas.height / 550);
  function point(p: Point) {
    return {
      x:
        x +
        ((p.x * canvas.width) / canvas.clientWidth - canvas.width / 2) /
          size() /
          z,
      y:
        y +
        ((p.y * canvas.height) / canvas.clientHeight - canvas.height / 2) /
          size() /
          z,
    };
  }

  function follow(a: number) {
    if (view.ride === "Walk") {
      if (!dragging) {
        position += remaining() * a;
        if (Math.abs(remaining()) < 0.001) position = view.stop;
      }
      return;
    }
    const target =
      view.ride === "Tram"
        ? car
        : view.ride === "Ferry"
          ? boatAt(t)
          : view.ride === "Stop"
            ? places[view.stop]
            : { x: 0, y: 0 };
    const zoom = view.ride === "Map" ? 1 : view.ride === "Stop" ? 2.45 : 2.9;
    x += (target.x - x) * a;
    y += (target.y - (view.ride === "Stop" ? 43 : 0) - y) * a;
    z += (zoom - z) * a;
  }
  function iris(entering: boolean) {
    const previous = document.createElement("canvas");
    previous.width = canvas.width;
    previous.height = canvas.height;
    previous.getContext("2d")!.drawImage(canvas, 0, 0);
    const stop = places[view.stop];
    const u = canvas.width / 2 + (stop.x - x) * size() * z;
    const v = canvas.height / 2 + (stop.y - 43 - y) * size() * z;
    const cx = u < 0 || u > canvas.width ? canvas.width / 2 : u;
    const cy = v < 0 || v > canvas.height ? canvas.height / 2 : v;
    const max = Math.hypot(Math.max(cx, canvas.width - cx), Math.max(cy, canvas.height - cy));
    const start = performance.now();
    return () => {
      const progress = (performance.now() - start) / 360;
      if (progress >= 1) {
        transition = null;
        return;
      }
      const ease = (1 - Math.cos(Math.PI * progress)) / 2;
      const r = max * (entering ? ease : 1 - ease);
      c.save();
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      if (entering) c.rect(0, 0, canvas.width, canvas.height);
      c.clip("evenodd");
      c.drawImage(previous, 0, 0);
      c.restore();
      c.save();
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.strokeStyle = "white";
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = "black";
      c.lineWidth = 2;
      c.stroke();
      c.restore();
    };
  }
  function pick(p: Point) {
    if (view.ride === "Walk") {
      const u = p.x * canvas.width / canvas.clientWidth;
      const v = p.y * canvas.height / canvas.clientHeight;
      const hit = streetHits.find(({ x, y, width, height }) =>
        u >= x && u < x + width && v >= y && v < y + height,
      );
      return hit?.index ?? -1;
    }
    return pickAt(point(p), t, car);
  }
  function paint() {
    if (view.show) {
      projection ??= createProjection(() => {
        if (!id) id = requestAnimationFrame(draw);
      });
      projection.render(view.show, t);
      canvas.style.cursor = "pointer";
      const w = Math.min(canvas.width - 18, (canvas.height - 18) * 16 / 9);
      const h = Math.round(w * 9 / 16);
      const x = Math.round((canvas.width - w) / 2);
      const y = Math.round((canvas.height - h) / 2);
      c.fillStyle = view.night ? "black" : "white";
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.fillStyle = view.night ? "white" : "black";
      c.fillRect(x - 3, y - 3, w + 6, h + 6);
      c.imageSmoothingEnabled = false;
      c.drawImage(projection.canvas, x, y, w, h);
      return;
    }
    if (projection) {
      projection.dispose();
      projection = undefined;
    }
    if (view.ride === "Walk") {
      canvas.style.cursor = dragging ? "grabbing" : "grab";
      c.save();
      streetHits = drawStreet(c, position, t, view.night, view.stop, dragging || Math.abs(remaining()) > 0.01);
      c.restore();
    } else {
      canvas.style.cursor = "default";
      paintCity();
    }
    transition?.();
    const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const tone = pixels.data[i] < 136 ? 0 : 255;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = tone;
    }
    c.putImageData(pixels, 0, 0);
  }
  function paintCity() {
    c.fillStyle = view.night ? "black" : "white";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.translate(canvas.width / 2, canvas.height / 2);
    c.scale(size() * z, size() * z);
    c.translate(-x, -y);
    drawIsland(c, t, view.night, view.ride === "Stop" ? view.stop : -1, car);
    c.restore();
  }
  function draw(now: number) {
    id = 0;
    if (!view.paused) {
      id = requestAnimationFrame(draw);
      if (now - last < 31) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      if (typeof view.show !== "object") {
        tramTime.current = (routeTime() + dt) % tramPeriod;
        car = carAt(tramTime.current);
      }
      if (view.gallery && car.stop !== view.stop) onStop?.(car.stop);
      follow(1 - Math.exp(-dt * (view.ride === "Walk" ? 11 : 6)));
    }
    paint();
    recorder.frame(now);
  }
  const observer = new ResizeObserver(() => resize());
  observer.observe(canvas);
  follow(1);
  resize(true);
  last = performance.now();
  if (!view.paused) id = requestAnimationFrame(draw);
  return {
    pick,
    doorRect(stop: number) {
      if (view.ride !== "Walk") return null;
      const door = streetHits.find((hit) => hit.index === stop)?.door;
      return door ? canvasRect(canvas, door.left, door.top, door.right, door.bottom) : null;
    },
    get tramStop() {
      return car.stop;
    },
    record: recorder.record,
    postcard() {
      transition = null;
      paint();
      return canvas;
    },
    get position() {
      return position;
    },
    walk(to: number) {
      transition = null;
      dragging = true;
      position = to;
      if (!id) id = requestAnimationFrame(draw);
    },
    release() {
      dragging = false;
      if (view.paused) follow(1);
      if (!id) id = requestAnimationFrame(draw);
    },
    refresh() {
      const next = getView();
      if (view === next) return;
      const moved = next.ride !== view.ride || next.stop !== view.stop;
      const screening = next.show !== view.show;
      const enterStreet = view.ride !== "Walk" && next.ride === "Walk";
      const leaveStreet = view.ride === "Walk" && next.ride !== "Walk";
      const resumed = view.paused && !next.paused;
      view = next;
      car = carAt(routeTime());
      if (view.paused || moved) transition = null;
      if (enterStreet || leaveStreet) {
        dragging = false;
        streetHits = [];
        if (enterStreet) position = view.stop;
        else follow(1);
        if (!view.paused && !reduced.matches) transition = iris(enterStreet);
      }
      if (view.paused) {
        recorder.cancel();
        cancelAnimationFrame(id);
        id = 0;
        if (moved) follow(1);
        paint();
      } else {
        if (enterStreet || leaveStreet || screening) paint();
        if (resumed) {
          last = performance.now();
          if (!id) id = requestAnimationFrame(draw);
        }
      }
    },
    dispose() {
      disposed = true;
      recorder.cancel();
      projection?.dispose();
      observer.disconnect();
      cancelAnimationFrame(id);
    },
  };
}

export function postcard(canvas: HTMLCanvasElement, caption: string) {
  const card = document.createElement("canvas");
  card.width = canvas.width + 40;
  card.height = canvas.height + 74;
  const c = card.getContext("2d")!;
  c.fillStyle = "white";
  c.fillRect(0, 0, card.width, card.height);
  c.strokeStyle = "black";
  c.lineWidth = 2;
  c.strokeRect(6, 6, card.width - 12, card.height - 12);
  c.drawImage(canvas, 20, 20);
  c.strokeRect(19, 19, canvas.width + 2, canvas.height + 2);
  c.fillStyle = "black";
  c.font = "bold 18px monospace";
  c.textAlign = "center";
  c.fillText(
    "FINDER HEIGHTS  /  " + caption.toUpperCase(),
    card.width / 2,
    card.height - 22,
    card.width - 46,
  );
  return card;
}

export function savePostcard(card: HTMLCanvasElement) {
  const link = document.createElement("a");
  link.href = card.toDataURL();
  link.download = "Finder-Heights.png";
  link.click();
}
