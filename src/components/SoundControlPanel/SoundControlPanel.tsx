import { memo, useCallback } from "react";

import { MacButton, MacSlider, PopupSelect } from "../UIKit";
import { useSoundManagerState } from "../../hooks/useSoundManagerState";
import { soundManager, type AlertSoundId } from "../../utils/soundManager";
import s from "./SoundControlPanel.module.scss";

const ALERT_OPTIONS: Array<{ value: AlertSoundId; label: string }> = [
  { value: "chime", label: "Chime" },
  { value: "click", label: "Click" },
  { value: "floppy", label: "Floppy" },
  { value: "trash", label: "Trash" },
];

export const SoundControlPanel = memo(function SoundControlPanel() {
  const { enabled, volume, alertSound } = useSoundManagerState();
  const volumeSteps = Math.round(volume * 7);

  const handleVolume = useCallback((value: number) => {
    soundManager.setVolume(value / 7);
  }, []);

  return (
    <div className={s.panel}>
      <p className={s.title}>Sound</p>
      <label className={`${s.row} ${s.volume}`}>
        <span>Volume:</span>
        <MacSlider
          className={s.slider}
          min={0}
          max={7}
          step={1}
          value={volumeSteps}
          onChange={handleVolume}
          aria-label="Speaker volume"
        />
        <span className={s.value}>{volumeSteps}</span>
      </label>
      <div className={s.row}>
        <PopupSelect
          label="Alert Sound:"
          value={alertSound}
          options={ALERT_OPTIONS}
          onChange={(value) => soundManager.setAlertSound(value as AlertSoundId)}
        />
      </div>
      <div className={s.actions}>
        <MacButton
          type="button"
          isPressed={enabled}
          onClick={() => soundManager.setSoundEnabled(!enabled)}
        >
          System sounds
        </MacButton>
        <MacButton
          variant="default"
          type="button"
          onClick={() => soundManager.playAlertSound()}
        >
          Test
        </MacButton>
      </div>
    </div>
  );
});
