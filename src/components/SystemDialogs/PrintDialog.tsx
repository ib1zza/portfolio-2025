import { memo, useMemo, useState } from "react";

import { MacAlertDialog, MacButton, PopupSelect } from "../UIKit";
import { downloadMikhailDisk } from "../../features/disk-copy/diskCopy";
import { getCvBlocks, type CvLocale } from "../../store/fileSystem/cvContent";
import type { DocumentBlock } from "../../store/useFileSystem";
import s from "./PrintDialog.module.scss";

interface PrintDialogProps {
  onCancel: () => void;
}

const LOCALE_OPTIONS = [
  { value: "en" as const, label: "English" },
  { value: "ru" as const, label: "Russian" },
];

const blockToLines = (block: DocumentBlock): string[] => {
  switch (block.type) {
    case "title":
      return [block.text, ""];
    case "heading":
      return ["", block.text.toUpperCase()];
    case "paragraph":
      return [block.text];
    case "meta":
      return [`${block.label}: ${block.value}`];
    case "list":
      return block.items.map((item) => `• ${item}`);
    case "links":
      return block.items.map((item) => `${item.label}: ${item.href}`);
    default:
      return [];
  }
};

export const PrintDialog = memo(function PrintDialog({
  onCancel,
}: PrintDialogProps) {
  const [locale, setLocale] = useState<CvLocale>("en");
  const lines = useMemo(
    () => getCvBlocks(locale).flatMap(blockToLines),
    [locale],
  );

  const handlePrint = () => {
    const handleAfterPrint = () => {
      window.removeEventListener("afterprint", handleAfterPrint);
      onCancel();
    };

    window.addEventListener("afterprint", handleAfterPrint);
    window.print();
  };

  return (
    <>
      <MacAlertDialog
        title="LaserWriter"
        confirmLabel="Print"
        onCancel={onCancel}
        onConfirm={handlePrint}
      >
        <div className={s.body}>
          <p>Chooser: LaserWriter Select 360</p>
          <PopupSelect
            label="Page Setup:"
            value={locale}
            options={LOCALE_OPTIONS}
            onChange={setLocale}
          />
          <MacButton type="button" onClick={() => void downloadMikhailDisk()}>
            Download Disk
          </MacButton>
        </div>
      </MacAlertDialog>
      <article id="print-root" className={s.printRoot} aria-hidden="true">
        {lines.map((line, index) => (
          <p key={`${index}-${line}`}>{line || "\u00a0"}</p>
        ))}
      </article>
    </>
  );
});
