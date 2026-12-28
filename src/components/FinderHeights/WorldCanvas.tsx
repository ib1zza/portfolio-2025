import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref, type RefObject } from "react";
import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";
import { Controls } from "./world/Controls";
import { MapControls } from "./world/MapControls";
import type { Ride, View } from "./camera";
import type { RecordMotion } from "./filmstrip/motionRecorder";
import type { WorldInput } from "./world/contracts";
import type { World } from "./world/runtime";

export interface WorldHandle {
  focus(): void;
  resetMap(): void;
  readonly tramStop: number | undefined;
  doorRect(stop: number): DOMRect | null;
  remember(): void;
  postcard(): HTMLCanvasElement | null;
  stereo(signal: AbortSignal): Promise<readonly ImageData[]>;
  record: RecordMotion;
}

type Mode = "Walk" | "Tram";

export interface WorldProps {
  ref: Ref<WorldHandle>;
  active: boolean;
  tramTime: RefObject<number>;
  mode: Ride;
  show?: View["show"];
  gallery?: boolean;
  pictures?: readonly ScrapbookClip[];
  print?: number;
  onPrints?: (source: readonly ScrapbookClip[], prints: ScrapbookClip[]) => void;
  onExitPrint?: () => void;
  stop: number;
  paused: boolean;
  night: boolean;
  onStop: (stop: number) => void;
  onRide: (mode: Mode, stop: number) => void;
  onOpen: (index: number) => void;
  onSelect: (index: number) => void;
  onReady: (ready: boolean) => void;
}

export default function WorldCanvas(props: WorldProps) {
  const view = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const options = useRef(props);
  const [action, setAction] = useState("");
  const [ready, setReady] = useState(false);
  const [input] = useState<WorldInput>(() => ({
    forward: 0, right: 0, turn: 0, lookX: 0, lookY: 0, sprint: false,
  }));

  useImperativeHandle(props.ref, () => ({
    focus: () => view.current?.focus({ preventScroll: true }),
    resetMap: () => world.current?.resetMap(),
    get tramStop() { return world.current?.tramStop; },
    doorRect: (stop) => world.current?.doorRect(stop) ?? null,
    remember: () => world.current?.remember(),
    postcard: () => world.current?.postcard() ?? null,
    stereo: (signal) => world.current?.stereo(signal) ??
      Promise.reject(new DOMException("Camera stopped", "AbortError")),
    record: (...args) => world.current?.record(...args) ??
      Promise.reject(new DOMException("Camera stopped", "AbortError")),
  }), []);

  useLayoutEffect(() => {
    options.current = props;
    world.current?.sync(props);
  });

  useEffect(() => {
    const canvas = view.current!;
    const gl = canvas.getContext("webgl2", {
      alpha: false, antialias: false, powerPreference: "low-power",
    });
    if (!gl) {
      options.current.onReady(false);
      return;
    }
    let disposed = false;
    function fallback() {
      if (disposed) return;
      disposed = true;
      world.current?.dispose();
      world.current = null;
      setReady(false);
      options.current.onReady(false);
    }
    canvas.addEventListener("webglcontextlost", fallback);
    import("./world/runtime").then(({ createWorld }) => {
      if (disposed) return;
      world.current = createWorld(canvas, gl, options.current, input, setAction);
      setReady(true);
      options.current.onReady(true);
    }).catch((error) => {
      if (disposed) return;
      console.warn("Finder Heights could not start the 3D view", error);
      fallback();
    });

    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", fallback);
      world.current?.dispose();
      world.current = null;
    };
  }, [input]);

  const street = props.mode === "Walk" || props.mode === "Tram";
  const premiere = typeof props.show === "object";
  const title = premiere ? "Flipbook Cinema" : props.show ? "Project Cinema" : props.mode === "Tram" ? "Tram interior"
    : street ? "Finder Heights street" : "Finder Heights map";
  return (
    <div style={{ position: "absolute", inset: 0, visibility: ready ? "visible" : "hidden" }}>
      <canvas ref={view} data-scene="city" tabIndex={0} role="img"
        aria-label={title} aria-keyshortcuts={street ? undefined : premiere ? "Enter Space Escape" : props.show ? "ArrowLeft ArrowRight Enter Space" : "ArrowLeft ArrowRight Plus -"}
        style={{ touchAction: "none", cursor: props.show ? "pointer" : "grab" }}
        onClick={props.show ? () => props.onOpen(props.stop) : undefined}
      />
      {ready && !street && !props.show && props.active &&
        <MapControls canvas={view} world={world} onSelect={props.onSelect} />}
      {ready && street && <Controls canvas={view} input={input} active={props.active}
        riding={props.mode === "Tram"} action={action} viewing={props.print !== undefined}
        onInput={() => {
          if (props.print !== undefined && (input.forward || input.right || input.turn || input.lookX || input.lookY)) {
            props.onExitPrint?.();
          }
          world.current?.requestMotion();
        }}
        onAction={() => world.current?.act()}
        onPick={(u, v) => { if (props.print === undefined) world.current?.pick(u, v); }}
      />}
    </div>
  );
}
