import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent,
} from "react";
import { MacAlertDialog, MacButton, MacPromptDialog, MacTextInput } from "../../UIKit";
import { useMenuStore } from "../../../store/useMenuStore";
import { copyToScrapbook } from "../../../features/scrapbook/useScrapbook";
import { saveFile } from "../../FinderHeights/saveFile";
import { depot } from "../../../features/typeCase/depot";
import { edit, labelOf, newCase, type CaseHistory, type Command } from "../../../features/typeCase/editor";
import { buildFont } from "../../../features/typeCase/font";
import { minimumAdvance, rows, type Glyph } from "../../../features/typeCase/matrix";
import {
  encodeFace, fontName, readDraft, sourceTable, standard, writeDraft, type Typeface,
} from "../../../features/typeCase/project";
import { makeSpecimen, paintSign } from "../../../features/typeCase/specimen";
import { DepotLabel, LetterBank } from "./LetterBank";
import { LetterGrid } from "./LetterGrid";
import s from "./TypeCase.module.scss";

export interface TypeSession {
  history: CaseHistory;
  stored: string | null | undefined;
  warning: string;
}

type Dialog = "name" | "new" | "unsaved" | {face:Typeface};
type Props = {
  initial?: TypeSession;
  focused: boolean;
  onBack: (state: TypeSession, sample:string) => void;
  destination: string;
};

function restore() {
  const {face, stored, warning} = readDraft();
  return {history:newCase(face), stored, warning};
}

export default function TypeCase({initial, focused, onBack, destination}: Props) {
  const [session, setSession] = useState(initial ?? restore);
  const current = useRef(session);
  const [sample, setSample] = useState(destination);
  const [message,setMessage] = useState("");
  const [preview,setPreview] = useState<Glyph | null>(null);
  const dirty = useRef(Boolean(initial?.warning && initial.history.face !== standard));
  const [dialog,setDialog] = useState<Dialog | null>(null);
  const [reading,setReading] = useState(false);
  const [copying,setCopying] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const sign = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const menu = useMenuStore(state => state.setAppMenu);
  const clearMenu = useMenuStore(state => state.clearAppMenu);
  const {face,letter,past,future} = session.history;
  const glyph = preview || face.glyphs[letter];
  const text = sample.trim() || face.family;
  const blank = letter === " ";
  const blocked = reading || copying || Boolean(preview);

  useLayoutEffect(() => {
    const glyphs = preview ? {...face.glyphs,[letter]:preview} : face.glyphs;
    paintSign(sign.current!, glyphs, text);
  }, [face,letter,preview,text]);

  const change = useCallback((command:Command) => {
    setPreview(null);
    setMessage("");
    const previous = current.current;
    const history = edit(previous.history, command);
    const next = history.face !== previous.history.face
      ? {...writeDraft(previous.stored, history.face), history}
      : {...previous, history};
    if (history.face !== previous.history.face) dirty.current = Boolean(next.warning);
    current.current = next;
    setSession(next);
  }, []);
  const pick = useCallback((char:string) => {
    if (!blocked) change({type:"select", letter:char});
  },[blocked,change]);
  const paint = (value:Glyph) => {
    if (!reading && !copying && !dialog) change({type:"draw", glyph:value});
    else setPreview(null);
  };
  const done = useCallback(() => {
    if (blocked) return;
    if (dirty.current) setDialog("unsaved");
    else onBack(current.current,sample);
  },[blocked,onBack,sample]);

  const save = useCallback((value:string) => {
    const family = fontName(value);
    const next = {...face, family};
    try {
      const source = new TextEncoder().encode(encodeFace(next));
      const font = buildFont(next.glyphs, family, source);
      saveFile(new Blob([font], {type:"font/ttf"}),family+".ttf");
      if (family !== face.family) change({type:"open",face:next});
      dirty.current = false;
      setMessage(family+".ttf · Reopen here to edit.");
      if (dialog === "unsaved") onBack(current.current,sample);
    } catch { setMessage("Could not save this font. Your letters are still here."); }
    setDialog(null);
  }, [change,face,dialog,onBack,sample]);

  const saveProof = useCallback(() => {
    const proof = makeSpecimen(face,text,5);
    proof.toBlob(blob => {
      if (blob) saveFile(blob,face.family+" proof.png");
      else setMessage("Could not save the proof.");
      proof.width = proof.height = 0;
    });
  }, [face,text]);

  const copy = useCallback(async () => {
    setCopying(true);
    try {
      await copyToScrapbook(makeSpecimen(face,text,1), face.family+" proof.png",
        {requireSave:true,skipDuplicate:true});
      setMessage("Proof in Scrapbook. Choose Show in City there.");
    } catch {
      setMessage("Could not add this proof. Check the space in Scrapbook.");
    } finally { setCopying(false); }
  },[face,text]);

  async function open(ttf: File) {
    setReading(true);
    try {
      if (ttf.size > 1024*1024) throw new RangeError();
      const next = sourceTable(await ttf.arrayBuffer());
      if (current.current.stored) setDialog({face:next});
      else change({type:"open",face:next});
    } catch {
      setMessage("Choose a TTF saved in Type Case. No letters changed.");
    } finally { setReading(false); }
  }

  useEffect(() => {
    if (!focused || dialog) return;
    menu([{
      title:"Type",
      submenu:[
        {title:"New from Depot…", action:() => setDialog("new"), disabled:blocked},
        {title:"Restore Letter", action:() => change({type:"draw",glyph:depot[letter]}), disabled:blocked},
        null,
        {title:"Copy Proof to Scrapbook", action:copy, disabled:blocked},
        {title:"Back to Painter", action:done, disabled:blocked},
      ],
    }],[
      {title:"Open Type Case Font…",action:() => file.current?.click(),disabled:blocked},
      {title:"Save TrueType…",action:() => setDialog("name"),disabled:blocked},
      {title:"Save Proof PNG",action:saveProof,disabled:blocked},
    ],[
      {title:"Undo",action:() => change({type:"undo"}),disabled:blocked || !past.length},
      {title:"Redo",action:() => change({type:"redo"}),disabled:blocked || !future.length},
    ]);
    return clearMenu;
  },[focused,dialog,menu,clearMenu,blocked,change,letter,copy,done,saveProof,past.length,future.length]);

  function shortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (!focused || dialog || blocked || event.nativeEvent.isComposing ||
        event.target instanceof HTMLInputElement || event.altKey || event.defaultPrevented) return;
    const cmd = event.ctrlKey || event.metaKey;
    if (cmd && event.key.toLowerCase() === "z") change({type:event.shiftKey ? "redo" : "undo"});
    else if (cmd && event.key.toLowerCase() === "s") setDialog("name");
    else if (cmd && event.key.toLowerCase() === "o") file.current?.click();
    else if (event.key === "Escape") done();
    else if (!cmd && event.key !== " " && face.glyphs[event.key]) {
      const inCase = (event.target as HTMLElement).closest('[aria-label="Letter case"]');
      pick(event.key);
      if (inCase) requestAnimationFrame(() =>
        inCase.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true}));
    }
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  useLayoutEffect(() => {
    host.current?.focus({preventScroll:true});
  },[]);

  const missing = Array.from(text.normalize()).some(char => !face.glyphs[char]);
  return <div ref={host} className={s.desk} data-scroll-container="true"
    tabIndex={-1} role="group" aria-label="Type Case" onKeyDown={shortcut}>
    <header>
      <h2>Type Case</h2>
      <strong title={face.family}>{face.family}</strong>
      <MacButton variant="secondary" disabled={blocked} onClick={() => file.current?.click()}>Open TTF</MacButton>
      <MacButton disabled={blocked} onClick={() => setDialog("name")} variant="default">Save TTF</MacButton>
      <MacButton variant="secondary" disabled={blocked} onClick={done}>Done</MacButton>
    </header>
    <input ref={file} type="file" accept=".ttf,font/ttf" hidden onChange={event => {
      const ttf = event.target.files?.[0];
      event.target.value = "";
      if (ttf) void open(ttf);
    }}/>
    <div className={s.work}>
      <section className={s.cabinet}>
        <canvas className={s.sign} aria-label={"Line 9 to " + text} ref={sign} width={300} height={54}/>
        <label className={s.sample}>Sign
          <MacTextInput maxLength={24} value={sample} spellCheck={false}
            onChange={event => setSample(event.target.value)} />
        </label>
        <div className={s.edit}>
          <div className={s.frame}>
            <LetterGrid disabled={reading || copying || Boolean(dialog)} letter={letter} glyph={glyph} onPaint={paint} onPreview={setPreview}/>
            <div className={s.step}>
              <MacButton iconOnly disabled={blocked || glyph.advance <= minimumAdvance(glyph.rows)} aria-label="Narrower"
                onClick={() => paint({...glyph,advance:glyph.advance-1})}>−</MacButton>
              <span>Width {glyph.advance}</span>
              <MacButton iconOnly disabled={blocked || glyph.advance >= 11} aria-label="Wider"
                onClick={() => paint({...glyph,advance:glyph.advance+1})}>+</MacButton>
            </div>
          </div>
          <div className={s.bank}>
            <LetterBank face={face} letter={letter} pick={pick}/>
            <div className={s.tools}>
              <MacButton variant="secondary" disabled={blocked || !past.length} onClick={() => change({type:"undo"})}>Undo</MacButton>
              <MacButton variant="secondary" disabled={blocked || !future.length} onClick={() => change({type:"redo"})}>Redo</MacButton>
              <MacButton variant="secondary" disabled={blocked || blank} onClick={() => paint({rows:Array(rows).fill(0),advance:glyph.advance})}>Clear</MacButton>
              <MacButton variant="secondary" disabled={blocked} onClick={() => paint(depot[letter])}>Restore</MacButton>
            </div>
            <p><DepotLabel text={labelOf(letter)}/> · {blank ? "Adjust the gap between words." : "Start on ink to erase. Type a letter to edit it."}</p>
          </div>
        </div>
      </section>
      <footer>
        <MacButton disabled={blocked} onClick={saveProof}>Proof PNG</MacButton>
        <MacButton disabled={blocked} onClick={copy}>Copy to Scrapbook</MacButton>
        <span role="status">{message || (missing ? "Missing letters appear as ?." : session.warning ? "No local copy" : session.stored ?
          "Local draft" : Object.keys(face.glyphs).length + " characters · 9 × 12")}</span>
      </footer>
      {session.warning && <p role="alert">{session.warning}</p>}
    </div>

    {dialog === "name" && <MacPromptDialog title="Save TrueType" label="Font family" initialValue={face.family}
      onCancel={() => setDialog(null)} onConfirm={save}/>}
    {dialog === "unsaved" && <MacAlertDialog title="Keep this font?" confirmLabel="Save TTF"
      leadingLabel="Done anyway" onLeading={() => onBack(current.current,sample)}
      onCancel={() => setDialog(null)} onConfirm={() => save(face.family)}>
      This draft is only in the open window. Save a font to keep your changes after closing Painter.
    </MacAlertDialog>}
    {dialog && dialog !== "name" && dialog !== "unsaved" && <MacAlertDialog title="Type Case" confirmLabel={dialog === "new" ? "New" : "Open"}
      onConfirm={() => {
        change({type:"open",face:dialog === "new" ? standard : dialog.face});
        setDialog(null);
      }} onCancel={() => setDialog(null)}>
      Replace the local draft with {dialog === "new" ? "a fresh copy of Depot" : dialog.face.family}?
      You can undo this while the window stays open.
    </MacAlertDialog>}
  </div>;
}
