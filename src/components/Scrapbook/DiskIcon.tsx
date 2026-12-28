import { FloppyDiskIcon } from "../Folder/FinderIcons/FloppyDiskIcon";

export function DiskIcon({ size }: { size: number }) {
  if (size >= 32) {
    return (
      <FloppyDiskIcon size={size}>
        <path d="M9 17h2v1H9zM8 18h1v2H8zM11 18h1v2h-1zM9 20h2v1H9z" />
        <path d="M7 25h2v1H7zM9 24h1v1H9zM10 23h2v1h-2zM12 22h1v1h-1zM13 23h2v1h-2z" />
        <path d="M14 24h1v1h-1zM15 23h1v1h-1zM16 22h1v1h-1zM17 21h1v1h-1zM18 20h1v1h-1zM19 19h1v1h-1zM20 18h1v1h-1zM21 19h1v1h-1zM22 20h1v1h-1zM23 21h1v1h-1zM24 22h1v1h-1z" />
        <path d="M7 27h18v1H7z" />
      </FloppyDiskIcon>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M1 0h13v1h1v1h1v14H0V1h1z" />
      <path fill="white" d="M1 1h13v1h1v13H1z" />
      <path d="M3 1h1v3h8V1h1v3h-1v1H4V4H3zM9 2h2v1H9zM3 6h10v1H3zM2 7h1v8H2zM13 7h1v8h-1z" />
    </svg>
  );
}
