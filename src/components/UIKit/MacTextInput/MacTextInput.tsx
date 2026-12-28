import clsx from "clsx";
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import type { ForwardedRef, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";

import { LATIN_HINT, latinEdit, latinText } from "../../../utils/latinInput";

import s from "./MacTextInput.module.scss";

type Field = HTMLInputElement | HTMLTextAreaElement;
type Policy = { rejectMixed?: boolean };
type MacTextInputProps = InputHTMLAttributes<HTMLInputElement> & Policy;
type FieldProps<T extends Field> = Pick<
  InputHTMLAttributes<T>,
  | "value" | "defaultValue" | "onChange" | "onPaste"
  | "onCompositionStart" | "onCompositionEnd" | "onBlur" | "onFocus" | "aria-describedby"
>;

function selection(field: Field) {
  return {
    value: field.value,
    start: field.selectionStart ?? field.value.length,
    end: field.selectionEnd ?? field.value.length,
    direction: field.selectionDirection ?? "none",
  };
}

function insert(field: Field, text: string) {
  const { value, start, end } = selection(field);
  const capacity = field.maxLength - value.length + end - start;
  const accepted = field.maxLength < 0 ? text : text.slice(0, Math.max(0, capacity));
  if (!accepted) return;
  // insertText preserves the browser's undo stack, unlike setRangeText.
  if (document.activeElement !== field || !document.execCommand?.("insertText", false, accepted)) {
    field.setRangeText(accepted, start, end, "end");
  }
  // Chrome queues input inside beforeinput. Keep controlled values in sync before React renders.
  field.dispatchEvent(new InputEvent("input", { bubbles: true, data: accepted, inputType: "insertText" }));
}

function useLatinField<T extends Field>(
  ref: ForwardedRef<T>,
  props: FieldProps<T>,
  multiline: boolean,
  strict = false,
) {
  const control = useRef<T>(null);
  useImperativeHandle(ref, () => control.current!, []);
  const previous = useRef(String(props.defaultValue ?? ""));
  const composition = useRef<(ReturnType<typeof selection> & { trusted: boolean; changed: boolean }) | null>(null);
  const [draft, setDraft] = useState<string>();
  const [showHint, setShowHint] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const id = useId();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const warn = useCallback(() => {
    window.clearTimeout(timer.current);
    setShowHint(true);
    timer.current = window.setTimeout(() => setShowHint(false), 2500);
  }, []);

  const filterInsertion = useCallback((field: T, text: string, event: { preventDefault(): void }) => {
    if (field.readOnly || field.disabled) return;
    const raw = multiline ? text.replace(/\r\n?/g, "\n") : text;
    const clean = latinText(raw, multiline);
    if (clean === raw) return;
    const acceptPart = !strict && clean.trim().length > 0;
    if (field.selectionStart == null && acceptPart) return;
    event.preventDefault();
    if (acceptPart) insert(field, clean);
    warn();
  }, [multiline, strict, warn]);

  useEffect(() => {
    const field = control.current;
    if (!field) return;
    // React's simulated beforeinput can fire after Chromium has already collapsed the selection.
    const beforeInput = (event: Event) => {
      if (!(event instanceof InputEvent) || !event.data || !event.cancelable ||
        event.defaultPrevented || event.isComposing || composition.current) return;
      filterInsertion(field, event.data, event);
    };
    field.addEventListener("beforeinput", beforeInput);
    return () => field.removeEventListener("beforeinput", beforeInput);
  }, [filterInsertion]);

  const handlers: FieldProps<T> = {
    value: props.value == null ? undefined : draft ?? props.value,
    "aria-describedby": showHint
      ? [props["aria-describedby"], id].filter(Boolean).join(" ")
      : props["aria-describedby"],
    onFocus(event) {
      const { value, readOnly } = event.currentTarget;
      previous.current = value;
      if (!readOnly && latinText(value, multiline) !== value) warn();
      props.onFocus?.(event);
    },
    onBlur(event) {
      setShowHint(false);
      props.onBlur?.(event);
    },
    onPaste(event) {
      props.onPaste?.(event);
      if (event.defaultPrevented || !event.clipboardData) return;
      filterInsertion(event.currentTarget, event.clipboardData.getData("text/plain"), event);
    },
    onCompositionStart(event) {
      const field = event.currentTarget;
      if (!field.readOnly && !field.disabled && field.selectionStart != null) {
        const before = selection(field);
        composition.current = { ...before, trusted: event.isTrusted, changed: false };
        // Separate the IME transaction from the preceding keystrokes in Chromium.
        if (event.isTrusted && before.start === before.end && before.value) {
          const boundary = before.start ? before.start - 1 : 1;
          field.setSelectionRange(boundary, boundary);
          field.setSelectionRange(before.start, before.end, before.direction);
        }
      }
      props.onCompositionStart?.(event);
    },
    onCompositionEnd(event) {
      const before = composition.current;
      // Firefox may send the first input after compositionend. Let onChange handle that edit.
      if (before?.trusted && !before.changed) {
        composition.current = null;
        props.onCompositionEnd?.(event);
        return;
      }
      if (before) {
        const field = event.currentTarget;
        if (before.trusted && document.activeElement === field) {
          // A cancelled composition can leave an empty undo step. Restore any unrelated edit.
          const cancelled = !event.data && field.value === before.value;
          if (cancelled || field.value !== before.value) {
            const undone = document.execCommand?.("undo");
            if (cancelled && undone && field.value !== before.value) document.execCommand?.("redo");
          }
        }
        if (field.value !== before.value) field.value = before.value;
        field.setSelectionRange(before.start, before.end, before.direction);
        composition.current = null;
        setDraft(undefined);
        const text = event.data ?? "";
        const clean = latinText(text, multiline);
        if (clean === text || (!strict && clean.trim())) insert(field, clean);
        if (clean !== text) warn();
      }
      props.onCompositionEnd?.(event);
    },
    onChange(event) {
      const field = event.currentTarget;
      if (composition.current) {
        composition.current.changed = true;
        setDraft(field.value);
        return;
      }
      const before = String(props.value ?? previous.current);
      const edit = latinEdit(before, field.value, multiline, strict);
      if (edit) {
        warn();
        field.value = edit.value;
        if (field.selectionStart != null) field.setSelectionRange(edit.start, edit.end);
        if (edit.value === before) return;
      } else {
        setShowHint(false);
      }
      previous.current = field.value;
      props.onChange?.(event);
    },
  };

  const hint = showHint && createPortal(
    <span className={s.hint} id={id} role="alert">{LATIN_HINT}</span>,
    document.body,
  );
  return { control, handlers, hint };
}

export const LatinInput = forwardRef<HTMLInputElement, MacTextInputProps>(
  function LatinInput({ rejectMixed, ...props }, ref) {
    const { control, handlers, hint } = useLatinField(ref, props, false, rejectMixed);
    return (
      <>
        <input ref={control} {...props} {...handlers} />
        {hint}
      </>
    );
  },
);

export const MacTextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Policy>(
  function MacTextArea({ rejectMixed, ...props }, ref) {
    const { control, handlers, hint } = useLatinField(ref, props, true, rejectMixed);
    return (
      <>
        <textarea ref={control} {...props} {...handlers} />
        {hint}
      </>
    );
  },
);

export const MacTextInput = forwardRef<HTMLInputElement, MacTextInputProps>(
  function MacTextInput({ className, ...props }, ref) {
    return <LatinInput ref={ref} className={clsx(s.input, className)} {...props} />;
  },
);
