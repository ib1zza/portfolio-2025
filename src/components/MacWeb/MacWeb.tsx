import { memo, useEffect, useId, useMemo, useRef, useState } from "react";

import { MacButton, MacTextInput } from "../UIKit";
import { drawDitheredImageToSize } from "../DitherStudio/ditherCanvas";
import { getAssetPath } from "../../utils/assets";
import {
  getMacWebPages,
  MACWEB_DITHER_ERROR,
  type MacWebPage,
} from "../../features/macweb/macWebPages";
import s from "./MacWeb.module.scss";

const SHEET_WIDTH = 480;
const SHEET_MAX_HEIGHT = 4096;

const openLive = (href: string) => {
  window.open(href, "_blank", "noopener,noreferrer");
};

const sheetSize = (image: HTMLImageElement) => {
  const scale = SHEET_WIDTH / Math.max(1, image.width);
  return {
    width: SHEET_WIDTH,
    height: Math.min(
      SHEET_MAX_HEIGHT,
      Math.max(1, Math.round(image.height * scale)),
    ),
  };
};

const DitheredSheet = memo(function DitheredSheet({
  src,
  isActive,
}: {
  src: string;
  isActive: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!isActive || !canvas) return;

    const image = new Image();
    image.src = getAssetPath(src);
    const handleLoad = () => {
      const { width, height } = sheetSize(image);
      drawDitheredImageToSize(
        canvas,
        image,
        "bayer",
        128,
        0,
        false,
        width,
        height,
      );
    };
    image.addEventListener("load", handleLoad);
    return () => image.removeEventListener("load", handleLoad);
  }, [isActive, src]);

  return <canvas ref={canvasRef} className={s.sheet} />;
});

interface MacWebProps {
  isActive: boolean;
}

export const MacWeb = memo(function MacWeb({ isActive }: MacWebProps) {
  const filterId = useId().replace(/:/g, "");
  const pages = useMemo(() => getMacWebPages(), []);
  const [history, setHistory] = useState<string[]>(() =>
    pages[0] ? [pages[0].id] : [],
  );
  const [mode, setMode] = useState<"snapshot" | "live">("snapshot");
  const currentId = history[history.length - 1];
  const page = pages.find((item) => item.id === currentId) ?? pages[0];

  const goTo = (next: MacWebPage) => {
    setHistory((current) =>
      current[current.length - 1] === next.id ? current : [...current, next.id],
    );
    setMode("snapshot");
  };

  if (!page) {
    return <p className={s.empty}>No bookmarks.</p>;
  }

  const hasSnapshots = page.snapshotSrcs.length > 0;

  return (
    <div className={s.macweb}>
      <svg className={s.filterDef} aria-hidden>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="0 1" />
            <feFuncG type="discrete" tableValues="0 1" />
            <feFuncB type="discrete" tableValues="0 1" />
          </feComponentTransfer>
        </filter>
      </svg>
      <div className={s.toolbar}>
        <MacButton
          type="button"
          disabled={history.length < 2}
          onClick={() => setHistory((current) => current.slice(0, -1))}
        >
          Back
        </MacButton>
        <MacTextInput readOnly value={page.address} aria-label="Address" />
        <MacButton
          type="button"
          isPressed={mode === "snapshot"}
          onClick={() => setMode("snapshot")}
        >
          Snapshot
        </MacButton>
        <MacButton
          type="button"
          isPressed={mode === "live"}
          onClick={() => setMode("live")}
        >
          Live
        </MacButton>
        <MacButton type="button" onClick={() => openLive(page.liveUrl)}>
          Open Window
        </MacButton>
      </div>
      <div className={s.body}>
        <aside className={s.bookmarks}>
          <p className={s.caption}>Bookmarks</p>
          <ul>
            {pages.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.id === page.id ? s.selected : undefined}
                  onClick={() => goTo(item)}
                >
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className={s.viewport} aria-label="Page">
          {mode === "live" ? (
            <iframe
              className={s.liveFrame}
              style={{ filter: `url(#${filterId})` }}
              src={page.liveUrl}
              title={page.title}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            />
          ) : hasSnapshots ? (
            <div className={s.scroll}>
              {page.snapshotSrcs.map((src) => (
                <DitheredSheet key={src} src={src} isActive={isActive} />
              ))}
            </div>
          ) : (
            <div className={s.error}>
              <p>The page could not be dithered.</p>
              <p>Error: {MACWEB_DITHER_ERROR}</p>
              <MacButton type="button" onClick={() => setMode("live")}>
                Try Live
              </MacButton>
            </div>
          )}
        </section>
      </div>
      <p className={s.note}>
        {mode === "live"
          ? "Live is an iframe with a 1-bit threshold filter. Real Bayer needs pixels; CORS blocks that. If the frame is blank, the site forbids embedding."
          : "Snapshots scroll. Add macWebSnapshots in portfolio.ts — one tall capture or several page slices."}
      </p>
    </div>
  );
});
