import { memo, useCallback, useState } from "react";

import { MacButton } from "../UIKit";
import { getAssetPath } from "../../utils/assets";
import { scaleUiValue } from "../../utils/uiScale";
import {
  createShuffledTiles,
  getNeighborIndexes,
  isSolved,
} from "./puzzleShuffle";
import s from "./Puzzle.module.scss";

export const Puzzle = memo(function Puzzle() {
  const [tiles, setTiles] = useState(() => createShuffledTiles());
  const [showNumbers, setShowNumbers] = useState(false);
  const solved = isSolved(tiles);
  const happyMacUrl = getAssetPath("icons/happy_mac.svg");

  const moveTile = useCallback((index: number) => {
    setTiles((current) => {
      const blank = current.indexOf(0);
      if (!getNeighborIndexes(blank).includes(index)) return current;
      const next = [...current];
      [next[blank], next[index]] = [next[index], next[blank]];
      return next;
    });
  }, []);

  return (
    <div className={s.puzzle}>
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
      <div className={s.controls}>
        <MacButton type="button" onClick={() => setTiles(createShuffledTiles())}>
          Shuffle
        </MacButton>
        <MacButton
          type="button"
          isPressed={showNumbers}
          onClick={() => setShowNumbers((value) => !value)}
        >
          Tile
        </MacButton>
        {solved ? <span className={s.done}>Solved.</span> : null}
      </div>
    </div>
  );
});
