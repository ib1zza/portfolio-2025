const CORNER_PATHS = {
  topLeft: {
    black: "M 5 0 L 5 1 L 3 1 L 3 2 L 2 2 L 2 3 L 1 3 L 1 5 L 0 5 L 0 7 L 1 7 L 1 6 L 2 6 L 2 4 L 3 4 L 3 3 L 4 3 L 4 2 L 6 2 L 6 1 L 7 1 L 7 0 L 5 0 Z",
    white: "M 6 0 L 5 0 L 5 1 L 3 1 L 3 2 L 2 2 L 2 3 L 1 3 L 1 5 L 0 5 L 0 6 L 6 6 L 6 0 Z",
    whiteX: 1,
    whiteY: 1,
  },
  topRight: {
    black: "M 0 1 L 1 1 L 1 2 L 3 2 L 3 3 L 4 3 L 4 5 L 5 5 L 5 7 L 7 7 L 7 5 L 6 5 L 6 3 L 5 3 L 5 2 L 4 2 L 4 1 L 2 1 L 2 0 L 0 0 L 0 1 Z",
    white: "M 1 0 L 0 0 L 0 6 L 5 6 L 5 4 L 4 4 L 4 2 L 3 2 L 3 1 L 1 1 L 1 0 Z",
    whiteX: 0,
    whiteY: 1,
  },
  bottomLeft: {
    black: "M 1 1 L 1 0 L 0 0 L 0 2 L 1 2 L 1 4 L 2 4 L 2 5 L 3 5 L 3 6 L 5 6 L 5 7 L 7 7 L 7 5 L 5 5 L 5 4 L 3 4 L 3 3 L 2 3 L 2 1 L 1 1 Z",
    white: "M 0 0 L 0 1 L 1 1 L 1 3 L 2 3 L 2 4 L 4 4 L 4 5 L 6 5 L 6 0 L 0 0 Z",
    whiteX: 1,
    whiteY: 0,
  },
  bottomRight: {
    black: "M 6 2 L 7 2 L 7 0 L 4 0 L 4 2 L 3 2 L 3 3 L 2 3 L 2 4 L 0 4 L 0 7 L 2 7 L 2 6 L 4 6 L 4 5 L 5 5 L 5 4 L 6 4 L 6 2 Z",
    white: "M 0 0 L 4 0 L 4 2 L 3 2 L 3 3 L 2 3 L 2 4 L 0 4 L 0 0 Z",
    whiteX: 0,
    whiteY: 0,
  },
} as const;

type CornerName = keyof typeof CORNER_PATHS;

const CornerSvg = ({ name, className }: { name: CornerName; className?: string }) => {
  const paths = CORNER_PATHS[name];
  return (
    <svg
      viewBox="0 0 7 7"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d={paths.black} fill="#000" />
      <path
        d={paths.white}
        fill="#fff"
        transform={`translate(${paths.whiteX} ${paths.whiteY})`}
      />
    </svg>
  );
};

export const BalloonCorners = ({ className }: { className: (slot: CornerName) => string }) => (
  <>
    <CornerSvg name="topLeft" className={className("topLeft")} />
    <CornerSvg name="topRight" className={className("topRight")} />
    <CornerSvg name="bottomLeft" className={className("bottomLeft")} />
    <CornerSvg name="bottomRight" className={className("bottomRight")} />
  </>
);
