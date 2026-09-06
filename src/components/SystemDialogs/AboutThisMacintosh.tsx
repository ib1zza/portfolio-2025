import { memo } from "react";

import { MacAlertDialog, MacButton } from "../UIKit";
import { getAssetPath } from "../../utils/assets";
import { formatMemoryKb, getMacintoshMemory } from "../../utils/macintoshMemory";
import { downloadMikhailDisk } from "../../features/disk-copy/diskCopy";
import { useWindowManager } from "../../store/useWindowManager";
import s from "./AboutThisMacintosh.module.scss";

interface AboutThisMacintoshProps {
  onClose: () => void;
  onHire: () => void;
}

export const AboutThisMacintosh = memo(function AboutThisMacintosh({
  onClose,
  onHire,
}: AboutThisMacintoshProps) {
  const windowIds = useWindowManager((state) => state.windowIds);
  const windows = useWindowManager((state) => state.windows);
  const memory = getMacintoshMemory(windowIds.length);
  const openApps = windowIds
    .map((id) => windows[id]?.title)
    .filter((title): title is string => Boolean(title));

  return (
    <MacAlertDialog title="About This Macintosh" hideCancel onConfirm={onClose} onCancel={onClose}>
      <div className={s.about}>
        <img
          className={s.happyMac}
          src={getAssetPath("icons/happy_mac.svg")}
          alt=""
          width={32}
          height={32}
        />
        <div className={s.copy}>
          <p className={s.system}>System Software 7.5.3</p>
          <p>Built with React 19</p>
          <p>Memory: {formatMemoryKb(memory.usedKb)} used</p>
          <p>Largest Unused Block: {formatMemoryKb(memory.unusedKb)}</p>
          {openApps.length > 0 ? (
            <ul className={s.apps}>
              {openApps.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
          ) : (
            <p className={s.idle}>Finder only.</p>
          )}
          <MacButton type="button" onClick={onHire}>
            This Macintosh is available for hire
          </MacButton>
          <MacButton type="button" onClick={() => void downloadMikhailDisk()}>
            Download Disk
          </MacButton>
        </div>
      </div>
    </MacAlertDialog>
  );
});
