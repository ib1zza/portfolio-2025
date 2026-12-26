import { memo } from "react";
import { MacAlertDialog } from "../UIKit/MacAlertDialog";
import s from "./ShareDialog.module.scss";

export interface ShareDialogProps {
  onClose: () => void;
  onCopy: () => void;
  onOpen: () => void;
  qrDataUrl: string;
}

export const ShareDialog = memo(function ShareDialog({
  onClose,
  onCopy,
  onOpen,
  qrDataUrl,
}: ShareDialogProps) {
  return (
    <MacAlertDialog title="Share Badge" leadingLabel="copy link" onLeading={onCopy}
      cancelLabel="close" onCancel={onClose} confirmLabel="open" onConfirm={onOpen}>
      <div className={s.qrFrame}>
        {qrDataUrl ? <img src={qrDataUrl} alt="Badge QR code" /> : null}
      </div>
    </MacAlertDialog>
  );
});
