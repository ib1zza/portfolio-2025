import { memo } from "react";
import clsx from "clsx";
import CheckmarkSvg from "../../assets/icons/checkmark.svg?react";
import type { SubmenuItemData, SubmenuProps } from "./types";
import { menuTracking } from "../UIKit/menuTracking";
import s from "./Topbar.module.scss";

export const SubmenuContent = ({
  item,
  onClick,
}: {
  item: SubmenuItemData | null;
  onClick: (action: () => void) => void;
}) => {
  if (!item) return <div className={s.submenuSeparator} />;

  return (
    <button
      type="button"
      {...menuTracking}
      disabled={item.disabled}
      className={clsx(s.submenuItem, { [s.disabled]: item.disabled })}
      onClick={(event) => {
        if (event.detail === 0) onClick(item.action);
      }}
      onPointerUp={(event) => {
        if (item.disabled || event.button !== 0 || !event.isPrimary) return;
        onClick(item.action);
      }}
    >
      <span className={s.checkmark}>
        {item.checked ? <CheckmarkSvg /> : <span className={s.checkmarkSpacer} />}
      </span>
      {item.title}
    </button>
  );
};

export const Submenu = memo(function Submenu({
  items,
  onItemClick,
  setRef,
  align = "start",
}: SubmenuProps) {
  return (
    <div
      className={clsx(s.submenu, { [s.submenuEnd]: align === "end" })}
      ref={setRef}
    >
      {items.map((item, index) => (
        <SubmenuContent key={index} item={item} onClick={onItemClick} />
      ))}
    </div>
  );
});
