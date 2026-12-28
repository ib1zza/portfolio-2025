import { useEffect, useRef, useState } from "react";

import { flushSync } from "react-dom";
import type { DiskPicture } from "../../../features/scrapbook/disk";
import { saveFile } from "../../FinderHeights/saveFile";
import { MacButton, MacSelect, MacTextInput } from "../../UIKit";
import { makeAlbum, printShow, type Album } from "./album";
import sample from "./neva.macdisk?raw";
import s from "./NightLine.module.scss";

const exhibition: DiskPicture[] = JSON.parse(sample).pictures;
type Source = "sample" | "disk" | "tray" | "street";

interface Props {
  initial: Source;
  disk?: readonly DiskPicture[];
  tray?: readonly DiskPicture[];
  street?: readonly DiskPicture[];
  active: boolean;
  onClose: () => void;
}

interface Issue {
  title: string;
  captions: string[];
}

interface Proof {
  pictures: readonly DiskPicture[];
  album: Album;
  html: string;
}

export default function NightLine({ initial, disk = [], tray = [], street = [], active, onClose }: Props) {
  const preview = useRef<HTMLIFrameElement>(null);
  const caption = useRef<HTMLInputElement>(null);
  const head = useRef<HTMLElement>(null);
  const [sources] = useState(() => ({ sample: exhibition, tray, disk, street }));
  const [source, setSource] = useState<Source>(() => sources[initial].length ? initial : "sample");
  const [drafts, setDrafts] = useState<Record<Source, Issue>>(() => ({
    sample: { title: "Невский, 2:17", captions: ["Tidal Atlas", "Н Е В А", "Soft Orbit"] },
    tray: { title: "Night Line", captions: sources.tray.map(() => "") },
    street: { title: "Finder Heights", captions: sources.street.map(() => "") },
    disk: { title: "Night Line", captions: sources.disk.map(() => "") },
  }));
  const { title, captions } = drafts[source];
  const pictures = sources[source];
  const [index, setIndex] = useState(0);
  const [typing, setTyping] = useState<string | null>(null);
  const nextEdit = useRef(0);
  const pending = useRef<{ id: number; value: string } | null>(null);
  const [proof, setProof] = useState<Proof | null>(null);
  const [error, setError] = useState("");
  const ready = proof?.pictures === pictures;
  const [loaded, setLoaded] = useState(false);
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    if (active) head.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    makeAlbum(pictures,signal).then(album => {
      if (!signal.aborted) {
        setProof({ pictures, album, html: printShow(album, "Night Line", []) });
      }
    }).catch(() => {
      if (!signal.aborted) setError("One of the prints is unreadable. Try another set.");
    });
    return () => controller.abort();
  }, [pictures]);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (!preview.current || preview.current.contentWindow !== event.source) return;
      const message = event.data;
      if (message?.nightLine === "ready") setLoaded(true);
      if (Number.isInteger(message?.index) && message.index >= 0 && message.index < pictures.length) {
        if (message.nightLine === "station") {
          // A station message may arrive between Select All and the next keystroke.
          const field = caption.current;
          const replacing = field && field === document.activeElement && !pending.current &&
            field.selectionStart === 0 && field.selectionEnd === field.value.length;
          flushSync(() => setIndex(message.index));
          if (replacing) field.select();
        }
        const update = pending.current;
        if (message.nightLine === "caption" && update && update.id === message.id) {
          const station = message.index;
          setDrafts(previous => ({
            ...previous,
            [source]: {
              ...previous[source],
              captions: previous[source].captions.map((c,i) => i === station ? update.value : c),
            },
          }));
          setIndex(station);
          setTyping(null);
          pending.current = null;
        }
      }
      if (active && message?.nightLine === "close") onClose();
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [active, onClose, pictures, source]);

  useEffect(() => {
    if (!ready || !loaded) return;
    preview.current?.contentWindow?.postMessage({ nightLine:"editor", title, captions, active, writing }, "*");
  }, [ready, loaded, title, captions, active, writing]);

  function changeSource(next: Source) {
    setIndex(0);
    setLoaded(false);
    setError("");
    setProof(null);
    setSource(next);
  }
  function edit(changes: Partial<Issue>) {
    setDrafts(previous => ({ ...previous, [source]: { ...previous[source], ...changes } }));
  }
  // A click in the sandbox can precede its station message. Bind edits in the player's event order.
  function writeCaption(value: string) {
    const id = ++nextEdit.current;
    pending.current = { id, value };
    setTyping(value);
    preview.current?.contentWindow?.postMessage({ nightLine:"caption", id }, "*");
  }
  function save() {
    if (!ready || !loaded || pending.current) return;
    try {
      const file = printShow(proof.album, title, captions);
      saveFile(new Blob([file], { type:"text/html;charset=utf-8" }), "Night Line.html");
      setError("");
    } catch {
      setError("The exhibition could not be saved. Check your downloads.");
    }
  }

  return (
    <section className={s.line} aria-label="Night Line" inert={!active}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === "Escape") { event.preventDefault(); onClose(); }
      }}>
      <header ref={head}>
        <strong>Night Line</strong>
        <MacButton onClick={onClose}>Back</MacButton>
        <MacButton variant="default" disabled={!ready || !loaded || typing !== null} onClick={save}>Save HTML</MacButton>
      </header>
      <div className={s.frame}>
        {ready ? <iframe ref={preview} title="Night Line preview" sandbox="allow-scripts" srcDoc={proof.html} />
          : <p role="status">{error || "Hanging the prints…"}</p>}
      </div>
      <div className={s.inputs} onFocus={() => setWriting(true)} onBlur={() => setWriting(false)}>
        <label>
          <span>Pictures</span>
          <MacSelect value={source} disabled={typing !== null} onChange={event => changeSource(event.target.value as Source)}>
            <option value="sample">Neva · 3</option>
            {sources.street.length > 0 && <option value="street">Street · {sources.street.length}</option>}
            {sources.tray.length > 0 && <option value="tray">Tray · {sources.tray.length}</option>}
            {sources.disk.length > 0 && <option value="disk">Disk · {sources.disk.length}</option>}
          </MacSelect>
        </label>
        <label>Exhibition title
          <MacTextInput value={title} maxLength={46} placeholder="Night Line" onChange={event => edit({title:event.target.value})} />
        </label>
        <label>Caption {index + 1} of {pictures.length}
          <MacTextInput ref={caption} value={typing ?? captions[index] ?? ""} maxLength={64} placeholder="Optional" disabled={!loaded}
            onChange={event => writeCaption(event.target.value)} />
        </label>
      </div>
      <p className={s.hint} role="status">
        {error && ready ? error : "One offline page with these prints and your text. Open it in a browser."}
      </p>
    </section>
  );
}
