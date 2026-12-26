import clsx from "clsx";
import { memo } from "react";
import type { MouseEventHandler } from "react";

import s from "./Window.module.scss";
import SparkleSvg from "../../assets/icons/sparkle.svg?react";

interface WindowTitleBarProps {
  onClose: () => void;
  onZoomToFit: MouseEventHandler<HTMLButtonElement>;
  showZoomToFit?: boolean;
  title: string;
  variant?: "default" | "hypercard" | "note" | "plain";
}

export const WindowTitleBar = memo(function WindowTitleBar({
  onClose,
  onZoomToFit,
  showZoomToFit = true,
  title,
  variant = "default",
}: WindowTitleBarProps) {
  return (
    <div
      className={clsx(
        s.windowTop,
        variant === "hypercard" && s.windowTopHypercard,
        variant === "note" && s.windowTopNote,
      )}
    >
      <div className={s.buttonContainer}>
        <button className={s.windowTopButton} onClick={onClose} aria-label={`Close ${title}`}>
          <SparkleSvg />
        </button>
      </div>
      <div className={s.title}>{title}</div>
      <div
        className={clsx(s.buttonContainer, !showZoomToFit && s.buttonContainerInactive)}
        aria-hidden={!showZoomToFit}
      >
        <button
          className={clsx(s.windowTopButton, s.windowTopButtonClose)}
          onClick={onZoomToFit}
          aria-label={`Fit ${title} to window`}
          tabIndex={showZoomToFit ? undefined : -1}
        >
          <SparkleSvg />
        </button>
      </div>
    </div>
  );
});
