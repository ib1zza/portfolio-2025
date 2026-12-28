import clsx from "clsx";
import { forwardRef } from "react";
import type { SelectHTMLAttributes } from "react";
import { isPickerOpen } from "./isPickerOpen";
import s from "./PopupSelect.module.scss";

type MacSelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const MacSelect = forwardRef<HTMLSelectElement, MacSelectProps>(
  function MacSelect({ className, onKeyDown, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={clsx(s.select, className)}
        onKeyDown={(event) => {
          // A dialog must not consume Escape while the browser is closing its picker.
          if (isPickerOpen(event.target)) event.stopPropagation();
          onKeyDown?.(event);
        }}
        {...props}
      />
    );
  },
);
