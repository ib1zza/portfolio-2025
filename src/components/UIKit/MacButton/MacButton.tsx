import clsx from "clsx";
import { memo, useState } from "react";
import type { ButtonHTMLAttributes, MouseEvent } from "react";

import s from "./MacButton.module.scss";

interface MacButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  iconOnly?: boolean;
  isPressed?: boolean;
  variant?: "regular" | "default" | "secondary";
}

function preventDisabledClick(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
  event.stopPropagation();
}

export const MacButton = memo(function MacButton({
  children,
  className,
  iconOnly = false,
  isPressed,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  variant = "regular",
  ...props
}: MacButtonProps) {
  // Touch browsers can defer :active until the synthetic click.
  const [touchPressed, setTouchPressed] = useState(false);
  const ariaDisabled =
    props["aria-disabled"] === true || props["aria-disabled"] === "true";
  const ariaPressed =
    props["aria-pressed"] === true || props["aria-pressed"] === "true";

  return (
    <button
      className={clsx(
        s.macButton,
        s[variant],
        (touchPressed || (isPressed ?? ariaPressed)) && s.pressed,
        iconOnly && s.iconOnly,
        className,
      )}
      type="button"
      onClick={ariaDisabled ? preventDisabledClick : onClick}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.pointerType === "touch" && event.isPrimary && !event.defaultPrevented) {
          setTouchPressed(!ariaDisabled && !event.currentTarget.disabled);
        }
      }}
      onPointerUp={(event) => {
        if (event.isPrimary) setTouchPressed(false);
        onPointerUp?.(event);
      }}
      onPointerCancel={(event) => {
        if (event.isPrimary) setTouchPressed(false);
        onPointerCancel?.(event);
      }}
      {...props}
    >
      {variant === "default" && (
        <>
          <span className={s.defaultFill} aria-hidden="true" />
          <span className={s.defaultTop} aria-hidden="true" />
          <span className={s.defaultLeft} aria-hidden="true" />
          <span className={s.defaultRight} aria-hidden="true" />
          <span className={s.defaultBottom} aria-hidden="true" />
          <span className={clsx(s.defaultCorner, s.defaultCornerTopLeft)} aria-hidden="true" />
          <span className={clsx(s.defaultCorner, s.defaultCornerTopRight)} aria-hidden="true" />
          <span className={clsx(s.defaultCorner, s.defaultCornerBottomLeft)} aria-hidden="true" />
          <span className={clsx(s.defaultCorner, s.defaultCornerBottomRight)} aria-hidden="true" />
        </>
      )}
      <span className={s.buttonFill} aria-hidden="true" />
      <span className={s.buttonTop} aria-hidden="true" />
      <span className={s.buttonLeft} aria-hidden="true" />
      <span className={s.buttonRight} aria-hidden="true" />
      <span className={s.buttonBottom} aria-hidden="true" />
      <span className={clsx(s.buttonCorner, s.cornerTopLeft)} aria-hidden="true" />
      <span className={clsx(s.buttonCorner, s.cornerTopRight)} aria-hidden="true" />
      <span className={clsx(s.buttonCorner, s.cornerBottomLeft)} aria-hidden="true" />
      <span className={clsx(s.buttonCorner, s.cornerBottomRight)} aria-hidden="true" />
      <span className={s.buttonLabel}>{children}</span>
    </button>
  );
});
