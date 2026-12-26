import { MacButton, MacSlider, PopupSelect } from "../UIKit";
import {
  DITHER_MODES,
  OUTPUT_SIZES,
  type DitherMode,
  type OutputSize,
  type PhotoDitherSettings,
} from "./ditherTypes";
import s from "./DitherSettingsControls.module.scss";

interface DitherSettingsControlsProps {
  settings: PhotoDitherSettings;
  onChange: (settings: PhotoDitherSettings) => void;
}

export function DitherSettingsControls({
  settings,
  onChange,
}: DitherSettingsControlsProps) {
  const update = <Key extends keyof PhotoDitherSettings>(
    key: Key,
    value: PhotoDitherSettings[Key],
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className={s.controls}>
      <div className={s.selects}>
        <PopupSelect
          label="Mode:"
          stackedOnMobile
          value={settings.mode}
          options={DITHER_MODES}
          onChange={(mode: DitherMode) => update("mode", mode)}
        />
        <PopupSelect
          label="Size:"
          stackedOnMobile
          value={settings.outputSize}
          options={OUTPUT_SIZES}
          onChange={(outputSize: OutputSize) => update("outputSize", outputSize)}
        />
      </div>

      <label className={s.sliderLabel}>
        <span>Threshold:</span>
        <MacSlider
          className={s.thresholdProgress}
          aria-label="Threshold"
          value={settings.threshold}
          min={0}
          max={255}
          onChange={(threshold) => update("threshold", threshold)}
        />
        <span>{settings.threshold}</span>
      </label>

      <label className={s.sliderLabel}>
        <span>Contrast:</span>
        <MacSlider
          className={s.thresholdProgress}
          aria-label="Contrast"
          value={settings.contrast}
          min={-100}
          max={100}
          onChange={(contrast) => update("contrast", contrast)}
        />
        <span>{settings.contrast}</span>
      </label>

      <div className={s.actions}>
        <MacButton
          aria-pressed={settings.invert}
          isPressed={settings.invert}
          onClick={() => update("invert", !settings.invert)}
        >
          invert
        </MacButton>
      </div>
    </div>
  );
}
