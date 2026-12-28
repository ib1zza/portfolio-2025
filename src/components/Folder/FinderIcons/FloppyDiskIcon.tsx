import type { ReactNode } from "react";

interface FloppyDiskIconProps {
  size?: number;
  shutterColor?: string;
  children?: ReactNode;
}

export const FloppyDiskIcon = ({
  size = 32,
  shutterColor = "black",
  children,
}: FloppyDiskIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path d="M1 0h27v1h1v1h1v1h1v1h1v27h-1v1H1v-1H0V1h1z" />
    <path fill="white" d="M1 1h27v1h1v1h1v1h1v27H1z" />
    <path d="M6 1h1v10h16V1h1v10h-1v1H7v-1H6zM5 14h22v1H5zM4 15h1v16H4zM27 15h1v16h-1z" />
    <path fill={shutterColor} d="M17 2h3v1h-3zM16 3h1v6h-1zM20 3h1v6h-1zM17 9h3v1h-3z" />
    {children}
  </svg>
);
