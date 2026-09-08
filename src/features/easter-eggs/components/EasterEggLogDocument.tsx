import { memo, useEffect, useRef } from "react";
import type { CSSProperties } from "react";

import { MacButton, MacProgress } from "../../../components/UIKit";
import {
  EASTER_EGG_COUNT,
  EASTER_EGG_DEFINITIONS,
  EASTER_EGG_LOG_FILE_ID,
} from "../easterEggDefinitions";
import { useEasterEggProgress } from "../useEasterEggProgress";
import { useWindowManager } from "../../../store/useWindowManager";
import { getTopbarHeight } from "../../../constants/windowLayout";
import { getStageSize } from "../../../utils/stageViewport";
import s from "./EasterEggLogDocument.module.scss";

function getRequiredContentHeight(article: HTMLElement): number {
  let naturalHeight = 0;
  const children = Array.from(article.children) as HTMLElement[];
  children.forEach((child) => {
    naturalHeight += child.offsetHeight;
  });

  const style = window.getComputedStyle(article);
  const rowGap = parseFloat(style.rowGap || style.gap) || 14;
  if (children.length > 1) {
    naturalHeight += rowGap * (children.length - 1);
  }

  const paddingTop = parseFloat(style.paddingTop) || 16;
  const paddingBottom = parseFloat(style.paddingBottom) || 18;

  return Math.ceil(
    Math.max(naturalHeight + paddingTop + paddingBottom, article.scrollHeight),
  );
}

export const EasterEggLogDocument = memo(function EasterEggLogDocument() {
  const documentRef = useRef<HTMLElement>(null);
  const foundEggIds = useEasterEggProgress((state) => state.foundEggIds);
  const resetProgress = useEasterEggProgress((state) => state.resetProgress);
  const unlockAll = useEasterEggProgress((state) => state.unlockAll);
  const isDev = Boolean(import.meta.env.DEV);

  const foundEggs = foundEggIds
    .map((eggId) => EASTER_EGG_DEFINITIONS.find((egg) => egg.id === eggId))
    .filter(
      (egg): egg is (typeof EASTER_EGG_DEFINITIONS)[number] => Boolean(egg),
    );

  const isAllPriorEggsFound = EASTER_EGG_DEFINITIONS.filter(
    (egg) => egg.id !== "exit-room",
  ).every((egg) => foundEggIds.includes(egg.id));

  // Automatically expand the window height as new eggs or the final prompt are revealed
  useEffect(() => {
    const article = documentRef.current;
    if (!article || typeof window === "undefined") return;

    const frameId = requestAnimationFrame(() => {
      const windowEl = article.closest<HTMLElement>("[data-window-id]");
      const windowId =
        windowEl?.dataset.windowId ??
        Object.values(useWindowManager.getState().windows).find(
          (w) =>
            w.id === EASTER_EGG_LOG_FILE_ID ||
            w.fileId === EASTER_EGG_LOG_FILE_ID,
        )?.id;

      if (!windowId) return;
      const currentWindow = useWindowManager.getState().windows[windowId];
      if (!currentWindow) return;

      const requiredContentHeight = getRequiredContentHeight(article);
      const chromeHeight = windowEl
        ? Math.max(0, windowEl.offsetHeight - article.offsetHeight)
        : 34;
      const targetWindowHeight = requiredContentHeight + chromeHeight;

      const topbarHeight = getTopbarHeight();
      const { height: stageHeight } = getStageSize();
      const maxHeight = Math.max(0, stageHeight - topbarHeight - 16);
      const nextHeight = Math.min(targetWindowHeight, maxHeight);

      if (nextHeight > currentWindow.size.height + 4) {
        const nextY = Math.min(
          Math.max(topbarHeight, currentWindow.position.y),
          Math.max(topbarHeight, stageHeight - nextHeight - 12),
        );

        useWindowManager.getState().updateWindowBounds(windowId, {
          size: { width: currentWindow.size.width, height: nextHeight },
          position: { x: currentWindow.position.x, y: nextY },
        });
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [foundEggs.length, isAllPriorEggsFound]);

  return (
    <article ref={documentRef} className={s.document}>
      <section className={s.summary}>
        <div className={s.progressHeader}>
          <span>Found {foundEggs.length} of {EASTER_EGG_COUNT}</span>
        </div>
        <MacProgress
          className={s.progress}
          value={foundEggs.length}
          max={EASTER_EGG_COUNT}
          aria-label="Easter egg progress"
          style={
            {
              "--mac-progress-width": "100%",
            } as CSSProperties
          }
        />
      </section>

      {isAllPriorEggsFound && (
        <section className={s.finalExitPrompt}>
          <div className={s.finalExitTitle}>Reality Breach Detected</div>
          <p className={s.finalExitMessage}>
            All anomalies have been cataloged. You may now step outside the machine:
            open <strong>Terminal</strong> and type &quot;exit&quot; to cross the threshold once more.
          </p>
        </section>
      )}

      <section className={s.listSection}>
        <ul className={s.list}>
          {foundEggs.map((egg) => (
            <li key={egg.id}>{egg.label}</li>
          ))}
        </ul>
      </section>

      {isDev && (
        <section className={s.devSection}>
          <MacButton
            type="button"
            className={s.devButton}
            onClick={unlockAll}
          >
            Unlock All (Dev)
          </MacButton>
          <MacButton
            type="button"
            className={s.devButton}
            onClick={resetProgress}
          >
            Reset Easter Eggs (Dev)
          </MacButton>
        </section>
      )}
    </article>
  );
});
