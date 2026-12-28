import {
  Color, DirectionalLight, HemisphereLight, Matrix4, PerspectiveCamera, Scene,
  WebGLRenderer, Texture, type Material, type Mesh, type InstancedMesh,
} from "three";
import type { WorldProps } from "../WorldCanvas";
import { createMotionRecorder } from "../filmstrip/motionRecorder";
import { appPath } from "../../../utils/appPath";
import { createCinema } from "./cinema";
import { createInkPass } from "./inkPass";
import { addBuildings } from "./buildings";
import { addEnvironment } from "./environment";
import { projectDoor } from "./doorProjection";
import { framePrint, printPose } from "./printView";
import { captureStereo } from "./stereo";
import { readDoor, rememberDoor } from "./position";
import { createOverview, overhead } from "./overview";
import { tramCameraProgress } from "./motorMap";
import { createMotor } from "./motor";
import { createExhibition } from "./tramExhibition";
import { createTram } from "./tram";
import type { WalkPose, WorldInput } from "./contracts";

function release(scene: Scene) {
  const materials = new Set<Material>();
  scene.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.geometry) return;
    mesh.geometry.dispose();
    if ((object as InstancedMesh).isInstancedMesh) (object as InstancedMesh).dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((m) => materials.add(m));
    else materials.add(mesh.material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) value.dispose();
    }
    material.dispose();
  }
  scene.clear();
}

export type World = ReturnType<typeof createWorld>;

export function createWorld(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  props: WorldProps,
  input: WorldInput,
  onAction: (action: string) => void,
) {
  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const island = new Scene();
  const streetNear = .045;
  const camera = new PerspectiveCamera(72, 1, streetNear, 178);
  const pass = createInkPass(renderer, camera);
  const overview = createOverview(camera);
  const previousCamera = new Matrix4();
  const previousLens = new Matrix4();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let motor = createMotor(props.stop, props.mode === "Tram", reduced);
  const tram = createTram(scene, props.night);
  if (props.tramTime.current >= 0) tram.setTime(props.tramTime.current);
  else tram.summon(props.stop);
  const arrival = props.mode === "Walk" && readDoor(props.stop, true);
  if (arrival) motor.restore(arrival);
  scene.add(island);
  let animate: ReturnType<typeof addEnvironment>;
  let animateBuildings: ReturnType<typeof addBuildings>;
  let onMap = overhead(props.mode);
  let exhibition: ReturnType<typeof createExhibition> | undefined;
  let cinema: ReturnType<typeof createCinema> | undefined;
  let screenProgress = 1;
  let showing: WorldProps["show"];
  let lastWalk: WalkPose | null = null;
  let pin: HTMLButtonElement | null = null;
  let ascending = false;
  let first = true;
  let restoring = false;
  let time = 0;
  let frame = 0;
  let last = 0;
  let deadline = 0;
  let settledMap = false;
  let sized = false;
  let disposed = false;
  let action = "";
  let current = props;
  let dirty = true;
  let shutter: Animation | undefined;
  let exposure: AbortController | undefined;
  let streetFrame: (() => void) | undefined;
  const recorder = createMotionRecorder(canvas, () =>
    !disposed && sized && current.active && !current.paused && current.print === undefined);

  function illuminate(night: boolean) {
    release(island);
    const sky = night ? 0x000000 : 0xffffff;
    scene.background = new Color(sky);

    const light = new DirectionalLight(0xffffff, night ? 1.2 : 2.1);
    light.position.set(-16, 25, 16);
    island.add(light, new HemisphereLight(0xffffff, 0xaaaaaa, night ? 1.5 : 2.2));
    animate = addEnvironment(island, night, camera);
    animateBuildings = addBuildings(island, night, wake);
    animateBuildings.setPictures(current.pictures, current.onPrints);
    tram.setNight(night);
    dirty = true;
  }

  function requestMotion() {
    if (!frame && !disposed && sized && current.active && !document.hidden) frame = requestAnimationFrame(render);
  }

  function suspend() {
    exposure?.abort();
    recorder.cancel();
    cancelAnimationFrame(frame);
    frame = last = deadline = 0;
  }

  function wake() {
    dirty = true;
    requestMotion();
  }

  function resize() {
    if (disposed || !current.active || document.hidden) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) {
      sized = false;
      suspend();
      return;
    }
    const scale = Math.min(1, 1300 / w, 950 / h);
    const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
    if (sized && canvas.width === width && canvas.height === height && camera.aspect === w / h) return;
    sized = true;
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    camera.aspect = w / h;
    camera.fov = Math.max(88, Math.min(93, 82 - (camera.aspect - 1) * 11));
    camera.updateProjectionMatrix();
    wake();
  }

  function placePin() {
    if (!pin) return;
    if (current.mode !== "Map" || !lastWalk || !onMap) {
      pin.hidden = true;
      return;
    }
    const { u, v, angle } = overview.locate(lastWalk);
    pin.hidden = u < 0 || u > 1 || v < 0 || v > 1;
    pin.style.left = u * 100 + "%";
    pin.style.top = v * 100 + "%";
    pin.style.setProperty("--heading", angle + "rad");
  }

  function descend() {
    const riding = current.mode === "Tram";
    const sameDestination = riding === motor.riding && (riding || current.stop === motor.stop);
    if (!sameDestination && !onMap) return;
    lastWalk = null;
    if (sameDestination) motor.enter();
    else motor = createMotor(current.stop, riding, reduced);
    if (onMap) camera.updateProjectionMatrix();
    ascending = onMap = false;
  }

  function visitPrint(index: number) {
    cinema?.dispose();
    cinema = undefined;
    showing = undefined;
    screenProgress = 1;
    exhibition?.dispose();
    exhibition = undefined;
    ascending = onMap = restoring = false;
    lastWalk = null;
    motor = createMotor(current.stop, false, reduced);
    motor.restore(printPose(index));
    if (action) {
      action = "";
      onAction(action);
    }
    last = deadline = 0;
  }

  function preparePrint(index: number) {
    framePrint(camera, index);
    animate(time, 0, 0);
    animateBuildings(time, -1, 0);
    tram.setMapProgress(0);
    first = false;
  }

  function streetReady() {
    if (current.print !== undefined) return !dirty;
    return !first && !dirty && !restoring && !onMap && !ascending && !cinema &&
      !motor.riding && motor.mapProgress === 0;
  }

  function render(now: number) {
    frame = 0;
    if (disposed || !current.active || document.hidden || !sized) return;
    if (current.print !== undefined) {
      if (dirty) {
        preparePrint(current.print);
        pass.render(scene);
        dirty = false;
        streetFrame?.();
      }
      return;
    }
    const interval = cinema && current.show && screenProgress === 0 ? 1000 / 24
      : onMap && !cinema && settledMap ? 1000 / 30 : 0;
    if (!dirty && interval && now < deadline - .5) {
      requestMotion();
      return;
    }
    // Keep fractional frame times across monitor refreshes. Input bypasses the limit.
    deadline = interval ? (!dirty && deadline && now < deadline + interval ? deadline : now) + interval : 0;
    const dt = last ? Math.min((now - last) / 1000, 0.08) : 1 / 60;
    last = now;
    if (restoring) {
      restoring = false;
      const checkpoint = readDoor(current.stop);
      if (checkpoint && current.mode === "Walk") {
        if (motor.riding) motor = createMotor(current.stop, false, reduced);
        motor.restore(checkpoint);
        if (motor.mapProgress === 0) {
          ascending = onMap = false;
          lastWalk = null;
          camera.updateProjectionMatrix();
        }
      }
      dirty = true;
    }
    if (!current.paused) {
      time += dt;
      if (typeof current.show !== "object") tram.update(current.gallery && tram.pose.doors === 1 ? dt * .55 : dt);
    }
    const map = overhead(current.mode);
    previousCamera.copy(camera.matrixWorld);
    previousLens.copy(camera.projectionMatrix);
    if (!onMap) {
      motor.update(dt, input, tram, camera, current.gallery);
      if (ascending && motor.mapProgress === 1) {
        onMap = true;
        ascending = false;
        if (!map) descend();
      }
    }
    if (onMap && current.show) {
      cinema ??= createCinema(scene, wake, typeof current.show === "object");
      showing = current.show;
    }
    if (cinema && showing) {
      const step = (first && typeof showing === "string") || reduced || current.paused ? 1 : dt / .84;
      screenProgress = Math.max(0, Math.min(1, screenProgress + (current.show ? -step : step)));
      if (screenProgress === 1) {
        cinema.dispose();
        cinema = undefined;
        showing = undefined;
        camera.updateProjectionMatrix();
        if (!map) {
          descend();
          motor.update(0, input, tram, camera, current.gallery);
        }
      } else {
        cinema.frame(showing, time, camera, screenProgress);
      }
    }
    const progress = cinema ? screenProgress : onMap ? 1 : motor.mapProgress;
    if (current.gallery && current.mode === "Tram" && progress < .78 && !cinema) {
      exhibition ??= createExhibition(scene, wake);
      exhibition.frame(tram.pose, time);
    } else if (exhibition) {
      exhibition.dispose();
      exhibition = undefined;
    }
    if (progress > 0 && (dirty || !settledMap || progress < 1 || cinema)) {
      const amount = first || reduced || current.paused ? 1 : 1 - Math.exp(-dt * 9);
      settledMap = overview.project(current.mode, current.stop, time, amount, progress);
    }
    first = false;
    current.tramTime.current = tram.getTime();
    const moved = !previousCamera.equals(camera.matrixWorld) || !previousLens.equals(camera.projectionMatrix);
    const nextAction = map ? "" : motor.action;
    if (dirty || moved) placePin();
    if (dirty || action !== nextAction || !current.paused || moved) {
      animate(time, progress, motor.riding ? tramCameraProgress(progress) : progress);
      animateBuildings(time, nextAction.startsWith("Open ") ? motor.stop : -1, progress);
      tram.setMapProgress(progress);
      pass.render(scene);
      recorder.frame(now);
      dirty = false;
      if (streetFrame && streetReady()) streetFrame();
    }
    if (action !== nextAction) {
      action = nextAction;
      onAction(action);
    }
    const moving = !onMap && (moved || ascending || motor.mapProgress > 0 ||
      input.turn !== 0 || (!motor.riding && (input.forward !== 0 || input.right !== 0)));
    if (!current.paused || moving || (cinema && screenProgress > 0)) requestMotion();
    else last = 0;
    if (map || ascending || cinema) return;
    const mode = motor.riding ? "Tram" : "Walk";
    if (mode !== current.mode) current.onRide(mode, motor.stop);
    else if (motor.stop !== current.stop) current.onStop(motor.stop);
    if (motor.open !== null) {
      const door = motor.open;
      motor.open = null;
      current.onOpen(door);
    }
  }

  illuminate(props.night);
  if (props.print !== undefined) visitPrint(props.print);
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const resume = () => {
    if (location.pathname === appPath("finder-heights")) {
      restoring = true;
      requestMotion();
    }
  };
  window.addEventListener("popstate", resume);
  const visibility = () => {
    if (document.hidden) suspend();
    else {
      resize();
      wake();
    }
  };
  document.addEventListener("visibilitychange", visibility);
  return {
    setWalkPin(element: HTMLButtonElement | null) {
      pin = element;
      placePin();
    },
    resumeWalk() {
      if (lastWalk && onMap) current.onRide("Walk", motor.stop);
    },
    remember() {
      rememberDoor(motor);
    },
    doorRect: (stop: number) => current.mode === "Walk" ? projectDoor(canvas, camera, stop) : null,
    get tramStop() {
      return tram.pose.stop;
    },
    pickMap(u: number, v: number) {
      return onMap ? overview.pick(u, v, time, tram.getTime()) : -1;
    },
    pan(dx: number, dy: number) {
      overview.pan(dx, dy);
      wake();
    },
    zoom(delta: number, u?: number, v?: number) {
      overview.zoom(delta, u, v);
      wake();
    },
    resetMap() {
      overview.reset();
      wake();
    },
    sync(next: WorldProps) {
      const previous = current;
      current = next;
      if (next.mode !== "Walk" || next.show || next.print !== previous.print) exposure?.abort();
      if (next.paused || next.print !== undefined) recorder.cancel();
      if (previous.night !== next.night) illuminate(next.night);
      else if (previous.pictures !== next.pictures) animateBuildings.setPictures(next.pictures, next.onPrints);
      const printChanged = previous.print !== next.print;
      if (printChanged) {
        shutter?.cancel();
        if (next.print !== undefined) {
          visitPrint(next.print);
          if (!reduced && next.active) {
            shutter = canvas.animate?.({ clipPath: ["inset(48% 0)", "inset(0% 0)"] },
              { duration: 180, easing: "ease-out" });
          }
        } else {
          camera.near = streetNear;
          camera.zoom = 1;
          camera.updateProjectionMatrix();
        }
      }
      // Ride here can recall a departing car to the same stop when the guide closes.
      const recall = !previous.active && next.active && next.mode === "Tram" && next.tramTime.current < 0;
      const changed = recall || next.mode !== previous.mode || next.stop !== previous.stop ||
        !!next.show !== !!previous.show;
      if (changed && next.print === undefined) {
        if (next.tramTime.current < 0) tram.summon(next.stop);
        if (overhead(next.mode)) {
          if (typeof previous.show !== "object" && typeof next.show !== "object") overview.reset();
          if (!onMap) {
            if (previous.mode === "Walk" && !motor.riding) lastWalk = motor.save();
            motor.leave();
            ascending = true;
          }
        } else if (overhead(previous.mode) || ascending || cinema) {
          if (!cinema) descend();
        } else if (next.stop !== motor.stop || (next.mode === "Tram") !== motor.riding) {
          motor.visit(next.stop, next.mode === "Tram", tram, next.paused);
        }
      }
      if (!next.active) suspend();
      else if (!previous.active) visibility();
      else if (printChanged || changed || previous.gallery !== next.gallery || previous.show !== next.show || previous.paused !== next.paused || previous.night !== next.night) {
        wake();
      }
    },
    requestMotion,
    act() {
      motor.act(tram);
      requestMotion();
    },
    pick(u: number, v: number) {
      if (exhibition?.pick(u, v, camera, tram.pose)) current.onOpen(tram.pose.stop);
      else motor.pick(u, v, camera, tram);
      requestMotion();
    },
    record: recorder.record,
    async stereo(signal: AbortSignal) {
      signal.throwIfAborted();
      if (disposed || !sized || !current.active || document.hidden || context.isContextLost()) {
        throw new DOMException("Camera stopped", "AbortError");
      }
      if (exposure || current.mode !== "Walk" || current.show) {
        throw new DOMException("Street camera not ready", "InvalidStateError");
      }
      const shot = new AbortController();
      exposure = shot;
      const cancel = () => shot.abort(signal.reason);
      signal.addEventListener("abort", cancel);
      const timeout = window.setTimeout(() => shot.abort(new DOMException("Camera stalled", "TimeoutError")), 8000);
      try {
        if (!streetReady()) {
          await new Promise<void>((resolve, reject) => {
            streetFrame = resolve;
            shot.signal.addEventListener("abort", () => reject(shot.signal.reason), { once: true });
          });
          streetFrame = undefined;
          shot.signal.throwIfAborted();
        }
        return await captureStereo(renderer, scene, camera, () => animate(time, 0, 0), shot.signal, current.print);
      } finally {
        window.clearTimeout(timeout);
        signal.removeEventListener("abort", cancel);
        streetFrame = undefined;
        exposure = undefined;
      }
    },
    postcard() {
      if (current.print !== undefined && dirty) preparePrint(current.print);
      pass.render(scene);
      return canvas;
    },
    dispose() {
      disposed = true;
      shutter?.cancel();
      suspend();
      observer.disconnect();
      window.removeEventListener("popstate", resume);
      document.removeEventListener("visibilitychange", visibility);
      exhibition?.dispose();
      cinema?.dispose();
      release(scene);
      pass.dispose();
      renderer.dispose();
    },
  };
}
