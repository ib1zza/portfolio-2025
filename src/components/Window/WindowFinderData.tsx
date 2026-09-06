import clsx from "clsx";
import { memo } from "react";

import { formatFinderItemCount } from "../../store/fileSystem/trash";
import { TrashStatusIcon } from "../Folder/FinderIcons/TrashStatusIcon";
import s from "./Window.module.scss";

interface WindowFinderDataProps {
  files: number;
  inDisk?: string;
  available?: string;
  variant?: "default" | "trash";
}

export const WindowFinderData = memo(function WindowFinderData({
  files,
  inDisk = "64 MB",
  available = "128 MB",
  variant = "default",
}: WindowFinderDataProps) {
  if (variant === "trash") {
    return (
      <div className={clsx(s.finderData, s.finderDataTrash)}>
        <div className={s.finderItemsCount}>
          <span className={s.finderTrashIcon} aria-hidden="true">
            <TrashStatusIcon />
          </span>
          {formatFinderItemCount(files)}
        </div>
      </div>
    );
  }

  return (
    <div className={s.finderData}>
      <div className={s.finderItemsCount}>{formatFinderItemCount(files)}</div>
      <div className={s.finderInDisk}>{inDisk} in disk</div>
      <div className={s.finderAvailable}>{available} available</div>
    </div>
  );
});
