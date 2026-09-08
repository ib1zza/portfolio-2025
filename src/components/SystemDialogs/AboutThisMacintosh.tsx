import { memo, useCallback } from "react";

import { MacButton } from "../UIKit";
import { getAssetPath } from "../../utils/assets";
import { formatMemoryKb, getMacintoshMemory } from "../../utils/macintoshMemory";
import { downloadMikhailDisk } from "../../features/disk-copy/diskCopy";
import { useEasterEggs } from "../../features/easter-eggs/EasterEggContext";
import { useWindowManager } from "../../store/useWindowManager";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import s from "./AboutThisMacintosh.module.scss";

export interface AboutThisMacintoshProps {
  onClose?: () => void;
  onHire?: () => void;
}

export const AboutThisMacintosh = memo(function AboutThisMacintosh({
  onClose: _onClose,
  onHire,
}: AboutThisMacintoshProps) {
  const windowIds = useWindowManager((state) => state.windowIds);
  const windows = useWindowManager((state) => state.windows);
  const openWindow = useWindowManager((state) => state.openWindow);
  const { isPirateMacRevealed, recordAboutHappyMacClick } = useEasterEggs();
  const memory = getMacintoshMemory(windowIds.length);
  const openApps = windowIds
    .map((id) => windows[id]?.title)
    .filter((title): title is string => Boolean(title));

  const openCvWindow = useCallback(() => {
    const items = useFileSystem.getState().items;
    const target = items.mikhailCv;
    if (!target) {
      openWindow("mikhailCv", "Mikhail.cv", "mikhailCv");
      return;
    }
    const { preferredSize, windowOptions } = getItemWindowOpenConfig(target);
    openWindow(
      target.id,
      target.name,
      target.id,
      undefined,
      preferredSize,
      undefined,
      windowOptions,
    );
    useFileSystem.getState().setActive(target.id);
  }, [openWindow]);

  const handleHire = onHire ?? openCvWindow;

  return (
    <article className={s.aboutWindow}>
      <div className={s.about}>
        <div className={s.header}>
          <img
            className={s.happyMac}
            src={getAssetPath(
              isPirateMacRevealed ? "icons/pirate_mac.svg" : "icons/happy_mac.svg",
            )}
            alt="Macintosh Icon"
            width={32}
            height={32}
            onClick={(event) =>
              recordAboutHappyMacClick({ altKey: event.altKey })
            }
          />
          <div className={s.systemInfo}>
            <p className={s.system}>System Software 7.5.3</p>
            {isPirateMacRevealed && (
              <p className={s.quote}>
                “Why join the navy if you can be a pirate?” — 1983
              </p>
            )}
          </div>
        </div>

        <div className={s.copy}>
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
        </div>

        <div className={s.actions}>
          <MacButton className={s.actionButton} type="button" onClick={handleHire}>
            This Macintosh is available for hire
          </MacButton>
          <MacButton
            className={s.actionButton}
            type="button"
            onClick={() => void downloadMikhailDisk()}
          >
            Download Disk
          </MacButton>
        </div>
      </div>
    </article>
  );
});
