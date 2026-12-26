import clsx from "clsx";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import CheckmarkSvg from "../../../assets/icons/checkmark.svg?react";
import { menuTracking } from "../menuTracking";
import s from "./PopupSelect.module.scss";

export interface PopupSelectOption<T extends string> {
  value: T;
  label: string;
}

interface PopupSelectProps<T extends string> {
  label: string;
  value: T;
  options: Array<PopupSelectOption<T>>;
  onChange: (value: T) => void;
  stacked?: boolean;
  stackedOnMobile?: boolean;
  className?: string;
}

type PopupControlStyle = CSSProperties & {
  "--popup-option-ch"?: number;
};

function PopupSelectComponent<T extends string>({
  label,
  value,
  options,
  onChange,
  stacked = false,
  stackedOnMobile = false,
  className,
}: PopupSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const documentPointerUpRef = useRef<((event: PointerEvent) => void) | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const selectedOption = options.find((option) => option.value === value);
  const controlStyle = useMemo(
    () =>
      ({
        "--popup-option-ch": Math.max(
          ...options.map((option) => option.label.length),
          selectedOption?.label.length ?? 0,
        ),
      }) as PopupControlStyle,
    [options, selectedOption?.label],
  );

  const closeMenu = useCallback((event: PointerEvent) => {
    const target = event.target;

    if (
      target instanceof Node &&
      popupRef.current?.contains(target)
    ) {
      return;
    }

    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    document.addEventListener("pointerdown", closeMenu);

    return () => {
      document.removeEventListener("pointerdown", closeMenu);
    };
  }, [closeMenu, isOpen]);

  useEffect(() => {
    return () => {
      if (documentPointerUpRef.current) {
        document.removeEventListener("pointerup", documentPointerUpRef.current);
      }
    };
  }, []);

  const chooseOption = useCallback(
    (nextValue: T) => {
      onChange(nextValue);
      setIsOpen(false);
    },
    [onChange],
  );

  return (
    <div
      ref={popupRef}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        popupRef.current?.querySelector("button")?.focus();
      }}
      className={clsx(
        s.popup,
        {
          [s.openRoot]: isOpen,
          [s.stacked]: stacked,
          [s.stackedOnMobile]: stackedOnMobile,
        },
        className,
      )}
      onBlur={(event) => {
        const nextFocus = event.relatedTarget;

        if (
          !(nextFocus instanceof Node) ||
          !event.currentTarget.contains(nextFocus)
        ) {
          setIsOpen(false);
        }
      }}
    >
      <span className={s.popupLabel}>{label}</span>
      <div className={s.popupControl} style={controlStyle}>
        <button
          className={clsx(s.popupSurface, s.popupButton, { [s.open]: isOpen })}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onPointerDown={(event) => {
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            event.preventDefault();
            setIsOpen(true);

            dragStart.current = { x: event.clientX, y: event.clientY };

            if (documentPointerUpRef.current) {
              document.removeEventListener("pointerup", documentPointerUpRef.current);
            }

            const handleDocumentPointerUp = (upEvent: PointerEvent) => {
              document.removeEventListener("pointerup", handleDocumentPointerUp);
              documentPointerUpRef.current = null;
              dragStart.current = null;

              const upTarget = upEvent.target;
              if (upTarget instanceof Node && !popupRef.current?.contains(upTarget)) {
                setIsOpen(false);
              }
            };

            documentPointerUpRef.current = handleDocumentPointerUp;
            document.addEventListener("pointerup", handleDocumentPointerUp);
          }}
          onClick={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setIsOpen((current) => !current);
            }
          }}
        >
          <span className={s.popupValue}>{selectedOption?.label}</span>
          <span className={s.popupCaret} aria-hidden="true" />
        </button>

        {isOpen && (
          <div className={clsx(s.popupSurface, s.popupMenu)} role="listbox">
            {options.map((option) => (
              <button
                key={option.value}
                className={s.popupItem}
                {...menuTracking}
                data-popup-menu-item
                type="button"
                role="option"
                aria-selected={option.value === value}
                onPointerUp={(event) => {
                  const start = dragStart.current;
                  if (event.pointerType !== "mouse" || !start) return;
                  // The first option overlaps the trigger, so a plain click ends over it.
                  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return;
                  chooseOption(option.value);
                }}
                onClick={() => {
                  chooseOption(option.value);
                }}
              >
                <span className={s.menuCheck} aria-hidden="true">
                  <CheckmarkSvg />
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const PopupSelect$1 = memo(PopupSelectComponent);
PopupSelect$1.displayName = 'PopupSelect';
export const PopupSelect = PopupSelect$1 as typeof PopupSelectComponent;
