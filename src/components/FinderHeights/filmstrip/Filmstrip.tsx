import { MacButton } from "../../UIKit/MacButton";
import { MacSelect } from "../../UIKit/PopupSelect";
import type { Frame } from "./print";
import type { FilmstripEdit } from "./useFilmstrip";
import s from "./Filmstrip.module.scss";

type Props = {
  frames: Frame[];
  retake?: number;
  loading: boolean;
  copying: boolean;
  onSnap: () => void;
  onSelect: (index?: number) => void;
  onEdit: (command: FilmstripEdit) => void;
  undo?: string;
  onExport: (destination: "scrapbook" | "png") => void;
  focusScene: () => void;
};

export function Filmstrip({ frames, retake, loading, copying, onSnap, onSelect, onEdit, undo, onExport, focusScene }: Props) {
  const full = frames.length === 3;
  const next = retake ?? frames.length;
  const shutter = retake !== undefined ? "Retake " + (retake + 1) : "Snap " + (next + 1) + "/3";
  return (
    <div role="group" aria-label="City filmstrip" className={s.tray}
      onClick={(event) => {
        if (event.detail && (event.target as Element).closest("button")) focusScene();
      }}>
      <div className={s.strip}>
        {[0, 1, 2].map((index) => {
          const frame = frames[index];
          const number = index + 1;
          if (!frame) return <span key={index} className={s.blank}>0{number}</span>;
          const label = "Retake frame " + number + ", " + frame.caption + (frame.night ? " at night" : " by day");
          return (
            <button type="button" key={index} className={s.shot} aria-label={label} title={label}
              aria-pressed={retake === index} onClick={() => onSelect(retake === index ? undefined : index)}>
              <img key={frame.preview} src={frame.preview} width="80" height="40" alt="" />
              <span aria-hidden="true" className={s.number}>0{number}</span>
            </button>
          );
        })}
      </div>
      <div className={s.controls}>
        <div role="status">
          {next === 3 ? <span className={s.full}>Pick a frame<br />to retake</span> : (
            <MacButton className={s.snap} onClick={onSnap} disabled={loading}
              aria-keyshortcuts="P" title={shutter + " (P)"}>{shutter}</MacButton>
          )}
        </div>
        <MacSelect className={s.edit} aria-label="Edit filmstrip" value="" disabled={!frames.length && !undo}
          onChange={(event) => {
            onEdit(event.currentTarget.value as FilmstripEdit);
            focusScene();
          }}>
          <option value="" disabled hidden>Edit…</option>
          <option value="rotate" disabled={frames.length < 2}>Move first frame to end</option>
          <option value="clear" disabled={!frames.length}>Clear strip</option>
          <option value="undo" disabled={!undo}>{undo ?? "Undo"}</option>
        </MacSelect>
        <MacButton disabled={!full} aria-label="Save strip as PNG" onClick={() => onExport("png")}>
          Save PNG
        </MacButton>
        <MacButton disabled={!full || copying} aria-label="Copy strip to Scrapbook" onClick={() => onExport("scrapbook")}>
          <span className={s.long}>Copy to </span>Scrapbook
        </MacButton>
      </div>
    </div>
  );
}
