import {
  Color, DirectionalLight, HemisphereLight, Matrix4, PerspectiveCamera, Scene,
  WebGLRenderer, Texture, type Material, type Mesh, type InstancedMesh,
} from "three";
import type { WorldProps } from "../WorldCanvas";
import { createCinema } from "./cinema";
import { createInkPass } from "./inkPass";
import { addBuildings } from "./buildings";
import { addEnvironment } from "./environment";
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
  const camera = new PerspectiveCamera(72, 1, 0.045, 178);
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
  let animate: (time: number, progress: number, cameraProgress: number) => void;
  let animateBuildings: (time: number, activeId: number, progress: number) => void;
  let onMap = overhead(props.mode);
  let exhibition: ReturnType<typeof createExhibition> | undefined;
  let cinema: ReturnType<typeof createCinema> | undefined;
  let screenProgress = 1;
  let showing = "";
  let lastWalk: WalkPose | null = null;
  let pin: HTMLButtonElement | null = null;
  let ascending = false;
  let first = true;
  let restoring = false;
  let time = 0;
  let frame = 0;
  let last = 0;
  let action = "";
  let current = props;
  let dirty = true;

  function illuminate(night: boolean) {
    release(island);
    const sky = night ? 0x000000 : 0xffffff;
    scene.background = new Color(sky);

    const light = new DirectionalLight(0xffffff, night ? 1.2 : 2.1);
    light.position.set(-16, 25, 16);
    island.add(light, new HemisphereLight(0xffffff, 0xaaaaaa, night ? 1.5 : 2.2));
    animate = addEnvironment(island, night);
    animateBuildings = addBuildings(island, night);
    tram.setNight(night);
    dirty = true;
  }

  function requestMotion() {
    if (!frame && current.active && !document.hidden) frame = requestAnimationFrame(render);
  }

  function wake() {
    dirty = true;
    requestMotion();
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1, 1300 / w, 950 / h);
    const width = Math.round(w * scale), height = Math.round(h * scale);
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

  function render(now: number) {
    frame = 0;
    if (!current.active || document.hidden) return;
    if (cinema && current.show && screenProgress === 0 && !dirty && now - last < 1000 / 24) {
      frame = requestAnimationFrame(render);
      return;
    }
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
      tram.update(current.gallery && tram.pose.doors === 1 ? dt * .55 : dt);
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
      cinema ??= createCinema(scene, wake);
      showing = current.show;
    }
    if (cinema) {
      const step = first || reduced || current.paused ? 1 : dt / .84;
      screenProgress = Math.max(0, Math.min(1, screenProgress + (current.show ? -step : step)));
      if (screenProgress === 1) {
        cinema.dispose();
        cinema = undefined;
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
    if (progress > 0) {
      const amount = first || reduced || current.paused ? 1 : 1 - Math.exp(-dt * 9);
      overview.project(current.mode, current.stop, time, amount, progress);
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
      dirty = false;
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
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const resume = () => {
    if (location.pathname === "/finder-heights") {
      restoring = true;
      requestMotion();
    }
  };
  window.addEventListener("popstate", resume);
  const visibility = () => {
    last = 0;
    if (!document.hidden) wake();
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
      if (previous.night !== next.night) illuminate(next.night);
      const changed = next.mode !== previous.mode || next.stop !== previous.stop ||
        !!next.show !== !!previous.show;
      if (changed) {
        if (next.tramTime.current < 0) tram.summon(next.stop);
        if (overhead(next.mode)) {
          overview.reset();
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
      if (!next.active) {
        cancelAnimationFrame(frame);
        frame = last = 0;
      } else if (changed || previous.gallery !== next.gallery || previous.show !== next.show || previous.paused !== next.paused || previous.night !== next.night || !previous.active) {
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
    postcard() {
      pass.render(scene);
      return canvas;
    },
    dispose() {
      cancelAnimationFrame(frame);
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
