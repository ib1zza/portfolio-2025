import { memo, useEffect, useId, useMemo, useState } from "react";

import { MacButton, MacTextInput } from "../UIKit";
import { getAssetPath } from "../../utils/assets";
import {
  getMacWebPages,
  getMacWebSnapshot,
  MACWEB_DITHER_ERROR,
  type MacWebPage,
} from "../../features/macweb/macWebPages";
import s from "./MacWeb.module.scss";

const openLive = (href: string) => {
  window.open(href, "_blank", "noopener,noreferrer");
};

function Snapshot({ src }: { src: string }) {
  const [openedOffline, setOpenedOffline] = useState(
    () => typeof navigator !== "undefined" && !navigator.onLine && !!navigator.serviceWorker?.controller,
  );
  useEffect(() => {
    if (!openedOffline) return;
    const refresh = () => setOpenedOffline(false);
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [openedOffline]);

  return (
    <img className={s.sheet} src={getAssetPath(getMacWebSnapshot(src, openedOffline))} alt="" />
  );
}

interface MacWebProps {
  isActive: boolean;
}

export const MacWeb = memo(function MacWeb({ isActive: _isActive }: MacWebProps) {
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
        <div className={s.modes}>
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
          <MacButton
            type="button"
            aria-label="Open Window"
            onClick={() => openLive(page.liveUrl)}
          >
            Open<span className={s.mobileHidden}> Window</span>
          </MacButton>
        </div>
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
                  aria-pressed={item.id === page.id}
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
                <Snapshot key={src} src={src} />
              ))}
            </div>
          ) : (
            <div className={s.error}>
              <p>No snapshot for this bookmark.</p>
              <p>Error: {MACWEB_DITHER_ERROR}</p>
              <MacButton type="button" onClick={() => setMode("live")}>
                Try Live
              </MacButton>
            </div>
          )}
        </section>
      </div>
    </div>
  );
});
