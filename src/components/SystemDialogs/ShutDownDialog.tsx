import { memo } from "react";

import { MacAlertDialog } from "../UIKit";

interface ShutDownDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export const ShutDownDialog = memo(function ShutDownDialog({
  onCancel,
  onConfirm,
}: ShutDownDialogProps) {
  return (
    <MacAlertDialog
      title="Shut Down"
      confirmLabel="Shut Down"
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      Are you sure you want to shut down this Macintosh?
    </MacAlertDialog>
  );
});
