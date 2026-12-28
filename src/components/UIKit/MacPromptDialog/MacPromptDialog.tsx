import { memo, useState } from "react";

import { isLatinLine } from "../../../utils/latinInput";
import { MacAlertDialog } from "../MacAlertDialog";
import { MacTextInput } from "../MacTextInput";
import s from "./MacPromptDialog.module.scss";

interface MacPromptDialogProps {
  initialValue: string;
  label: string;
  title: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

export const MacPromptDialog = memo(function MacPromptDialog({
  initialValue,
  label,
  title,
  onCancel,
  onConfirm,
}: MacPromptDialogProps) {
  const [value, setValue] = useState(initialValue);
  return (
    <MacAlertDialog
      title={title}
      confirmDisabled={!value.trim() || !isLatinLine(value)}
      onConfirm={() => onConfirm(value)}
      onCancel={onCancel}
    >
      <label className={s.field}>
        <span>{label}:</span>
        <MacTextInput
          data-initial-focus
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
    </MacAlertDialog>
  );
});
