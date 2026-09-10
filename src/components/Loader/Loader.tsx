import { useMemo } from "react";
import s from "./Loader.module.scss";

type Pixel = readonly [number, number];

const HELLO_STROKES: Pixel[] = [
  [4, 19],
  [4, 18],

  [5, 17],
  [5, 16],
  [6, 15],
  [7, 14],
  [8, 14],
  [8, 13],
  [8, 12],
  [8, 11],
  [7, 11],

  // h — верхняя петля / восходящий штрих
  [6, 12],
  [6, 13],
  [6, 14],
  [6, 16],
  [6, 17],
  [6, 18],
  [6, 19],

  // h — спуск вниз
  [7, 15],
  [7, 16],
  [8, 16],

  // [8, 16],
  [7, 16],
  [7, 15],

  // h — правая ножка / выход в соединение с e
  [8, 17],
  [8, 18],
  [9, 18],
  [9, 19],
  [10, 19],

  // e — входной штрих и верх петли
  [11, 18],
  [12, 17],
  [13, 17],
  [13, 16],
  [14, 16],
  [13, 15],

  [12, 15],
  [11, 16],

  // e — середина петли
  [11, 17],

  // e — нижняя дуга / выход в первую l
  [12, 18],
  [12, 19],
  [13, 19],
  [14, 19],

  // первая l — верхняя петля
  [15, 18],
  [16, 17],
  [17, 16],
  [18, 15],
  [18, 14],
  [18, 13],
  [19, 12],
  [18, 11],
  [17, 11],
  [17, 12],
  [16, 13],

  // первая l — вертикальный штрих вниз
  [16, 14],
  [16, 15],
  [16, 16],
  [17, 17],

  // первая l — нижний выходной штрих
  [16, 18],
  [17, 18],
  [17, 19],
  [18, 19],
  [19, 19],

  [19, 18],

  // вторая l — верхняя петля
  [20, 17],
  [21, 16],
  [22, 15],
  [22, 14],
  [22, 13],
  [23, 12],
  [22, 11],

  [21, 11],
  [21, 12],
  [20, 13],

  // вторая l — вертикальный штрих вниз
  [20, 14],
  [20, 15],
  [20, 16],
  [21, 17],

  // вторая l — нижний выходной штрих к o
  [20, 18],
  [21, 18],
  [21, 19],
  [22, 19],
  [23, 19],

  // o — верхняя дуга
  [23, 18],
  [24, 17],
  [24, 16],
  [25, 16],

  [25, 15],
  [26, 15],
  [27, 15],

  // o — правая и левая стороны
  [27, 16],
  [28, 16],
  [28, 17],
  [28, 18],
  [27, 18],
  [27, 19],
  [26, 19],
  [25, 19],
  [25, 18],
  [24, 18],

  // o — нижняя дуга и завершение росчерка
];

const HELLO_STROKE_DELAY_STEP_MS = 18 * 1.6;
export const MAIN_LOADER_ANIMATION_DURATION_MS = Math.round(
  (HELLO_STROKES.length - 1) * HELLO_STROKE_DELAY_STEP_MS + 1,
);

const HelloSketch = () => {
  const pixels = useMemo(() => HELLO_STROKES, []);

  return (
    <svg
      className={s.helloSketch}
      width="512"
      height="512"
      viewBox="1 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="32" height="32" fill="white" />

      {pixels.map(([x, y], index) => (
        <rect
          key={`${x}-${y}-${index}`}
          className={s.helloSketchPixel}
          x={x}
          y={y}
          width="1"
          height="1"
          fill="black"
          style={{
            animationDelay: `${index * HELLO_STROKE_DELAY_STEP_MS}ms`,
          }}
        />
      ))}
    </svg>
  );
};

const Loader: React.FC = () => (
  <div
    className={s.loaderOverlay}
    data-boot-loader=""
    style={{
      ["--loader-curtain-duration" as string]: `${MAIN_LOADER_ANIMATION_DURATION_MS}ms`,
    }}
  >
    <div className={s.loaderContent}>
      <HelloSketch />
    </div>

    {/* Letterbox / Pillarbox curtains that slide in up to 4:3 on desktop displays */}
    <div className={`${s.curtain} ${s.curtainLeft}`} aria-hidden="true" />
    <div className={`${s.curtain} ${s.curtainRight}`} aria-hidden="true" />
    <div className={`${s.curtain} ${s.curtainTop}`} aria-hidden="true" />
    <div className={`${s.curtain} ${s.curtainBottom}`} aria-hidden="true" />
  </div>
);

export default Loader;
