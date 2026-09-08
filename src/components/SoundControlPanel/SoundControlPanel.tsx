import { memo, useCallback, useEffect } from "react";

import { MacButton, MacSlider, PopupSelect } from "../UIKit";
import { useSoundManagerState } from "../../hooks/useSoundManagerState";
import { soundManager, type AlertSoundId } from "../../utils/soundManager";
import s from "./SoundControlPanel.module.scss";

const ALERT_OPTIONS: Array<{ value: AlertSoundId; label: string }> = [
  { value: "chime", label: "Chime" },
  { value: "click", label: "Click" },
  { value: "floppy", label: "Floppy" },
  { value: "trash", label: "Trash" },
  { value: "easter-egg", label: "Easter Egg" },
  { value: "crash", label: "System Crash" },
  { value: "retro-beat", label: "Retro Beat" },
];

export const SoundControlPanel = memo(function SoundControlPanel() {
  const { enabled, volume, alertSound, retroBeatActive } = useSoundManagerState();
  const volumeSteps = Math.round(volume * 7);

  const handleVolume = useCallback((value: number) => {
    soundManager.setVolume(value / 7);
  }, []);

  const handleAlertChange = useCallback((value: string) => {
    const alertId = value as AlertSoundId;
    soundManager.setAlertSound(alertId);
    soundManager.playAlertSound();
  }, []);

  const handleToggleBeat = useCallback(() => {
    if (retroBeatActive) {
      soundManager.stopRetroBeat();
    } else {
      soundManager.startRetroBeat();
    }
  }, [retroBeatActive]);

  useEffect(() => {
    return () => {
      // Clean up retro beat preview if user closes sound panel while it is active
      if (soundManager.isRetroBeatActive()) {
        soundManager.stopRetroBeat();
      }
    };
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
          onChange={handleAlertChange}
        />
      </div>
      <div className={s.beatRow}>
        <span>3D Retro Beat:</span>
        <MacButton
          type="button"
          isPressed={retroBeatActive}
          onClick={handleToggleBeat}
        >
          {retroBeatActive ? "Stop Beat" : "Play Beat"}
        </MacButton>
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
