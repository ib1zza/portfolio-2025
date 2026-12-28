const turns = { up: 0, right: 90, down: 180, left: 270 };

type Icon = keyof typeof turns | "add" | "remove";

export function AlbumIcon({ name }: { name: Icon }) {
  return (
    <svg width="20" height="20" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      {name === "add" || name === "remove" ? (
        <path d={name === "add" ? "M5 1h2v4h4v2H7v4H5V7H1V5h4z" : "M1 5h10v2H1z"} />
      ) : (
        <path
          transform={`rotate(${turns[name]} 6 6)`}
          fillRule="evenodd"
          d="M7 1H5v1H4v1H3v1H2v1H1v1H0v1h3v4h6V7h3V6h-1V5h-1V4H9V3H8V2H7zM7 2v1h1v1h1v1h1v1H8v4H4V6H2V5h1V4h1V3h1V2z"
        />
      )}
    </svg>
  );
}
