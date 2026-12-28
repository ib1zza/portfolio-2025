import { memo, useEffect, useState } from "react";

import { MacAlertDialog, MacProgress } from "../../../components/UIKit";
import type { SpecialAction } from "../EasterEggContext";
import s from "./SpecialActionDialogHost.module.scss";

interface SpecialActionDialogHostProps {
  action: SpecialAction;
  onClose: () => void;
}

const RESULT_MESSAGES: Record<"calibrate-inspiration", string> = {
  "calibrate-inspiration": "Inspiration levels nominal.",
};

const IncreaseCreativityDialog = ({ onClose }: { onClose: () => void }) => {
  const [percent] = useState(() => Math.floor(Math.random() * 100) + 1);

  return (
    <MacAlertDialog
      title="Increase Creativity"
      hideCancel onCancel={onClose} onConfirm={onClose}
    >
      <p>{`Creativity increased by ${percent}%.`}</p>
    </MacAlertDialog>
  );
};

const DefragmentRealityDialog = ({ onClose }: { onClose: () => void }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(0);
    const intervalId = window.setInterval(() => {
      setProgress((current) => {
        const next = Math.min(100, current + 4);
        if (next === 100) window.clearInterval(intervalId);
        return next;
      });
    }, 80);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <MacAlertDialog
      title="Defragment Reality"
      hideCancel
      confirmDisabled={progress < 100}
      onCancel={onClose}
      onConfirm={onClose}
    >
      {progress === 100 ? (
        <p>Reality optimized successfully.</p>
      ) : (
        <>
          <p>Optimizing local reality map...</p>
          <MacProgress
            className={s.progressBar}
            value={progress}
            aria-label="Defragment reality"
          />
        </>
      )}
    </MacAlertDialog>
  );
};

const RebootUniverseDialog = ({ onClose }: { onClose: () => void }) => {
  const [hasContinued, setHasContinued] = useState(false);

  if (hasContinued) {
    return (
      <MacAlertDialog
        title="Reboot Universe"
        hideCancel onCancel={onClose} onConfirm={onClose}
      >
        <p>Universe reboot postponed.</p>
      </MacAlertDialog>
    );
  }

  return (
    <MacAlertDialog
      title="Reboot Universe"
      confirmLabel="Continue"
      onCancel={onClose}
      onConfirm={() => setHasContinued(true)}
    >
      <p>Unsaved civilizations may be lost.</p>
    </MacAlertDialog>
  );
};

export const SpecialActionDialogHost = memo(function SpecialActionDialogHost({
  action,
  onClose,
}: SpecialActionDialogHostProps) {
  if (action === "defragment-reality") {
    return <DefragmentRealityDialog onClose={onClose} />;
  }

  if (action === "reboot-universe") {
    return <RebootUniverseDialog onClose={onClose} />;
  }

  if (action === "increase-creativity") {
    return <IncreaseCreativityDialog onClose={onClose} />;
  }

  return (
    <MacAlertDialog
      title="Calibrate Inspiration"
      hideCancel onCancel={onClose} onConfirm={onClose}
    >
      <p>{RESULT_MESSAGES[action]}</p>
    </MacAlertDialog>
  );
});
