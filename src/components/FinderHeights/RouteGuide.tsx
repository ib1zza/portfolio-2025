import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { portfolio } from "../../data/portfolio";
import { useWindowManager } from "../../store/useWindowManager";
import { appPath } from "../../utils/appPath";
import { MacButton } from "../UIKit/MacButton";
import { lineNine } from "./exhibits";
import { places } from "./island";
import { landmark } from "./landmarks";
import { tram } from "./transit";
import s from "./RouteGuide.module.scss";

type Props = {
  active: boolean;
  initialStop: number;
  punched: readonly string[];
  onPunch: (film: string) => void;
  onOpen: (slug: string) => void;
  onRide: (stop: number) => void;
  onCinema: () => void;
  onClose: () => void;
};

function Stamp({ stop }: { stop?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    if (!c) return;
    const { width, height } = canvas;
    c.fillStyle = "white";
    c.fillRect(0, 0, width, height);
    c.save();
    c.translate(width / 2, stop === undefined ? 46 : 154);
    if (stop === undefined) tram(c, 1, 1, 0, false);
    else landmark(c, stop, 0, false);
    c.restore();
    const image = c.getImageData(0, 0, width, height);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = pixels[i + 1] = pixels[i + 2] = pixels[i] < 152 ? 0 : 255;
    }
    c.putImageData(image, 0, 0);
  }, [stop]);
  return <canvas ref={ref} aria-hidden="true" width={stop === undefined ? 78 : 180}
    height={stop === undefined ? 66 : 196} />;
}

function CinemaLink({ film }: { film: string }) {
  const [result, setResult] = useState<"copied" | "manual">();
  const link = new URL(appPath("finder-heights"), location.origin);
  link.searchParams.set("show", film);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link.href);
      setResult("copied");
    } catch {
      setResult("manual");
    }
  }
  if (result === "manual") {
    return <input aria-label="Copy Cinema link manually" value={link.href} readOnly
      onFocus={(e) => e.currentTarget.select()} autoFocus />;
  }
  return <MacButton onClick={copy} aria-live="polite">{result === "copied" ? "Copied" : "Copy link"}</MacButton>;
}

export function RouteGuide({ active, initialStop, punched, onPunch, onOpen, onRide, onCinema, onClose }: Props) {
  const [index, select] = useState(() => lineNine.findIndex((entry) => entry.id === initialStop));
  const current = lineNine[index];
  const project = portfolio.projects.find((item) => item.id === current.film);
  const selected = useRef<HTMLButtonElement>(null);
  const pending = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    selected.current?.focus({ preventScroll: true });
    selected.current?.scrollIntoView?.({ block: "nearest" });
  }, [active, index]);

  // Window opening can be animated or cancelled. Punch only when the Readme receives focus.
  useEffect(() => useWindowManager.subscribe(({ focusedWindowId }, previous) => {
    const film = pending.current;
    if (!film || focusedWindowId === previous.focusedWindowId) return;
    pending.current = null;
    if (focusedWindowId === `file-${film}-readme`) onPunch(film);
  }), [onPunch]);

  function open() {
    if (project) {
      pending.current = project.id;
      onOpen(`file-${project.id}-readme`);
    } else if (current.id === 1) onCinema();
    else onOpen(current.target);
  }
  function navigate(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const last = lineNine.length - 1;
    switch (e.key) {
      case "ArrowUp": case "ArrowLeft": select(index === 0 ? last : index - 1); break;
      case "ArrowDown": case "ArrowRight": select(index === last ? 0 : index + 1); break;
      case "Home": select(0); break;
      case "End": select(last); break;
      case "Enter": if (!e.repeat) open(); break;
      default: return;
    }
    e.preventDefault();
  }

  return (
    <div role="dialog" aria-label="Route Guide" className={s.sheet} inert={!active}
      onKeyDown={(e) => e.stopPropagation()}>
      <div className={s.ticket}>
        <header>
          <Stamp />
          <h2>No. 9 <span>Route Guide</span></h2>
          <MacButton onClick={onClose} aria-keyshortcuts="Escape">Done</MacButton>
        </header>
        <div className={s.stations} role="group" aria-label="Stops on line 9" onKeyDown={navigate}>
          {lineNine.map((entry, i) => {
            const marked = entry.film && punched.includes(entry.film);
            return (
              <button key={entry.id} ref={i === index ? selected : undefined}
                tabIndex={i === index ? 0 : -1} type="button" onFocus={() => select(i)} onClick={() => select(i)}
                aria-pressed={i === index} onDoubleClick={open}>
                <span className={s.number}>{String(i + 1).padStart(2, "0")}</span>{" "}
                <span>{places[entry.id].name}</span>{" "}
                <span>{entry.film || entry.id === 1 ? entry.title : "Application"}</span>{" "}
                {entry.film && <span className={s.hole} role="img"
                  aria-label={marked ? "Readme opened" : "Unread"} data-marked={marked} />}
              </button>
            );
          })}
        </div>
        <div className={s.stub} aria-live="polite">
          <Stamp stop={current.id} />
          <div>
            <h3>{current.title}</h3>
            {project ? <p>{project.year} · {project.stack.join(" · ")}</p>
              : <p>{current.id === 1 ? "Watch the portfolio films." : "Open the app in Finder."}</p>}
          </div>
        </div>
        <footer>
          <MacButton onClick={() => onRide(current.id)}>Ride here</MacButton>
          {project && <CinemaLink key={project.id} film={project.id} />}
          <MacButton onClick={open}>{project ? "Readme" : current.id === 1 ? "Open Cinema" : "Open app"}</MacButton>
        </footer>
      </div>
    </div>
  );
}
