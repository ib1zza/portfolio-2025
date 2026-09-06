import { memo, useEffect, useMemo, useRef, useState } from "react";

import { FinderIcon } from "../Folder/FinderIcon";
import { isCoarsePointerMode } from "../../constants/responsive";
import { useCursor } from "../../contexts/cursor";
import {
  RESEDIT_KINDS,
  RESEDIT_RESOURCES,
  type ResEditKind,
} from "../../features/resedit/resEditCatalog";
import s from "./ResEdit.module.scss";

export const ResEdit = memo(function ResEdit() {
  const { startCursorOverride } = useCursor();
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

  const handleSelect = (id: string) => {
    const resource = resources.find((item) => item.id === id);
    setSelectedId(id);
    if (!resource?.cursor || isCoarsePointerMode()) return;

    releaseRef.current?.();
    releaseRef.current = startCursorOverride(resource.cursor);
  };

  return (
    <div className={s.resedit}>
      <aside className={s.kinds}>
        {RESEDIT_KINDS.map((item) => (
          <button
            key={item}
            type="button"
            className={item === kind ? s.selected : undefined}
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
              onClick={() => handleSelect(item.id)}
            >
              {item.name}
            </button>
          </li>
        ))}
      </ul>
      <section className={s.preview}>
        {selected?.icon && (
          <FinderIcon id={`resedit-${selected.id}`} type={selected.icon} />
        )}
        {selected?.sample && (
          <p className={selected.name === "ChiKareGo2" ? s.chicago : s.geneva}>
            {selected.sample}
          </p>
        )}
        <p>{selected?.detail}</p>
        {selected?.cursor && (
          <p className={s.hint}>
            {isCoarsePointerMode()
              ? "Cursor override is off on this pointer."
              : "This cursor stays until ResEdit closes."}
          </p>
        )}
      </section>
    </div>
  );
});
