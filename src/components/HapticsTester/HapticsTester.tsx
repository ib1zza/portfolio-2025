import { useState } from "react";
import { MacButton } from "../UIKit/MacButton";
import { useStudioWindow, type StudioWindowProps } from "../../hooks/useStudioWindow";
import s from "./HapticsTester.module.scss";
import { useHaptics } from "../../hooks/useHaptics";

type TestButton = {
  label: string;
  description: string;
  run: () => Promise<void> | void;
};

type TestGroup = {
  title: string;
  buttons: TestButton[];
};

export const HapticsTester = ({ windowId, isActive = true, onClose }: StudioWindowProps) => {
  useStudioWindow("/test", windowId, isActive, "", () => {}, (e) => {
    if (e.key === "Escape") onClose?.();
  });
  const [lastEffect, setLastEffect] = useState<string>("—");
  const [isRunning, setIsRunning] = useState(false);
  const [debug, setDebug] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);

  const haptics = useHaptics({
    debug,
    showSwitch,
    throttleMs: 40,
    defaultIntensity: 0.6,
  });

  const runEffect = async (
    label: string,
    effect: () => Promise<void> | void,
  ) => {
    if (isRunning) return;

    setIsRunning(true);
    setLastEffect(label);

    try {
      await effect();
    } finally {
      window.setTimeout(() => {
        setIsRunning(false);
      }, 180);
    }
  };

  const groups: TestGroup[] = [
    {
      title: "Project Effects",
      buttons: [
        {
          label: "Site Loaded",
          description: "Эффект завершения загрузки сайта",
          run: haptics.siteLoaded,
        },
        {
          label: "File Open",
          description: "Открытие файла",
          run: haptics.fileOpen,
        },
        {
          label: "File Close",
          description: "Закрытие файла",
          run: haptics.fileClose,
        },
        {
          label: "Folder Open",
          description: "Открытие папки",
          run: haptics.folderOpen,
        },
        {
          label: "Folder Close",
          description: "Закрытие папки",
          run: haptics.folderClose,
        },
        {
          label: "UI Click",
          description: "Обычный клик по UI",
          run: haptics.uiClick,
        },
        {
          label: "Drag Start",
          description: "Начало перетаскивания",
          run: haptics.dragStart,
        },
        {
          label: "Drag End",
          description: "Завершение перетаскивания",
          run: haptics.dragEnd,
        },
      ],
    },
    {
      title: "WebHaptics Built-in Presets",
      buttons: [
        {
          label: "Success",
          description: "Built-in success: два коротких тапа",
          run: haptics.success,
        },
        {
          label: "Nudge",
          description: "Built-in nudge: сильный тап + мягкий тап",
          run: haptics.nudge,
        },
        {
          label: "Error",
          description: "Built-in error: три резких тапа",
          run: haptics.error,
        },
        {
          label: "Buzz",
          description: "Built-in buzz: длинная вибрация",
          run: haptics.buzz,
        },
      ],
    },
    {
      title: "Custom Basic Patterns",
      buttons: [
        {
          label: "Soft Tap",
          description: "Очень лёгкий короткий тап",
          run: haptics.softTap,
        },
        {
          label: "Hard Tap",
          description: "Сильный одиночный тап",
          run: haptics.hardTap,
        },
        {
          label: "Double Tap",
          description: "Два коротких тапа",
          run: haptics.doubleTap,
        },
        {
          label: "Triple Tap",
          description: "Три коротких тапа",
          run: haptics.tripleTap,
        },
      ],
    },
    {
      title: "Easter Eggs",
      buttons: [
        {
          label: "Happy Mac",
          description: "Позитивная ретро-пасхалка",
          run: () => haptics.easterEgg("happyMac"),
        },
        {
          label: "Startup Chime",
          description: "Тактильная отсылка к Mac startup chime",
          run: () => haptics.easterEgg("startupChime"),
        },
        {
          label: "Sad Mac",
          description: "Ошибка / Sad Mac вайб",
          run: () => haptics.easterEgg("sadMac"),
        },
        {
          label: "Finder Click",
          description: "Finder double click",
          run: () => haptics.easterEgg("finderClick"),
        },
        {
          label: "System Bomb",
          description: "Классическая system bomb / crash пасхалка",
          run: () => haptics.easterEgg("systemBomb"),
        },
        {
          label: "SOS",
          description: "SOS-паттерн: короткие, длинные, короткие",
          run: () => haptics.easterEgg("sos"),
        },
        {
          label: "Boot Sequence",
          description: "Ретро-последовательность загрузки",
          run: () => haptics.easterEgg("bootSequence"),
        },
      ],
    },
  ];

  return (
    <section className={s.tester} aria-label="WebHaptics Test Page">
      <h1>WebHaptics Test Page</h1>
      <p role="status">Last effect: <strong>{lastEffect}</strong></p>
      <div className={s.controls}>
        <label><input type="checkbox" checked={debug} onChange={(e) => setDebug(e.target.checked)} />Debug audio</label>
        <label><input type="checkbox" checked={showSwitch} onChange={(e) => setShowSwitch(e.target.checked)} />Show WebHaptics switch</label>
        <MacButton onClick={() => haptics.cancel()}>Cancel current vibration</MacButton>
      </div>
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <div className={s.effects}>
            {group.buttons.map((button) => (
              <div key={button.label}>
                <MacButton disabled={isRunning} onClick={() => runEffect(button.label, button.run)}>
                  {button.label}
                </MacButton>
                <p>{button.description}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
};
