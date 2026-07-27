// components/CustomCursor.tsx
import React, { useEffect, useState, useRef } from "react";
import { FINE_POINTER_QUERY } from "../../constants/responsive";
import { useCursor } from "../../contexts/cursor";
import { injectCursorDataUris } from "../../utils/cursors";
import s from "./CustomCursor.module.scss";

export const CustomCursor: React.FC = () => {
  const { cursor } = useCursor();
  const [isVisible, setIsVisible] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    injectCursorDataUris();

    const mediaQuery = window.matchMedia(FINE_POINTER_QUERY);
    if (!mediaQuery.matches) return;

    // 💡 What: Directly mutate the DOM element's style using a ref instead of React state
    // 🎯 Why: Using state causes a full React re-render on every mouse movement, which is extremely expensive.
    // 📊 Impact: Bypasses the React render cycle completely during cursor movement, reducing unnecessary component re-renders to 0 and lowering CPU overhead dramatically.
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
