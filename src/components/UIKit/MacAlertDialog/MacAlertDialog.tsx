import clsx from "clsx";
import { memo, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { createPortal } from "react-dom";
import { Z_INDEX } from "../../../constants/zIndex";
import { MacButton } from "../MacButton";
import s from "./MacAlertDialog.module.scss";

interface MacAlertDialogProps {
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  leadingLabel?: string;
  hideCancel?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onLeading?: () => void;
}

export const MacAlertDialog = memo(function MacAlertDialog({
  title,
  children,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  leadingLabel,
  hideCancel = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  onLeading,
}: MacAlertDialogProps) {
  const dialog = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const launcher = document.activeElement;
    const path = location.pathname;
    const element = dialog.current!;
    const target = element.querySelector<HTMLElement>("[data-initial-focus]") ?? element;
    target.focus({ preventScroll: true });
    if (target instanceof HTMLInputElement) target.select();
    return () => {
      if (location.pathname === path && launcher instanceof HTMLElement && launcher.isConnected && element.contains(document.activeElement)) {
        launcher.focus({ preventScroll: true });
      }
    };
  }, []);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Tab") {
        const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>(
          "button, a[href], input, select, textarea",
        ) ?? []).filter((item) => item.tabIndex >= 0 && !item.matches(":disabled, [hidden]"));
        event.preventDefault();
        if (!items.length) return;
        const index = items.findIndex((item) => item === document.activeElement);
        const next = index < 0
          ? event.shiftKey ? items.length - 1 : 0
          : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
        items[next].focus();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("popstate", onCancel, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("popstate", onCancel, true);
    };
  }, [onCancel]);

  return createPortal(
    <div
      ref={dialog}
      tabIndex={-1}
      className={s.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ zIndex: Z_INDEX.systemDialog }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <form
        className={s.dialog}
        onSubmit={(event) => {
          event.preventDefault();
          if (!confirmDisabled) onConfirm();
        }}
      >
        <div className={s.titleBar}>
          <div className={s.titleLines} aria-hidden="true" />
          <div className={s.title}>{title}</div>
          <div className={s.titleLines} aria-hidden="true" />
        </div>

        <div className={s.body}>{children}</div>

        <footer className={clsx(s.buttons, leadingLabel && s.split)}>
          {leadingLabel && onLeading ? (
            <MacButton className={s.leadingButton} type="button" onClick={onLeading}>
              {leadingLabel}
            </MacButton>
          ) : null}
          {hideCancel ? null : (
            <MacButton type="button" onClick={onCancel}>
              {cancelLabel}
            </MacButton>
          )}
          <MacButton className={s.okButton} disabled={confirmDisabled} variant="default" type="submit">
            {confirmLabel}
          </MacButton>
        </footer>
      </form>
    </div>,
    document.body,
  );
});
