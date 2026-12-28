import type { ReactNode } from "react";

export const FileIcon = ({ children }: { children?: ReactNode }) => {
  const left = children ? 6 : 3;
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={`M${left} 0h19v1h1v1h1v1h1v1h1v1h1v1h1v26h-25z`} />
      <path fill="white" d={`M${left + 1} 1h17v6h6v24h-23zm18 1h1v1h1v1h1v1h1v1h-4z`} />
      {children}
    </svg>
  );
};
