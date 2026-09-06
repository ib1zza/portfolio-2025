import { memo, useEffect, type ReactNode } from "react";

import { Z_INDEX } from "../../../constants/zIndex";
import { MacButton } from "../MacButton";
import s from "./MacAlertDialog.module.scss";

interface MacAlertDialogProps {
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  hideCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const MacAlertDialog = memo(function MacAlertDialog({
  title,
  children,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  hideCancel = false,
  onConfirm,
  onCancel,
}: MacAlertDialogProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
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
          onConfirm();
        }}
      >
        <div className={s.titleBar}>
          <div className={s.titleLines} aria-hidden="true" />
          <div className={s.title}>{title}</div>
          <div className={s.titleLines} aria-hidden="true" />
        </div>

        <div className={s.body}>{children}</div>

        <footer className={s.buttons}>
          {hideCancel ? null : (
            <MacButton type="button" onClick={onCancel}>
              {cancelLabel}
            </MacButton>
          )}
          <MacButton className={s.okButton} variant="default" type="submit">
            {confirmLabel}
          </MacButton>
        </footer>
      </form>
    </div>
  );
});
