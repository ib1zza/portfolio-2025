import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { saveTray } from "../../features/scrapbook/selection";
import type { ScrapbookClip } from "../../features/scrapbook/useScrapbook";

type Pictures = readonly ScrapbookClip[];

type Draft = {
  source: Pictures;
  order: Pictures;
  saved?: boolean;
};

const empty: Pictures = [];

function sameOrder(a: Pictures, b: Pictures) {
  return a.length === b.length && a.every((print, i) => print === b[i]);
}

export function usePrintArrangement(source: Pictures, guest: boolean, night: boolean) {
  const [draft, setDraft] = useState<Draft>();
  // Keep the uploaded order when Light Table echoes our edit in a new array.
  // A replacement disk can reuse every id, but never the same clip objects.
  const appliedFrom = !guest && draft?.saved !== undefined && draft.source !== source && sameOrder(source, draft.order)
    ? draft.source : undefined;
  const current = draft?.source === source || appliedFrom ? draft : undefined;
  const pictures = current?.order ?? source;
  useLayoutEffect(() => {
    if (!draft || draft.source === source) return;
    setDraft(appliedFrom ? { ...draft, source } : undefined);
  }, [source, draft, appliedFrom]);

  // Each lighting change rebuilds the atlas, even a quick Day → Night → Day.
  const batch = useMemo(() => ({ pictures, night }), [pictures, night]);
  const [catalog, setCatalog] = useState<{ batch: typeof batch; prints: Pictures }>();
  const onPrints = useCallback((source: Pictures, prints: Pictures) => {
    if (source === batch.pictures) setCatalog({ batch, prints });
  }, [batch]);
  const busy = catalog?.batch !== batch;
  // Only an already decoded set can be rearranged. Keep its camera slot during the atlas upload.
  const prints = catalog?.batch.pictures === pictures ? catalog.prints : current ? pictures : empty;
  const incomplete = !busy && prints.length !== pictures.length;
  const changed = !sameOrder(pictures, source);
  const locked = busy || incomplete;

  function swap(from: number, to: number) {
    if (locked || from === to || !pictures[from] || !pictures[to]) return;
    const order = [...pictures];
    [order[from], order[to]] = [order[to], order[from]];
    setDraft({ source, order });
  }

  function reset() {
    if (!locked && changed) setDraft({ source, order: source });
  }

  function apply() {
    if (guest || locked || !changed) return;
    const saved = saveTray(pictures.map(({ id }) => id));
    setDraft({ source, order: pictures, saved });
  }

  return {
    pictures, prints, onPrints, busy, incomplete, locked, changed, appliedFrom,
    saved: current?.saved, swap, reset, apply: guest ? undefined : apply,
  };
}
