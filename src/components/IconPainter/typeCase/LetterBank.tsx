import { memo, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { MacButton } from "../../UIKit";
import { depot } from "../../../features/typeCase/depot";
import { groups, labelOf } from "../../../features/typeCase/editor";
import { columns, rows, type Glyph } from "../../../features/typeCase/matrix";
import { dots } from "../../../features/typeCase/specimen";
import type { Typeface } from "../../../features/typeCase/project";
import s from "./TypeCase.module.scss";

const labels = ["ABC", "abc", "АБВ", "абв", "123", "★"];

export const DepotLabel = memo(function DepotLabel({text}: {text:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, rows);
    let left = 0;
    for (const char of text) {
      dots(ctx, depot[char], left, 0);
      left += depot[char].advance;
    }
  }, [text]);
  const width = Array.from(text).reduce((sum, char) => sum + depot[char].advance, -1);
  return <canvas role="img" aria-label={text} ref={ref} width={width} height={rows}/>;
});

const Key = memo(function Key({char, glyph, active, pick}: {
  char: string; glyph: Glyph; active:boolean; pick: (char:string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0,0,columns,rows);
    ctx.fillStyle = "#000";
    if (char === " ") ctx.fillRect(2,9,5,1);
    else dots(ctx,glyph,Math.floor((columns+1-glyph.advance)/2),0);
  },[glyph,char]);

  return <button type="button" title={labelOf(char)} aria-label={"Edit " + labelOf(char)}
    aria-pressed={active} tabIndex={active ? 0 : -1} onClick={() => pick(char)}>
    <canvas aria-hidden="true" ref={ref} width={columns} height={rows}/>
  </button>;
});

export function LetterBank({face, letter, pick}: {face:Typeface; letter:string; pick:(char:string)=>void}) {
  const lists = groups(face);
  const index = lists.findIndex(group => group.includes(letter));
  const keys = lists[index];
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const shift = {ArrowLeft:-1, ArrowRight:1, ArrowDown:9, ArrowUp:-9}[event.key];
    if (!shift) return;
    event.preventDefault();
    event.stopPropagation();
    const next = Math.min(keys.length-1,Math.max(0, keys.indexOf(letter) + shift));
    pick(keys[next]);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }
  return <>
    <div className={s.sets}>
      {labels.map((text,n) => <MacButton key={text} aria-label={text} aria-pressed={n===index}
        onClick={() => pick(lists[n][0])}><DepotLabel text={text}/></MacButton>)}
    </div>
    <div className={s.letters} role="group" aria-label="Letter case" onKeyDown={move}>
      {Array.from(keys, char => <Key key={char} char={char} glyph={face.glyphs[char]}
        active={char===letter} pick={pick}/>)}
    </div>
  </>;
}
