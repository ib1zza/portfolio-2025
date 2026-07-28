// components/CustomCursor.tsx
import React, { useEffect, useState, useRef } from "react";
import { FINE_POINTER_QUERY } from "../../constants/responsive";
import { useCursor } from "../../contexts/cursor";
import { injectCursorDataUris } from "../../utils/cursors";
import s from "./CustomCursor.module.scss";

export const CustomCursor: React.FC = () => {
  const { cursor } = useCursor();
  // ⚡ Bolt: Use a ref for the DOM element to avoid unnecessary re-renders on cursor movement
  const cursorRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    injectCursorDataUris();

    const mediaQuery = window.matchMedia(FINE_POINTER_QUERY);
    if (!mediaQuery.matches) return;

    // 💡 What: Updating cursor position via direct DOM style mutation instead of React state.
    // 🎯 Why: Mouse/pointer events fire 60-120+ times a second. Triggering `useState` on every movement causes excessive main thread utilization and full component re-renders.
    // 📊 Impact: Eliminates 100% of re-renders caused by mouse movement, drastically freeing up the main thread during interactions.
    const handleCursorMove = (e: MouseEvent | PointerEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }
    };

    const handleMouseEnter = () => setIsVisible(true);
    const handleMouseLeave = () => setIsVisible(false);

    // Добавляем обработчики на весь документ
    document.addEventListener("mousemove", handleCursorMove);
    document.addEventListener("pointermove", handleCursorMove, true);
    document.addEventListener("mouseenter", handleMouseEnter);
    document.addEventListener("mouseleave", handleMouseLeave);

    // Изначально показываем курсор
    setIsVisible(true);

    return () => {
      document.removeEventListener("mousemove", handleCursorMove);
      document.removeEventListener("pointermove", handleCursorMove, true);
      document.removeEventListener("mouseenter", handleMouseEnter);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  // Скрываем стандартный курсор для всего документа
  useEffect(() => {
    const mediaQuery = window.matchMedia(FINE_POINTER_QUERY);
    if (!mediaQuery.matches) return;

    document.body.style.cursor = "none";

    return () => {
      document.body.style.cursor = "default";
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      ref={cursorRef}
      className={`${s.cursor} ${s[cursor]}`}
      data-custom-cursor
    />
  );
};
