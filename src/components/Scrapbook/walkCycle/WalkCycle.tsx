import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { MacButton, MacSelect } from "../../UIKit";
import { saveFile } from "../../FinderHeights/saveFile";
import { draftKey, readDraft } from "../../IconPainter/flipbookDraft";
import { DiskError } from "../../../features/scrapbook/diskError";
import { useScrapbook } from "../../../features/scrapbook/useScrapbook";
import type { ScrapbookClip } from "../../../features/scrapbook/useScrapbook";
import { asPlayer, fromPicture, sceneFrames, shoot } from "./render";
import { quay } from "./quay";
import { cat, messenger } from "./players";
import { choreography } from "./timeline";
import { edge } from "./scene";
import type { Scenery } from "./scene";
import { Stage } from "./Stage";
import type { Tool } from "./Stage";
import s from "./WalkCycle.module.scss";

interface WalkProps {
  active: boolean;
  open: boolean;
  incoming: boolean[][] | null;
  onClose: () => void;
  clips: readonly ScrapbookClip[];
}

type SetDesign = { id: string; base: Scenery; view: Scenery; past: Scenery[]; next: Scenery[] };

function setDesign(id: string, base: Scenery): SetDesign {
  return { id, base, view: base, past: [], next: [] };
}

const tips = {
  path: "Drag where the feet should go. Draw a loop or walk out and back.",
  cover: "Paint in front of the actor. Play to hide the stripes.",
  erase: "Brush away the stripes to let the actor through.",
};

function newDesk() {
  return setDesign("quay", quay());
}

export default function WalkCycle({ active, open, incoming, clips, onClose }: WalkProps) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const restore = useRef<string | null>(null);
  const task = useRef<AbortController | null>(null);
  const [design, set] = useState(newDesk);
  const recent = useRef(new Map<string, SetDesign>());
  const [guest, setGuest] = useState(false);
  const [local, readLocal] = useState(() => asPlayer(readDraft(draftKey())));
  const [name, pick] = useState(() => new URLSearchParams(location.search).get("walk") === "cat" ? "Cat" : "Messenger");
  const [size, resize] = useState(2);
  const [radius, setRadius] = useState(14);
  const [delay, pace] = useState(70);
  const [playing, run] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [tool, edit] = useState<Tool | null>(null);
  const [status, report] = useState("");
  const [busy, wait] = useState(false);
  const frame = useRef(48);
  const actor = name === "Cat" ? cat : name === "Flipbook" && local ? local : messenger;
  const scene = design.view;
  const river = design.id === "quay";
  const plan = useMemo(() => ({
    scenery: scene, river, actor, size, poses: choreography(scene.path, actor, size),
  }), [scene, river, actor, size]);
  const available = clips.some(picture => design.id === picture.id);

  function cancel() {
    task.current?.abort();
    task.current = null;
    wait(false);
    report("");
  }

  useLayoutEffect(() => {
    if (active) {
      panel.current?.focus({ preventScroll: true });
      const draft = asPlayer(incoming ?? readDraft(draftKey()));
      readLocal(draft);
      if (!draft) pick(current => current === "Flipbook" ? "Messenger" : current);
    }
  }, [active, incoming]);

  useEffect(() => {
    if (incoming) {
      pick("Flipbook");
      edit(null);
      report("");
    }
  }, [incoming]);

  useEffect(() => {
    if (!open) cancel();
    return () => task.current?.abort();
  }, [open]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => { if (motion.matches) run(false); };
    motion.addEventListener("change", still);
    return () => motion.removeEventListener("change", still);
  }, [active]);

  function play(start: boolean) {
    if (start) edit(null);
    run(start);
    report("");
  }

  function mode(which: Tool) {
    run(false);
    edit(current => current === which ? null : which);
    report("");
  }

  function change(view: Scenery) {
    set(current => ({ ...current, past: [...current.past.slice(-11), current.view], view, next: [] }));
    report("");
  }

  function undo(redo = false) {
    set(current => {
      const prior = redo ? current.next : current.past;
      if (!prior.length) return current;
      const back = prior.slice(0, -1);
      const forward = [...(redo ? current.past : current.next), current.view];
      return { ...current, view: prior[prior.length - 1], past: redo ? forward : back, next: redo ? back : forward };
    });
    report("");
  }

  useLayoutEffect(() => {
    if (!active) {
      restore.current = null;
      return;
    }
    const next = busy ? "[data-cancel]" : restore.current;
    if (next && panel.current && (panel.current.contains(document.activeElement) || document.activeElement === document.body)) {
      panel.current.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
    }
    if (!busy) restore.current = null;
  }, [busy, active]);

  function begin(target: string) {
    cancel();
    restore.current = target;
    const controller = new AbortController();
    task.current = controller;
    wait(true);
    return controller.signal;
  }

  async function load(id: string, file?: File) {
    if (id === "open" && !file) { input.current?.click(); return; }
    if (design.id === id && !file) return;
    const signal = begin("[data-scene]");
    const saved = recent.current.get(id);
    report("Opening picture…");
    try {
      let next = saved;
      if (file) {
        const { importPhotos } = await import("../../../features/scrapbook/photoImport");
        const [picture] = await importPhotos([file], signal, () => {});
        next = setDesign("local", await fromPicture(picture.dataUrl, signal));
      } else if (!next) {
        const picture = clips.find(clip => clip.id === id);
        if (picture) next = setDesign(id, await fromPicture(picture.dataUrl, signal));
        else if (id === "quay") next = newDesk();
      }
      signal.throwIfAborted();
      if (!next) throw new Error();
      const sets = recent.current;
      sets.delete(next.id);
      if (next.id !== design.id) {
        sets.set(design.id, design);
        if (sets.size > 4) {
          const stale = [...sets.keys()].find(key => key !== "local" && key !== "quay");
          if (stale) sets.delete(stale);
        }
      }
      if (file) setGuest(true);
      edit(null);
      set(next);
      report("");
    } catch (reason) {
      if (!signal.aborted) {
        report(reason instanceof DiskError ? reason.message : "Choose another picture under 20 MB.");
      }
    } finally { if (!signal.aborted) wait(false); }
  }
  async function save() {
    const signal = begin("[data-save]");
    report("Drawing film…");
    try {
      const strip = await shoot(plan, delay, signal, n => report("Drawing film… " + n + "%"));
      signal.throwIfAborted();
      saveFile(strip, "Walk Cycle - " + actor.name + ".gif");
      report("Saved " + plan.poses.length + " frames. " + (plan.poses.length * delay / 1000).toFixed(1) + " seconds.");
    } catch {
      if (!signal.aborted) report("Cannot save the film. Try again.");
    } finally { if (!signal.aborted) wait(false); }
  }

  async function copyFrame() {
    const paper = document.createElement("canvas");
    paper.width = paper.height = edge;
    try {
      const context = paper.getContext("2d");
      if (!context) throw new Error();
      const pixels = sceneFrames(plan)(Math.min(frame.current, plan.poses.length - 1));
      context.putImageData(new ImageData(pixels, edge, edge), 0, 0);
      const title = actor.name + " " + (frame.current + 1) + ".png";
      await useScrapbook.getState().addFromSource(paper, title, { requireSave: true, skipDuplicate: true });
      report("Frame copied to Scrapbook.");
    } catch (reason) {
      report(reason instanceof Error && reason.message === "Scrapbook is full"
        ? "Scrapbook is full. Clear a picture before copying."
        : "Could not copy this frame. Check browser storage.");
    }
    finally { paper.width = paper.height = 0; }
  }

  function key(event: KeyboardEvent) {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (busy) cancel();
      else if (tool) mode(tool);
      else onClose();
    } else if (event.target === panel.current && event.key === " ") {
      event.preventDefault();
      if (!event.repeat) play(!playing);
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z" && !busy) {
      event.preventDefault();
      event.stopPropagation();
      undo(event.shiftKey);
    }
  }

  return <div ref={panel} tabIndex={-1} aria-label="Walk Cycle" role="region" className={s.desk}
    data-walk-cycle="" onKeyDown={key}>
    <header>
      <h2>Walk Cycle</h2>
      <span>{plan.poses.length} frames</span>
      <MacButton onClick={onClose}>Done</MacButton>
    </header>
    <div className={s.takes}>
      <Stage plan={plan} active={active} playing={playing && !busy} busy={busy} delay={delay} radius={radius}
        tool={tool} frame={frame} change={change} play={play} message={report} />
      <section className={s.controls}>
        <fieldset disabled={busy}>
          <div className={s.selectors}>
            <label>
              <span>Scene</span>
              <MacSelect data-scene aria-label="Scene" value={design.id} onChange={event => load(event.currentTarget.value)}>
                <option value="quay">The Neva</option>
                {guest && <option value="local">My photo</option>}
                {!available && !river && design.id !== "local" && <option value={design.id}>Snapshot</option>}
                {clips.map(clip => <option key={clip.id} value={clip.id}>{clip.name}</option>)}
                <option value="open">Open photo…</option>
              </MacSelect>
            </label>
            <input ref={input} hidden type="file" accept="image/png,image/webp,image/jpeg"
              onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void load("open", file);
              }} />
            <label>
              <span>Actor</span>
              <MacSelect aria-label="Actor" value={actor.name} onChange={event => { pick(event.currentTarget.value); report(""); }}>
                <option>{messenger.name}</option>
                <option>{cat.name}</option>
                {local && <option>{local.name}</option>}
              </MacSelect>
            </label>
          </div>
          <div className={s.pair}>
            <label>
              <span>Size</span>
              <MacSelect aria-label="Actor size" value={size} onChange={event => { resize(Number(event.currentTarget.value)); report(""); }}>
                {[1, 2, 3].map(scale => <option value={scale} key={scale}>{scale}×</option>)}
              </MacSelect>
            </label>
            <label>
              <span>Speed</span>
              <MacSelect value={delay} onChange={event => { pace(Number(event.currentTarget.value)); report(""); }}>
                <option value={110}>Slow</option>
                <option value={70}>Walk</option>
                <option value={40}>Run</option>
              </MacSelect>
            </label>
          </div>
          <div className={s.tools}>
            <MacButton aria-pressed={tool === "path"} onClick={() => mode("path")}>Route</MacButton>
            <MacButton aria-pressed={tool === "cover"} onClick={() => mode("cover")}>Mask</MacButton>
            <MacButton aria-pressed={tool === "erase"} onClick={() => mode("erase")}>Erase</MacButton>
          </div>
          {(tool === "cover" || tool === "erase") &&
            <label className={s.brush}>Brush<input type="range" min={2} max={42} value={radius}
              onChange={event => setRadius(Number(event.currentTarget.value))} /></label>}
          <div className={s.edits}>
            <MacButton variant="secondary" disabled={!design.past.length} onClick={() => undo()}>Undo</MacButton>
            <MacButton variant="secondary" disabled={!design.next.length} onClick={() => undo(true)}>Redo</MacButton>
            <MacButton variant="secondary" disabled={design.base === design.view} onClick={() => change(design.base)}>Reset</MacButton>
          </div>
        </fieldset>
        <p id="walk-director-help" role="status">{status ||
          (tool ? tips[tool] : "Draw a route. Mask objects the actor should pass behind.")}</p>
        <div className={s.output}>
          {busy ? <MacButton data-cancel onClick={cancel}>Cancel</MacButton> :
            <MacButton data-save variant="default" onClick={save}>Save GIF</MacButton>}
          <MacButton disabled={busy} onClick={copyFrame}>Copy Frame</MacButton>
        </div>
      </section>
    </div>
  </div>;
}
