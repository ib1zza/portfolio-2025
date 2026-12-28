import clsx from "clsx";
import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import CheckmarkSvg from "../../../assets/icons/checkmark.svg?react";
import { menuTracking } from "../menuTracking";
import s from "./PopupSelect.module.scss";

export interface PopupSelectOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface PopupSelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly PopupSelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  stacked?: boolean;
  stackedOnMobile?: boolean;
  className?: string;
}

function positionMenu(menu: HTMLElement, button: HTMLElement, item: HTMLElement) {
  const box = button.getBoundingClientRect();
  menu.style.width = `${box.width}px`;
  const left = Math.min(box.left, window.innerWidth - menu.offsetWidth - 4);
  const top = Math.min(box.top - item.offsetTop, window.innerHeight - menu.offsetHeight - 4);
  menu.style.left = `${Math.max(4, left)}px`;
  menu.style.top = `${Math.max(4, top)}px`;
  const focused = menu.querySelector<HTMLButtonElement>("button:focus");
  if (focused) {
    focused.scrollIntoView({ block: "nearest" });
  } else {
    menu.scrollTop = item.offsetTop + Math.max(4, top) - box.top;
  }
}

function PopupSelectComponent<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  stacked = false,
  stackedOnMobile = false,
  className,
}: PopupSelectProps<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const selected = options.find((option) => option.value === value);
  const inactive = disabled || options.every((option) => option.disabled);
  const isOpen = open && !inactive;
  const controlStyle = {
    "--popup-option-ch": Math.max(0, ...options.map((option) => option.label.length)),
  } as CSSProperties;

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!isOpen || !menu || !trigger) {
      if (open) setOpen(false);
      return;
    }
    const current = menu.querySelector<HTMLButtonElement>('button[aria-selected="true"]:enabled')
      ?? menu.querySelector<HTMLButtonElement>("button:enabled");
    if (!current) return;
    if (!menu.showPopover) {
      current.focus();
      return;
    }

    menu.popover = "manual";
    menu.showPopover();
    positionMenu(menu, trigger, current);
    current.focus({ preventScroll: true });
    const reposition = (event: Event) => {
      if (event.target !== menu) positionMenu(menu, trigger, current);
    };
    document.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      document.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [isOpen, open]);

  useEffect(() => {
    if (!isOpen) return;

    function closeOutside(event: Event) {
      if (event.target instanceof Node && !popupRef.current?.contains(event.target)) setOpen(false);
    }
    function finishDrag(event: PointerEvent) {
      if (dragStart.current) closeOutside(event);
      dragStart.current = null;
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("pointerup", finishDrag);
    document.addEventListener("pointercancel", finishDrag);
    return () => {
      dragStart.current = null;
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("pointerup", finishDrag);
      document.removeEventListener("pointercancel", finishDrag);
    };
  }, [isOpen]);

  function dismiss() {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }

  function choose(option: PopupSelectOption<T>) {
    if (option.disabled || inactive) return;
    dismiss();
    onChange(option.value);
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const menu = menuRef.current;
    if (!menu) {
      setOpen(true);
      return;
    }
    const items = Array.from(menu.querySelectorAll<HTMLButtonElement>("button:enabled"));
    const index = items.findIndex((item) => item === event.target);
    const last = items.length - 1;
    const next = {
      ArrowDown: Math.min(last, index + 1),
      ArrowUp: Math.max(0, index - 1),
      Home: 0,
      End: last,
    }[event.key];
    items[next ?? 0]?.focus();
  }

  return (
    <div
      ref={popupRef}
      onKeyDown={navigate}
      className={clsx(s.popup, {
        [s.openRoot]: isOpen,
        [s.stacked]: stacked,
        [s.stackedOnMobile]: stackedOnMobile,
      }, className)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <label id={`${id}-label`} htmlFor={id} className={s.popupLabel}>{label}</label>
      <div className={s.popupControl} style={controlStyle}>
        <button
          ref={triggerRef}
          id={id}
          className={s.popupButton}
          type="button"
          disabled={inactive}
          tabIndex={isOpen ? -1 : 0}
          title={selected?.label}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? `${id}-menu` : undefined}
          onPointerDown={(event) => {
            if (event.pointerType !== "mouse" || event.button !== 0 || inactive) return;
            event.preventDefault();
            dragStart.current = { x: event.clientX, y: event.clientY };
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
        >
          <span id={`${id}-value`}>{selected?.label}</span>
        </button>

        {isOpen && (
          <div
            ref={menuRef}
            id={`${id}-menu`}
            className={s.popupMenu}
            role="listbox"
            aria-labelledby={`${id}-label`}
            onPointerDown={(event) => {
              if (event.target instanceof Element && event.target.closest("button:disabled")) {
                event.preventDefault();
              }
            }}
          >
            {options.map((option) => (
              <button
                key={option.value}
                className={s.popupItem}
                {...menuTracking}
                data-popup-menu-item
                type="button"
                role="option"
                disabled={option.disabled}
                tabIndex={-1}
                aria-selected={option.value === value}
                onPointerUp={(event) => {
                  const start = dragStart.current;
                  if (event.pointerType !== "mouse" || !start) return;
                  // A plain click ends over the menu because it overlaps the trigger.
                  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return;
                  choose(option);
                }}
                onClick={() => choose(option)}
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

export const PopupSelect = memo(PopupSelectComponent) as typeof PopupSelectComponent;
