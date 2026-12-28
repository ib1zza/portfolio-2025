import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  SRGBColorSpace,
} from "three";

import { CREDITS_SLIDES, type CreditSlide } from "./creditsSlides";
import {
  DEFAULT_EXIT_SCENE_DEBUG,
  type ExitSceneProjectorDebug,
} from "./exitSceneDebugDefaults";
import { useEasterEggProgress } from "../useEasterEggProgress";

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1140;
const FADE_DURATION_MS = 500;

/**
 * Отступ рамки слайда от краёв проекционного полотна (в px холста).
 * Чем меньше значение, тем шире рамка и ближе к краям экрана.
 * Исходное значение: 50px. Расширенное по умолчанию: 32px.
 */
export const SLIDE_FRAME_INSET = 20;

/**
 * Вертикальная позиция верхнего меню на слайде (Y координата текста заголовка).
 * Уменьшите значение, чтобы поднять меню выше к верхней кромке рамки.
 * Исходно: 95px. Поднято по умолчанию до 68px.
 */
export const HEADER_MENU_Y = 64;

/**
 * Общая ширина разделительной полосы под подзаголовком слайда (в px).
 * Исходно: 480px. Увеличено в 2.5 раза до 1200px.
 */
export const SUBTITLE_UNDERLINE_WIDTH = 1200;

export interface Projection {
  clip: { dataUrl: string; name: string };
  next: () => void;
  onError: () => void;
}

interface ProjectorScreenProps {
  projection?: Projection;
  slides?: CreditSlide[];
  debug?: ExitSceneProjectorDebug;
  frameInset?: number;
}

function renderSlide(
  ctx: CanvasRenderingContext2D,
  current: CreditSlide,
  next: CreditSlide | null,
  fadeProgress: number, // 0 to 1
  slideIndex: number,
  totalSlides: number,
  frameInset: number = SLIDE_FRAME_INSET,
  verificationCode: string | null = null,
) {
  const drawSingleSlide = (slide: CreditSlide, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;

    // Projection screen canvas - warm crisp matte white
    ctx.fillStyle = "#fafaf9";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle projection vignette / paper border
    const vignetteInset = Math.max(12, Math.round(frameInset * 0.5));
    ctx.fillStyle = "rgba(0, 0, 0, 0.025)";
    ctx.fillRect(
      vignetteInset,
      vignetteInset,
      CANVAS_WIDTH - vignetteInset * 2,
      CANVAS_HEIGHT - vignetteInset * 2,
    );

    // Inner slide frame (customizable via SLIDE_FRAME_INSET / frameInset prop / Leva)
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 4;
    ctx.strokeRect(
      frameInset,
      frameInset,
      CANVAS_WIDTH - frameInset * 2,
      CANVAS_HEIGHT - frameInset * 2,
    );

    // Corner decorative accents
    const cornerSize = 20;
    const accentThickness = 6;
    const outerOffset = frameInset - accentThickness;
    ctx.fillStyle = "#000000";
    // Top-left
    ctx.fillRect(outerOffset, outerOffset, cornerSize, accentThickness);
    ctx.fillRect(outerOffset, outerOffset, accentThickness, cornerSize);
    // Top-right
    ctx.fillRect(CANVAS_WIDTH - outerOffset - cornerSize, outerOffset, cornerSize, accentThickness);
    ctx.fillRect(CANVAS_WIDTH - frameInset, outerOffset, accentThickness, cornerSize);
    // Bottom-left
    ctx.fillRect(outerOffset, CANVAS_HEIGHT - frameInset, cornerSize, accentThickness);
    ctx.fillRect(outerOffset, CANVAS_HEIGHT - outerOffset - cornerSize, accentThickness, cornerSize);
    // Bottom-right
    ctx.fillRect(CANVAS_WIDTH - outerOffset - cornerSize, CANVAS_HEIGHT - frameInset, cornerSize, accentThickness);
    ctx.fillRect(CANVAS_WIDTH - frameInset, CANVAS_HEIGHT - outerOffset - cornerSize, accentThickness, cornerSize);

    // Header bar
    const contentMargin = frameInset + 30;
    ctx.fillStyle = "#111111";
    ctx.font = "bold 34px 'ChiKareGo2', 'Monaco', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("¤ MACINTOSH SYSTEM 7 // SPECIAL TRANSMISSION", contentMargin, HEADER_MENU_Y);

    ctx.textAlign = "right";
    const slideNumberText = `SLIDE ${String(slideIndex + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}  [ ← / → ]`;
    ctx.fillText(slideNumberText, CANVAS_WIDTH - contentMargin, HEADER_MENU_Y);

    // Header divider rule
    const headerDividerY = HEADER_MENU_Y + 34;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(contentMargin, headerDividerY);
    ctx.lineTo(CANVAS_WIDTH - contentMargin, headerDividerY);
    ctx.stroke();

    // Slide Title
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.font = "bold 92px 'ChiKareGo2', 'FindersKeepers', sans-serif";
    ctx.fillText(slide.title, CANVAS_WIDTH / 2, 225);

    // Slide Subtitle (FindersKeepers scaled 1.5x)
    if (slide.subtitle) {
      ctx.fillStyle = "#444444";
      ctx.font = "500 68px 'FindersKeepers', 'ChiKareGo2', sans-serif";
      ctx.fillText(slide.subtitle, CANVAS_WIDTH / 2, 305);
    }

    // Title underline accent (2.5x wider)
    const underlineHalfWidth = SUBTITLE_UNDERLINE_WIDTH / 2;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2 - underlineHalfWidth, 350);
    ctx.lineTo(CANVAS_WIDTH / 2 + underlineHalfWidth, 350);
    ctx.stroke();

    // Slide Items / Bullet lines (FindersKeepers scaled 1.5x)
    const startY = 435;
    const lineHeight = 125;
    ctx.textAlign = "left";

    slide.items.forEach((item, index) => {
      const y = startY + index * lineHeight;

      // Retro chevron bullet using the same font as the item text
      ctx.fillStyle = "#111111";
      ctx.font = "64px 'FindersKeepers', 'ChiKareGo2', sans-serif";
      ctx.fillText(">", contentMargin + 40, y);

      // Item text with width protection
      ctx.fillStyle = "#1a1a1a";
      const textX = contentMargin + 85;
      const maxTextWidth = CANVAS_WIDTH - textX - (contentMargin + 10);
      const measured = ctx.measureText(item).width;

      if (measured > maxTextWidth) {
        ctx.save();
        const s = maxTextWidth / measured;
        ctx.scale(s, 1);
        ctx.fillText(item, textX / s, y);
        ctx.restore();
      } else {
        ctx.fillText(item, textX, y);
      }
    });

    // Verification Seal on designated slide (First screen / showVerificationCode)
    if (slide.showVerificationCode) {
      const sealY = 795;
      const sealWidth = 1320;
      const sealHeight = 115;
      const sealX = (CANVAS_WIDTH - sealWidth) / 2;

      ctx.save();
      // Background parchment box
      ctx.fillStyle = "#f3f0e8";
      ctx.fillRect(sealX, sealY, sealWidth, sealHeight);

      // Double border in Mac classic style
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 3;
      ctx.strokeRect(sealX, sealY, sealWidth, sealHeight);
      ctx.strokeStyle = "#777777";
      ctx.lineWidth = 1;
      ctx.strokeRect(sealX + 5, sealY + 5, sealWidth - 10, sealHeight - 10);

      if (verificationCode) {
        ctx.fillStyle = "#111111";
        ctx.font = "bold 34px 'ChiKareGo2', 'Monaco', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `VERIFICATION SEAL: [ ${verificationCode} ]`,
          CANVAS_WIDTH / 2,
          sealY + 44,
        );

        ctx.fillStyle = "#444444";
        ctx.font = "500 28px 'FindersKeepers', 'ChiKareGo2', sans-serif";
        ctx.fillText(
          "Official Cryptographic Proof of Complete System 7 Anomaly Discovery",
          CANVAS_WIDTH / 2,
          sealY + 84,
        );
      } else {
        ctx.fillStyle = "#771111";
        ctx.font = "bold 30px 'ChiKareGo2', 'Monaco', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          "SEAL LOCKED: UNVERIFIED ANOMALY DISCOVERY STATE",
          CANVAS_WIDTH / 2,
          sealY + 44,
        );

        ctx.fillStyle = "#666666";
        ctx.font = "500 26px 'FindersKeepers', 'ChiKareGo2', sans-serif";
        ctx.fillText(
          "All 8 hidden anomalies must be authentically discovered to generate seal.",
          CANVAS_WIDTH / 2,
          sealY + 84,
        );
      }
      ctx.restore();
    }

    // Footer rule & text (FindersKeepers scaled 1.5x)
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(contentMargin, CANVAS_HEIGHT - 125);
    ctx.lineTo(CANVAS_WIDTH - contentMargin, CANVAS_HEIGHT - 125);
    ctx.stroke();

    if (slide.footer) {
      ctx.fillStyle = "#666666";
      ctx.font = "50px 'FindersKeepers', 'ChiKareGo2', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(slide.footer, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 75);
    }

    ctx.restore();
  };

  if (next && fadeProgress > 0) {
    drawSingleSlide(current, 1 - fadeProgress);
    drawSingleSlide(next, fadeProgress);
  } else {
    drawSingleSlide(current, 1);
  }
}

export function ProjectorScreen({
  projection,
  slides = CREDITS_SLIDES,
  debug = DEFAULT_EXIT_SCENE_DEBUG.projector,
  frameInset: frameInsetProp,
}: ProjectorScreenProps) {
  const frameInset = frameInsetProp ?? debug.frameInset ?? SLIDE_FRAME_INSET;
  const { invalidate } = useThree();
  const [slideIndex, setSlideIndex] = useState(0);
  const nextSlideIndexRef = useRef<number | null>(null);
  const fadeStartRef = useRef<number | null>(null);
  const verificationCode = useEasterEggProgress((state) =>
    state.getVerificationCode(),
  );

  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = CANVAS_WIDTH;
    c.height = CANVAS_HEIGHT;
    return c;
  }, []);

  const texture = useMemo(() => {
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }, [canvas]);

  useEffect(() => () => texture.dispose(), [texture]);

  const image = projection?.clip;
  const onError = projection?.onError;
  useEffect(() => {
    if (!image) return;
    const picture = new Image();
    picture.onload = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return onError?.();
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 6;
      ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);
      const ratio = Math.min((canvas.width - 120) / picture.width, (canvas.height - 180) / picture.height);
      const w = Math.round(ratio * picture.width);
      const h = Math.round(ratio * picture.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(picture, Math.round((canvas.width - w) / 2), Math.round((canvas.height - h - 60) / 2), w, h);
      ctx.fillStyle = "#111";
      ctx.textAlign = "center";
      ctx.font = "44px 'ChiKareGo2', monospace";
      ctx.fillText(image.name, canvas.width / 2, canvas.height - 62, canvas.width - 140);
      texture.needsUpdate = true;
      invalidate();
    };
    picture.onerror = () => onError?.();
    picture.src = image.dataUrl;
    return () => { picture.onload = picture.onerror = null; };
  }, [canvas, image, invalidate, onError, texture]);

  useEffect(() => {
    if (image) return;
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx || slides.length === 0) return;
      renderSlide(
        ctx,
        slides[slideIndex],
        null,
        0,
        slideIndex,
        slides.length,
        frameInset,
        verificationCode,
      );
      texture.needsUpdate = true;
      invalidate();
    };

    draw();

    if (typeof document !== "undefined" && document.fonts) {
      void document.fonts.ready.then(() => {
        draw();
      });
    }
  }, [image, canvas, frameInset, invalidate, slideIndex, slides, texture, verificationCode]);

  const goToNext = useCallback(() => {
    if (slides.length <= 1) return;
    const nextIdx = (slideIndex + 1) % slides.length;
    nextSlideIndexRef.current = nextIdx;
    fadeStartRef.current = performance.now();
    invalidate();
  }, [invalidate, slideIndex, slides.length]);

  const goToPrev = useCallback(() => {
    if (slides.length <= 1) return;
    const prevIdx = (slideIndex - 1 + slides.length) % slides.length;
    nextSlideIndexRef.current = prevIdx;
    fadeStartRef.current = performance.now();
    invalidate();
  }, [invalidate, slideIndex, slides.length]);

  // Arrow keys navigation
  useEffect(() => {
    if (image) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === " " ||
        e.key === "PageDown"
      ) {
        e.preventDefault();
        goToNext();
      } else if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [image, goToNext, goToPrev]);

  // Animation frame for smooth slide fade
  useFrame(() => {
    if (fadeStartRef.current === null || nextSlideIndexRef.current === null) return;

    const elapsed = performance.now() - fadeStartRef.current;
    const progress = Math.min(1, elapsed / FADE_DURATION_MS);
    const ctx = canvas.getContext("2d");

    if (ctx) {
      renderSlide(
        ctx,
        slides[slideIndex],
        nextSlideIndexRef.current !== null ? slides[nextSlideIndexRef.current] : null,
        progress,
        nextSlideIndexRef.current ?? slideIndex,
        slides.length,
        frameInset,
        verificationCode,
      );
      texture.needsUpdate = true;
      invalidate();
    }

    if (progress >= 1) {
      setSlideIndex(nextSlideIndexRef.current);
      nextSlideIndexRef.current = null;
      fadeStartRef.current = null;
    }
  });

  const handleScreenClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (projection) projection.next();
    else goToNext();
  };

  const [posX, posY, posZ] = debug.position;
  const rotX = MathUtils.degToRad(debug.rotationDeg[0]);
  const rotY = MathUtils.degToRad(debug.rotationDeg[1]);
  const rotZ = MathUtils.degToRad(debug.rotationDeg[2]);
  const width = debug.width;
  const height = debug.height;
  const scale = debug.scale;
  const BORDER_PADDING = 0.09;

  return (
    <>
      {/* Matte Room Back Wall */}
      <mesh position={[0, 5, debug.wallZ]} receiveShadow>
        <planeGeometry args={[28, 14]} />
        <meshStandardMaterial color="#11151e" roughness={0.96} />
      </mesh>

      <group
        position={[posX, posY, posZ]}
        rotation={[rotX, rotY, rotZ]}
        scale={[scale, scale, scale]}
      >
        {/* Projector Screen Outer Frame / Black Border */}
        <mesh position={[0, 0, -0.01]} receiveShadow>
          <planeGeometry
            args={[width + BORDER_PADDING * 2, height + BORDER_PADDING * 2]}
          />
          <meshStandardMaterial color="#1a1c22" roughness={0.9} />
        </mesh>

        {/* Top Roller / Housing Tube */}
        <mesh
          position={[0, height / 2 + BORDER_PADDING + 0.04, 0.01]}
          castShadow
        >
          <boxGeometry
            args={[width + BORDER_PADDING * 2 + 0.16, 0.08, 0.08]}
          />
          <meshStandardMaterial color="#2c303b" metalness={0.4} roughness={0.6} />
        </mesh>

        {/* Bottom Weight Bar */}
        <mesh
          position={[0, -height / 2 - BORDER_PADDING - 0.02, 0.01]}
          castShadow
        >
          <boxGeometry
            args={[width + BORDER_PADDING * 2 + 0.1, 0.04, 0.04]}
          />
          <meshStandardMaterial color="#2c303b" metalness={0.4} roughness={0.6} />
        </mesh>

        {/* Projection Canvas Surface */}
        <mesh position={[0, 0, 0]} onClick={handleScreenClick}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
        </mesh>

        {/* Soft projector bounce light */}
        {debug.lightIntensity > 0 && (
          <pointLight
            position={[0, 0, 0.46]}
            intensity={debug.lightIntensity}
            distance={Math.max(debug.lightIntensity * 9, 3)}
            color="#ffffff"
          />
        )}
      </group>
    </>
  );
}
