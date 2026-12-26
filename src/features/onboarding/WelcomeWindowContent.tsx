import { memo, useCallback, useEffect } from "react";

import { startProjectTour } from "../desktop-tour/start";
import { MacButton, MacSlider } from "../../components/UIKit";
import { useBalloonHelp } from "../balloon-help/useBalloonHelp";
import { useSoundManagerState } from "../../hooks/useSoundManagerState";
import { useFullscreen } from "../../hooks/useFullscreen";
import { getAssetPath } from "../../utils/assets";
import { soundManager } from "../../utils/soundManager";
import { useOnboarding } from "./useOnboarding";
import { useWindowManager } from "../../store/useWindowManager";
import { useFileSystem } from "../../store/useFileSystem";
import { getItemWindowOpenConfig } from "../../store/fileSystem/resolveItem";
import s from "./WelcomeWindowContent.module.scss";

export interface WelcomeWindowContentProps {
  onExplore?: () => void;
  onOpenCv?: () => void;
}

export const WelcomeWindowContent = memo(function WelcomeWindowContent({
  onExplore,
  onOpenCv,
}: WelcomeWindowContentProps) {
  const markSeen = useOnboarding((state) => state.markSeen);
  const closeWindow = useWindowManager((state) => state.closeWindow);
  const openWindow = useWindowManager((state) => state.openWindow);
  const { enabled, volume } = useSoundManagerState();
  const balloonsEnabled = useBalloonHelp((state) => state.enabled);
  const setBalloonsEnabled = useBalloonHelp((state) => state.setEnabled);
  const isFullscreen = useFullscreen((state) => state.isFullscreen);
  const preferredFullscreen = useFullscreen(
    (state) => state.preferredFullscreen,
  );
  const toggleFullscreen = useFullscreen((state) => state.toggleFullscreen);
  const enterFullscreen = useFullscreen((state) => state.enterFullscreen);
  const volumeSteps = Math.round(volume * 7);

  const isFullscreenActiveOrPreferred = isFullscreen || preferredFullscreen;

  // Ensure onboarding is marked seen once window is dismissed or unmounted
  useEffect(() => {
    return () => {
      markSeen();
    };
  }, [markSeen]);

  const finish = useCallback(
    (next?: () => void) => {
      markSeen();
      if (preferredFullscreen && !isFullscreen) {
        void enterFullscreen();
      }
      closeWindow("welcome");
      next?.();
    },
    [markSeen, preferredFullscreen, isFullscreen, enterFullscreen, closeWindow],
  );

  const handleExplore = useCallback(() => {
    finish(onExplore);
  }, [finish, onExplore]);

  const handleOpenCv = useCallback(() => {
    finish(() => {
      if (onOpenCv) {
        onOpenCv();
        return;
      }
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
    });
  }, [finish, onOpenCv, openWindow]);

  return (
    <article className={s.welcomeWindow} onKeyDown={(e) => {
      if (e.key === "Enter") e.stopPropagation();
    }}>
      <div className={s.welcome}>
        <img
          className={s.happyMac}
          src={getAssetPath("icons/happy_mac.svg")}
          alt="Happy Mac"
          width={32}
          height={32}
        />
        <div className={s.copy}>
          <p>
            This desktop works like System 7. Double-click icons to open folders
            and apps.
          </p>

          <div className={s.settings}>
            <div className={s.row}>
              <div className={s.toggle}>
                <MacButton
                  type="button"
                  isPressed={enabled}
                  aria-pressed={enabled}
                  onClick={() => soundManager.setSoundEnabled(!enabled)}
                >
                  System sounds
                </MacButton>
                <span className={s.state}>{enabled ? "On" : "Off"}</span>
              </div>
              <label className={s.volume}>
                <span>Volume:</span>
                <MacSlider
                  className={s.slider}
                  min={0}
                  max={7}
                  step={1}
                  value={volumeSteps}
                  onChange={(value) => soundManager.setVolume(value / 7)}
                  aria-label="Speaker volume"
                />
                <span className={s.value}>{volumeSteps}</span>
              </label>
            </div>

            <div className={s.row}>
              <div className={s.toggle}>
                <MacButton
                  type="button"
                  isPressed={balloonsEnabled}
                  aria-pressed={balloonsEnabled}
                  onClick={() => setBalloonsEnabled(!balloonsEnabled)}
                >
                  Balloon Help
                </MacButton>
                <span className={s.state}>
                  {balloonsEnabled ? "On" : "Off"}
                </span>
              </div>
              <p className={s.hint}>Hover icons for short hints.</p>
            </div>

            <div className={s.row}>
              <div className={s.toggle}>
                <MacButton
                  type="button"
                  isPressed={isFullscreenActiveOrPreferred}
                  aria-pressed={isFullscreenActiveOrPreferred}
                  onClick={() => void toggleFullscreen()}
                >
                  Fullscreen
                </MacButton>
                <span className={s.state}>
                  {isFullscreenActiveOrPreferred ? "On" : "Off"}
                </span>
              </div>
              <p className={s.hint}>Switch to full screen mode.</p>
            </div>
          </div>

          <p className={s.tease}>
            A few secrets are hidden on this disk. The Finder will not tell you
            where.
          </p>
        </div>
      </div>

      <footer className={s.actions}>
        <MacButton type="button" className={s.actionButton} onClick={startProjectTour}>
          Project tour
        </MacButton>
        <MacButton
          className={s.actionButton}
          type="button"
          onClick={handleOpenCv}
        >
          Open Mikhail.cv
        </MacButton>
        <MacButton
          className={s.actionButton}
          variant="default"
          type="button"
          onClick={handleExplore}
        >
          Explore Desktop
        </MacButton>
      </footer>
    </article>
  );
});
