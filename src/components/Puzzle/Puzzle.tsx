import { memo, useCallback, useEffect, useRef, useState } from "react";

import { MacButton } from "../UIKit";
import { getAssetPath } from "../../utils/assets";
import { scaleUiValue } from "../../utils/uiScale";
import { applyPuzzleMove, solvePuzzle } from "./puzzleSolve";
import {
  createShuffledTiles,
  isSolved,
} from "./puzzleShuffle";
import s from "./Puzzle.module.scss";

const AUTOSOLVE_STEP_MS = 300;

export const Puzzle = memo(function Puzzle() {
  const [tiles, setTiles] = useState(() => createShuffledTiles());
  const [showNumbers, setShowNumbers] = useState(false);
  const [solving, setSolving] = useState(false);
  const solved = isSolved(tiles);
  const happyMacUrl = getAssetPath("icons/happy_mac.svg");
  const solveTimerRef = useRef<number | null>(null);

  const stopAutosolve = useCallback(() => {
    if (solveTimerRef.current !== null) {
      window.clearTimeout(solveTimerRef.current);
      solveTimerRef.current = null;
    }
    setSolving(false);
  }, []);

  useEffect(() => () => stopAutosolve(), [stopAutosolve]);

  const moveTile = useCallback((index: number) => {
    if (solving) return;
    setTiles((current) => applyPuzzleMove(current, index));
  }, [solving]);

  const shuffle = useCallback(() => {
    stopAutosolve();
    setTiles(createShuffledTiles());
  }, [stopAutosolve]);

  const autosolve = useCallback(() => {
    if (solving || isSolved(tiles)) return;

    const moves = solvePuzzle(tiles);
    if (moves.length === 0) return;

    setSolving(true);
    let step = 0;

    const playStep = () => {
      const index = moves[step];
      if (index === undefined) {
        stopAutosolve();
        return;
      }

      setTiles((current) => applyPuzzleMove(current, index));
      step += 1;

      if (step >= moves.length) {
        stopAutosolve();
        return;
      }

      solveTimerRef.current = window.setTimeout(playStep, AUTOSOLVE_STEP_MS);
    };

    solveTimerRef.current = window.setTimeout(playStep, AUTOSOLVE_STEP_MS);
  }, [solving, stopAutosolve, tiles]);

  return (
    <div className={s.puzzle}>
      {solved ? (
        <img
          className={s.complete}
          src={happyMacUrl}
          alt="Happy Mac"
        />
      ) : (
        <div className={s.board} role="group" aria-label="Puzzle">
          {tiles.map((tile, index) => {
            if (tile === 0) {
              return <div key={`empty-${index}`} className={s.empty} />;
            }

            const sourceIndex = tile - 1;
            const column = sourceIndex % 4;
            const row = Math.floor(sourceIndex / 4);

            const tileSize = scaleUiValue(48);

            return (
              <button
                key={tile}
                type="button"
                className={s.tile}
                aria-label={`Tile ${tile}`}
                disabled={solving}
                style={{
                  backgroundImage: `url("${happyMacUrl}")`,
                  backgroundSize: `${tileSize * 4}px ${tileSize * 4}px`,
                  backgroundPosition: `-${column * tileSize}px -${row * tileSize}px`,
                }}
                onClick={() => moveTile(index)}
              >
                {showNumbers ? <span className={s.number}>{tile}</span> : null}
              </button>
            );
          })}
        </div>
      )}
      <div className={s.controls}>
        <MacButton type="button" disabled={solving} onClick={shuffle}>
          Shuffle
        </MacButton>
        <MacButton
          type="button"
          isPressed={showNumbers}
          onClick={() => setShowNumbers((value) => !value)}
        >
          Tile
        </MacButton>
        <MacButton
          type="button"
          disabled={solving || solved}
          isPressed={solving}
          onClick={autosolve}
        >
          Autosolve
        </MacButton>
      </div>
    </div>
  );
});
