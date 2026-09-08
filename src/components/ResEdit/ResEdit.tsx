import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { FinderIcon } from "../Folder/FinderIcon";
import { MacButton } from "../UIKit";
import { isCoarsePointerMode } from "../../constants/responsive";
import { useCursor } from "../../contexts/cursor";
import {
  RESEDIT_FONT_SIZES,
  RESEDIT_KINDS,
  RESEDIT_RESOURCES,
  type ResEditAction,
  type ResEditKind,
  type ResEditResource,
} from "../../features/resedit/resEditCatalog";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemWindowOpenConfig, resolveFileSystemItem } from "../../store/fileSystem/resolveItem";
import { useSystemDialogs } from "../../store/useSystemDialogs";
import { useWindowManager } from "../../store/useWindowManager";
import { formatMemoryKb, getMacintoshMemory } from "../../utils/macintoshMemory";
import s from "./ResEdit.module.scss";

const openLinkedWindow = (itemId: string) => {
  const items = useFileSystem.getState().items;
  const source = items[itemId];
  const resolved = source ? resolveFileSystemItem(items, source) : undefined;
  const target = resolved && resolved.type !== "alias" ? resolved : source;
  if (!target) return;

  const { preferredSize, windowOptions } = getItemWindowOpenConfig(target);
  useWindowManager
    .getState()
    .openWindow(
      target.id,
      target.name,
      target.id,
      undefined,
      preferredSize,
      undefined,
      windowOptions,
    );
  useFileSystem.getState().setActive(target.id);
};

const runAction = (action: ResEditAction) => {
  if (action.type === "dialog") {
    useSystemDialogs.getState().openDialog(action.dialog);
    return;
  }

  openLinkedWindow(action.itemId);
};

const renderWithAppleSymbol = (text?: string): ReactNode => {
  if (!text) return null;
  if (!text.includes("¤") && !text.includes("")) return text;
  const parts = text.split(/([¤])/g);
  return parts.map((part, index) =>
    part === "¤" || part === "" ? (
      <span key={index} className={s.appleSymbol}>
        ¤
      </span>
    ) : (
      part
    ),
  );
};

export const ResEdit = memo(function ResEdit() {
  const { startCursorOverride } = useCursor();
  const windowCount = useWindowManager((state) => state.windowIds.length);
  const [kind, setKind] = useState<ResEditKind>("CURS");
  const [selectedId, setSelectedId] = useState(RESEDIT_RESOURCES[0]?.id ?? "");
  const releaseRef = useRef<(() => void) | null>(null);

  const resources = useMemo(
    () => RESEDIT_RESOURCES.filter((item) => item.kind === kind),
    [kind],
  );
  const selected =
    resources.find((item) => item.id === selectedId) ?? resources[0];

  useEffect(() => {
    if (!resources.some((item) => item.id === selectedId)) {
      setSelectedId(resources[0]?.id ?? "");
    }
  }, [resources, selectedId]);

  useEffect(
    () => () => {
      releaseRef.current?.();
      releaseRef.current = null;
    },
    [],
  );

  const handleSelect = (resource: ResEditResource) => {
    setSelectedId(resource.id);
    if (!resource.cursor || isCoarsePointerMode()) return;

    releaseRef.current?.();
    releaseRef.current = startCursorOverride(resource.cursor);
  };

  const memory = getMacintoshMemory(windowCount);

  return (
    <div className={s.resedit}>
      <aside className={s.kinds}>
        {RESEDIT_KINDS.map((item) => (
          <button
            key={item}
            type="button"
            className={item === kind ? s.selected : undefined}
            aria-pressed={item === kind}
            onClick={() => setKind(item)}
          >
            {item}
          </button>
        ))}
      </aside>
      <ul className={s.list}>
        {resources.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={item.id === selected?.id ? s.selected : undefined}
              aria-pressed={item.id === selected?.id}
              onClick={() => handleSelect(item)}
              onDoubleClick={() => item.action && runAction(item.action)}
            >
              {renderWithAppleSymbol(item.name)}
            </button>
          </li>
        ))}
      </ul>
      <section className={s.preview}>
        {selected ? (
          <>
            <h2 className={s.infoTitle}>Get Info</h2>
            <dl className={s.info}>
              <div>
                <dt>Type</dt>
                <dd>{selected.kind}</dd>
              </div>
              <div>
                <dt>ID</dt>
                <dd>{selected.resourceId}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{selected.size}</dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>{selected.location}</dd>
              </div>
              <div>
                <dt>Attrs</dt>
                <dd>{selected.attributes}</dd>
              </div>
            </dl>

            {selected.cursor && (
              <div
                className={s.cursorStage}
                style={{
                  backgroundImage: `var(--cursor-${selected.cursor})`,
                }}
                aria-hidden
              />
            )}

            {selected.pangram && (
              <div className={s.samples}>
                {RESEDIT_FONT_SIZES.map((size) => (
                  <p
                    key={size}
                    className={`${selected.name === "ChiKareGo2" ? s.chicago : s.geneva} ${s[`pt${size}`]}`}
                  >
                    {size} pt — {selected.pangram}
                  </p>
                ))}
              </div>
            )}

            {selected.icon && (
              <div className={s.iconCompare}>
                <figure>
                  <FinderIcon id={`resedit-${selected.id}`} type={selected.icon} />
                  <figcaption>normal</figcaption>
                </figure>
                <figure className={s.inverted}>
                  <FinderIcon
                    id={`resedit-${selected.id}-selected`}
                    type={selected.icon}
                  />
                  <figcaption>selected</figcaption>
                </figure>
              </div>
            )}

            {selected.snippet && (
              <pre className={s.snippet}>{selected.snippet}</pre>
            )}

            {selected.dialogTitle && (
              <div className={s.miniDialog} aria-hidden>
                <div className={s.miniTitle}>
                  {renderWithAppleSymbol(selected.dialogTitle)}
                </div>
                <p className={s.miniBody}>
                  {selected.id === "ditl-about"
                    ? `Memory: ${formatMemoryKb(memory.usedKb)} used`
                    : renderWithAppleSymbol(selected.dialogBody)}
                </p>
              </div>
            )}

            <p>{renderWithAppleSymbol(selected.detail)}</p>
            {selected.cursor && (
              <p className={s.hint}>
                {isCoarsePointerMode()
                  ? "Cursor override is off on this pointer."
                  : "This cursor stays until ResEdit closes."}
              </p>
            )}
            {selected.action && (
              <MacButton
                type="button"
                onClick={() => selected.action && runAction(selected.action)}
              >
                {selected.action.label}
              </MacButton>
            )}
          </>
        ) : null}
      </section>
    </div>
  );
});
