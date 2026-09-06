import type { BeakId } from "./balloonMetrics";

type BeakPath = {
  d: string;
  fill: "#000" | "#fff";
  x?: number;
  y?: number;
  evenodd?: boolean;
};

const BEAK_PATHS: Record<BeakId, { width: number; height: number; paths: BeakPath[] }> = {
  rightTop: {
    width: 19,
    height: 17,
    paths: [
      {
        d: "M 18 2 L 17 2 L 17 3 L 16 3 L 16 4 L 15 4 L 15 5 L 14 5 L 14 6 L 13 6 L 13 7 L 12 7 L 12 8 L 11 8 L 11 9 L 10 9 L 10 10 L 9 10 L 9 11 L 8 11 L 8 12 L 7 12 L 7 13 L 6 13 L 6 14 L 5 14 L 5 15 L 4 15 L 4 16 L 3 16 L 3 17 L 0 17 L 0 15 L 1 15 L 1 14 L 2 14 L 2 13 L 3 13 L 3 12 L 4 12 L 4 11 L 5 11 L 5 10 L 6 10 L 6 9 L 7 9 L 7 8 L 8 8 L 8 7 L 7 7 L 7 8 L 5 8 L 5 9 L 1 9 L 1 8 L 0 8 L 0 7 L 2 7 L 2 8 L 4 8 L 4 7 L 6 7 L 6 6 L 8 6 L 8 5 L 10 5 L 10 4 L 12 4 L 12 3 L 14 3 L 14 2 L 16 2 L 16 1 L 18 1 L 18 2 Z",
        fill: "#000",
      },
      { d: "M 19 1 L 18 1 L 18 0 L 19 0 L 19 1 Z", fill: "#000" },
      {
        d: "M 1 2 L 5 2 L 5 1 L 7 1 L 7 2 L 6 2 L 6 3 L 5 3 L 5 4 L 4 4 L 4 5 L 3 5 L 3 6 L 2 6 L 2 7 L 1 7 L 1 8 L 0 8 L 0 1 L 1 1 L 1 2 Z",
        fill: "#fff",
        y: 7,
      },
      { d: "M 8 1 L 7 1 L 7 0 L 8 0 L 8 1 Z", fill: "#fff", y: 7 },
    ],
  },
  topLeft: {
    width: 17,
    height: 18,
    paths: [
      {
        d: "M 2 2 L 3 2 L 3 3 L 4 3 L 4 4 L 5 4 L 5 5 L 6 5 L 6 6 L 7 6 L 7 7 L 8 7 L 8 8 L 9 8 L 9 9 L 10 9 L 10 10 L 11 10 L 11 11 L 12 11 L 12 12 L 13 12 L 13 13 L 14 13 L 14 14 L 15 14 L 15 15 L 16 15 L 16 16 L 17 16 L 17 18 L 16 18 L 16 17 L 15 17 L 15 16 L 14 16 L 14 15 L 13 15 L 13 14 L 12 14 L 12 13 L 11 13 L 11 12 L 10 12 L 10 11 L 9 11 L 9 10 L 8 10 L 8 9 L 7 9 L 7 8 L 6 8 L 6 7 L 5 7 L 5 8 L 6 8 L 6 10 L 7 10 L 7 12 L 8 12 L 8 14 L 9 14 L 9 18 L 8 18 L 8 15 L 7 15 L 7 13 L 6 13 L 6 11 L 5 11 L 5 9 L 4 9 L 4 7 L 3 7 L 3 5 L 2 5 L 2 3 L 1 3 L 1 1 L 2 1 L 2 2 Z",
        fill: "#000",
      },
      { d: "M 1 1 L 0 1 L 0 0 L 1 0 L 1 1 Z", fill: "#000" },
      {
        d: "M 2 2 L 3 2 L 3 3 L 4 3 L 4 4 L 5 4 L 5 5 L 6 5 L 6 6 L 7 6 L 7 7 L 8 7 L 8 8 L 9 8 L 9 9 L 10 9 L 10 10 L 11 10 L 11 11 L 4 11 L 4 7 L 3 7 L 3 5 L 2 5 L 2 3 L 1 3 L 1 1 L 2 1 L 2 2 Z",
        fill: "#fff",
        x: 5,
        y: 7,
      },
      { d: "M 1 1 L 0 1 L 0 0 L 1 0 L 1 1 Z", fill: "#fff", x: 5, y: 7 },
    ],
  },
  leftTop: {
    width: 17,
    height: 16,
    paths: [
      {
        d: "M 3 2 L 5 2 L 5 3 L 7 3 L 7 4 L 9 4 L 9 5 L 11 5 L 11 6 L 13 6 L 13 7 L 15 7 L 15 8 L 17 8 L 17 9 L 14 9 L 14 8 L 12 8 L 12 7 L 10 7 L 10 6 L 8 6 L 8 7 L 9 7 L 9 8 L 10 8 L 10 9 L 11 9 L 11 10 L 12 10 L 12 11 L 13 11 L 13 12 L 14 12 L 14 13 L 15 13 L 15 14 L 16 14 L 16 15 L 17 15 L 17 16 L 15 16 L 15 15 L 14 15 L 14 14 L 13 14 L 13 13 L 12 13 L 12 12 L 11 12 L 11 11 L 10 11 L 10 10 L 9 10 L 9 9 L 8 9 L 8 8 L 7 8 L 7 7 L 6 7 L 6 6 L 5 6 L 5 5 L 4 5 L 4 4 L 3 4 L 3 3 L 2 3 L 2 2 L 1 2 L 1 1 L 3 1 L 3 2 Z M 7 6 L 8 6 L 8 5 L 7 5 L 7 6 Z",
        fill: "#000",
        evenodd: true,
      },
      { d: "M 1 1 L 0 1 L 0 0 L 1 0 L 1 1 Z", fill: "#000" },
      {
        d: "M 10 10 L 9 10 L 9 9 L 8 9 L 8 8 L 7 8 L 7 7 L 6 7 L 6 6 L 5 6 L 5 5 L 4 5 L 4 4 L 3 4 L 3 3 L 2 3 L 2 2 L 1 2 L 1 1 L 3 1 L 3 2 L 5 2 L 5 3 L 7 3 L 7 4 L 10 4 L 10 10 Z",
        fill: "#fff",
        x: 7,
        y: 5,
      },
      { d: "M 1 1 L 0 1 L 0 0 L 1 0 L 1 1 Z", fill: "#fff", x: 7, y: 5 },
    ],
  },
  topRight: {
    width: 16,
    height: 17,
    paths: [
      {
        d: "M 15 3 L 14 3 L 14 5 L 13 5 L 13 7 L 12 7 L 12 9 L 11 9 L 11 11 L 10 11 L 10 13 L 9 13 L 9 15 L 8 15 L 8 17 L 7 17 L 7 16 L 6 16 L 6 13 L 7 13 L 7 11 L 8 11 L 8 10 L 7 10 L 7 11 L 6 11 L 6 12 L 5 12 L 5 13 L 4 13 L 4 14 L 3 14 L 3 15 L 2 15 L 2 16 L 1 16 L 1 17 L 0 17 L 0 15 L 1 15 L 1 14 L 2 14 L 2 13 L 3 13 L 3 12 L 4 12 L 4 11 L 5 11 L 5 10 L 6 10 L 6 9 L 7 9 L 7 8 L 8 8 L 8 7 L 9 7 L 9 6 L 10 6 L 10 5 L 11 5 L 11 4 L 12 4 L 12 3 L 13 3 L 13 2 L 14 2 L 14 1 L 15 1 L 15 3 Z",
        fill: "#000",
      },
      { d: "M 16 1 L 15 1 L 15 0 L 16 0 L 16 1 Z", fill: "#000" },
      {
        d: "M 0 6 L 1 6 L 1 5 L 2 5 L 2 4 L 3 4 L 3 3 L 4 3 L 4 2 L 5 2 L 5 1 L 6 1 L 6 3 L 5 3 L 5 6 L 6 6 L 6 7 L 0 7 L 0 6 Z",
        fill: "#fff",
        x: 1,
        y: 10,
      },
      { d: "M 7 1 L 6 1 L 6 0 L 7 0 L 7 1 Z", fill: "#fff", x: 1, y: 10 },
    ],
  },
  bottomRight: {
    width: 17,
    height: 18,
    paths: [
      {
        d: "M 17 18 L 16 18 L 16 17 L 15 17 L 15 16 L 14 16 L 14 15 L 13 15 L 13 14 L 12 14 L 12 13 L 11 13 L 11 12 L 10 12 L 10 11 L 9 11 L 9 10 L 8 10 L 8 9 L 7 9 L 7 8 L 6 8 L 6 7 L 5 7 L 5 6 L 4 6 L 4 5 L 3 5 L 3 4 L 2 4 L 2 3 L 1 3 L 1 2 L 0 2 L 0 0 L 1 0 L 1 1 L 2 1 L 2 2 L 3 2 L 3 3 L 4 3 L 4 4 L 5 4 L 5 5 L 6 5 L 6 6 L 7 6 L 7 7 L 8 7 L 8 8 L 9 8 L 9 9 L 10 9 L 10 10 L 11 10 L 11 8 L 10 8 L 10 6 L 9 6 L 9 4 L 8 4 L 8 0 L 10 0 L 10 4 L 11 4 L 11 6 L 12 6 L 12 8 L 13 8 L 13 10 L 14 10 L 14 12 L 15 12 L 15 14 L 16 14 L 16 16 L 17 16 L 17 18 Z M 11 11 L 12 11 L 12 10 L 11 10 L 11 11 Z",
        fill: "#000",
        evenodd: true,
      },
      {
        d: "M 11 11 L 10 11 L 10 10 L 11 10 L 11 11 Z",
        fill: "#fff",
        x: 1,
      },
      {
        d: "M 7 0 L 7 4 L 8 4 L 8 6 L 9 6 L 9 8 L 10 8 L 10 10 L 9 10 L 9 9 L 8 9 L 8 8 L 7 8 L 7 7 L 6 7 L 6 6 L 5 6 L 5 5 L 4 5 L 4 4 L 3 4 L 3 3 L 2 3 L 2 2 L 1 2 L 1 1 L 0 1 L 0 0 L 7 0 Z",
        fill: "#fff",
        x: 1,
      },
    ],
  },
  rightBottom: {
    width: 20,
    height: 19,
    paths: [
      { d: "M 20 19 L 19 19 L 19 18 L 20 18 L 20 19 Z", fill: "#000" },
      {
        d: "M 2 1 L 3 1 L 3 2 L 4 2 L 4 3 L 5 3 L 5 4 L 6 4 L 6 5 L 7 5 L 7 6 L 8 6 L 8 7 L 9 7 L 9 8 L 10 8 L 10 9 L 11 9 L 11 10 L 12 10 L 12 11 L 13 11 L 13 12 L 14 12 L 14 13 L 15 13 L 15 14 L 16 14 L 16 15 L 17 15 L 17 16 L 18 16 L 18 17 L 19 17 L 19 18 L 17 18 L 17 17 L 15 17 L 15 16 L 13 16 L 13 15 L 11 15 L 11 14 L 9 14 L 9 13 L 7 13 L 7 12 L 5 12 L 5 11 L 3 11 L 3 10 L 0 10 L 0 8 L 3 8 L 3 9 L 5 9 L 5 10 L 7 10 L 7 11 L 9 11 L 9 12 L 11 12 L 11 11 L 10 11 L 10 10 L 9 10 L 9 9 L 8 9 L 8 8 L 7 8 L 7 7 L 6 7 L 6 6 L 5 6 L 5 5 L 4 5 L 4 4 L 3 4 L 3 3 L 2 3 L 2 2 L 1 2 L 1 1 L 0 1 L 0 0 L 2 0 L 2 1 Z M 11 13 L 12 13 L 12 12 L 11 12 L 11 13 Z",
        fill: "#000",
        evenodd: true,
      },
      { d: "M 12 12 L 11 12 L 11 11 L 12 11 L 12 12 Z", fill: "#fff", y: 1 },
      {
        d: "M 1 1 L 2 1 L 2 2 L 3 2 L 3 3 L 4 3 L 4 4 L 5 4 L 5 5 L 6 5 L 6 6 L 7 6 L 7 7 L 8 7 L 8 8 L 9 8 L 9 9 L 10 9 L 10 10 L 11 10 L 11 11 L 9 11 L 9 10 L 7 10 L 7 9 L 5 9 L 5 8 L 3 8 L 3 7 L 0 7 L 0 0 L 1 0 L 1 1 Z",
        fill: "#fff",
        y: 1,
      },
    ],
  },
  bottomLeft: {
    width: 18,
    height: 20,
    paths: [
      { d: "M 1 20 L 0 20 L 0 19 L 1 19 L 1 20 Z", fill: "#000" },
      {
        d: "M 9 1 L 10 1 L 10 4 L 9 4 L 9 6 L 8 6 L 8 8 L 7 8 L 7 9 L 8 9 L 8 8 L 9 8 L 9 7 L 10 7 L 10 6 L 11 6 L 11 5 L 12 5 L 12 4 L 13 4 L 13 3 L 14 3 L 14 2 L 15 2 L 15 1 L 17 1 L 17 0 L 18 0 L 18 3 L 17 3 L 17 4 L 16 4 L 16 5 L 15 5 L 15 6 L 14 6 L 14 7 L 13 7 L 13 8 L 12 8 L 12 9 L 11 9 L 11 10 L 10 10 L 10 11 L 9 11 L 9 12 L 8 12 L 8 13 L 7 13 L 7 14 L 6 14 L 6 15 L 5 15 L 5 16 L 4 16 L 4 17 L 3 17 L 3 18 L 2 18 L 2 19 L 1 19 L 1 17 L 2 17 L 2 15 L 3 15 L 3 13 L 4 13 L 4 11 L 5 11 L 5 9 L 6 9 L 6 7 L 7 7 L 7 4 L 8 4 L 8 3 L 9 3 L 9 2 L 8 2 L 8 0 L 9 0 L 9 1 Z",
        fill: "#000",
      },
      { d: "M 1 9 L 0 9 L 0 8 L 1 8 L 1 9 Z", fill: "#fff", x: 7 },
      {
        d: "M 2 8 L 1 8 L 1 6 L 2 6 L 2 4 L 3 4 L 3 1 L 2 1 L 2 0 L 10 0 L 10 1 L 8 1 L 8 2 L 7 2 L 7 3 L 6 3 L 6 4 L 5 4 L 5 5 L 4 5 L 4 6 L 3 6 L 3 7 L 2 7 L 2 8 Z",
        fill: "#fff",
        x: 7,
      },
    ],
  },
  leftBottom: {
    width: 18,
    height: 17,
    paths: [
      { d: "M 1 16 L 1 17 L 0 17 L 0 16 L 1 16 Z", fill: "#000" },
      {
        d: "M 18 1 L 17 1 L 17 2 L 16 2 L 16 3 L 15 3 L 15 4 L 14 4 L 14 5 L 13 5 L 13 6 L 12 6 L 12 7 L 11 7 L 11 8 L 10 8 L 10 9 L 11 9 L 11 8 L 13 8 L 13 7 L 17 7 L 17 8 L 18 8 L 18 9 L 15 9 L 15 10 L 13 10 L 13 11 L 11 11 L 11 12 L 9 12 L 9 13 L 7 13 L 7 14 L 5 14 L 5 15 L 3 15 L 3 16 L 1 16 L 1 15 L 2 15 L 2 14 L 3 14 L 3 13 L 4 13 L 4 12 L 5 12 L 5 11 L 6 11 L 6 10 L 7 10 L 7 9 L 8 9 L 8 8 L 9 8 L 9 7 L 10 7 L 10 6 L 11 6 L 11 5 L 12 5 L 12 4 L 13 4 L 13 3 L 14 3 L 14 2 L 15 2 L 15 1 L 16 1 L 16 0 L 18 0 L 18 1 Z",
        fill: "#000",
      },
      { d: "M 1 8 L 0 8 L 0 7 L 1 7 L 1 8 Z", fill: "#fff", x: 10, y: 1 },
      {
        d: "M 8 7 L 7 7 L 7 6 L 3 6 L 3 7 L 1 7 L 1 6 L 2 6 L 2 5 L 3 5 L 3 4 L 4 4 L 4 3 L 5 3 L 5 2 L 6 2 L 6 1 L 7 1 L 7 0 L 8 0 L 8 7 Z",
        fill: "#fff",
        x: 10,
        y: 1,
      },
    ],
  },
};

export const BalloonBeak = ({
  position,
  className,
}: {
  position: BeakId;
  className?: string;
}) => {
  const spec = BEAK_PATHS[position];
  return (
    <svg
      viewBox={`0 0 ${spec.width} ${spec.height}`}
      className={className}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {spec.paths.map((path, index) => (
        <path
          key={index}
          d={path.d}
          fill={path.fill}
          fillRule={path.evenodd ? "evenodd" : undefined}
          transform={
            path.x || path.y
              ? `translate(${path.x ?? 0} ${path.y ?? 0})`
              : undefined
          }
        />
      ))}
    </svg>
  );
};
