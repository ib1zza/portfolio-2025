import { faceArt } from "./art";
import { cuts, faces, folds, tabs } from "./net";
import { makeSheetPDF } from "./pdf";
import type { Appearance, Line, Point, Tab } from "./types";

function polygon(points: readonly Point[]) {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

function edges(lines: readonly Line[]) {
  return lines.map(([[x1, y1], [x2, y2]]) => `M${x1} ${y1}L${x2} ${y2}`).join("");
}

function glueTab(tab: Tab) {
  const [sumX, sumY] = tab.points.reduce(
    ([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0],
  );
  const x = sumX / tab.points.length;
  const y = sumY / tab.points.length;
  return `<g transform="translate(${tab.x} ${tab.y})" data-tab="${tab.label}">
    <polygon points="${polygon(tab.points)}" fill="url(#fh-tab-hatch)"/>
    <circle cx="${x}" cy="${y}" r="2.85" fill="white"/>
    <text x="${x}" y="${y + 1.43}" text-anchor="middle" font-size="4" font-weight="bold">${tab.label}</text>
  </g>`;
}

function assemblyGuide() {
  return `<g transform="translate(230 14.5)" fill="#111" font-size="3.1">
    <path d="M0 0H55M0 1.3H55M0 2.6H55" fill="none" stroke="#111" stroke-width=".42"/>
    <text y="12" font-size="6.8" font-weight="bold" letter-spacing="-.26">Finder Heights</text>
    <text y="18.5" font-family="monospace" font-size="3.3">About Me / Paper model</text>

    <text y="34" font-size="4.3" font-weight="bold">Before you cut</text>
    <text y="41">Print A4 landscape at 100%.</text>
    <text y="46">Turn off “Fit to page”.</text>
    <text y="51">Check the scale below.</text>

    <path d="M0 63H9" stroke="#111" stroke-width=".34"/>
    <text x="12" y="64">Cut the solid outline.</text>
    <path d="M0 71H9" stroke="#111" stroke-width=".3" stroke-dasharray="1.7 1"/>
    <text x="12" y="72">Score and fold dashes.</text>
    <path d="M0 81L1.5 77H7.5L9 81Z" fill="url(#fh-tab-hatch)" stroke="#111" stroke-width=".24"/>
    <text x="12" y="80.5">Glue tabs inside.</text>

    <text y="97" font-size="4.3" font-weight="bold">Fold the house</text>
    <text y="104">Keep the artwork facing out.</text>
    <g font-size="3.1">
      <text y="115" font-weight="bold">1</text><text x="9" y="115">Close the back seam.</text>
      <text y="124" font-weight="bold">2–3</text><text x="9" y="124">Tuck in both sloped</text>
      <text x="9" y="128.5">roof shoulders.</text>
      <text y="137" font-weight="bold">4</text><text x="9" y="137">Glue the back edge</text>
      <text x="9" y="141.5">of the roof.</text>
      <text y="150" font-weight="bold">5–7</text><text x="9" y="150">Close the base last.</text>
    </g>

    <text y="170" font-family="monospace" font-size="2.9">Print scale / 50 mm</text>
    <line id="fh-scale" x1="0" x2="50" y1="176" y2="176" stroke="#111" stroke-width=".32"/>
    <path d="M0 173V178M10 174.5V176M20 174.5V176M30 174.5V176M40 174.5V176M50 173V178" fill="none" stroke="#111" stroke-width=".32"/>
  </g>`;
}

function renderSheet(appearance: Appearance, width: string, height: string) {
  const faceClips = faces.map(face =>
    `<clipPath id="fh-clip-${face.id}"><polygon points="${polygon(face.points)}"/></clipPath>`,
  ).join("");
  const printedFaces = faces.map(face =>
    `<g transform="translate(${face.x} ${face.y})" data-face="${face.id}"><g clip-path="url(#fh-clip-${face.id})">${faceArt(face.id, appearance)}</g></g>`,
  ).join("");
  const foldPath = edges(folds);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 297 210" font-family="Arial, Helvetica, sans-serif" role="img" aria-labelledby="fh-title fh-desc">
    <title id="fh-title">Finder Heights / About Me paper model</title>
    <desc id="fh-desc">A4 landscape cutting pattern with seven numbered glue tabs and a 50 mm scale check.</desc>
    <defs>${faceClips}
      <pattern id="fh-tab-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
        <rect width="2.4" height="2.4" fill="white"/>
        <path d="M-.2 .2L.2 -.2M0 2.4L2.4 0M2.2 2.6L2.6 2.2" fill="none" stroke="#777" stroke-width=".28"/>
      </pattern>
    </defs>
    <rect width="297" height="210" fill="white"/>
    <g transform="translate(58.8 67.54) scale(.78)">
      ${printedFaces}${tabs.map(glueTab).join("")}
      <g fill="none" stroke-linejoin="round">
        <path d="${foldPath}" stroke="white" stroke-width=".72"/>
        <path id="fh-folds" d="${foldPath}" stroke="#111" stroke-width=".37" stroke-dasharray="2.2 1.3"/>
        <path id="fh-cuts" d="${edges(cuts)}" stroke="#111" stroke-width=".43"/>
      </g>
    </g>
    ${assemblyGuide()}
  </svg>`;
}

export function paperSVG(appearance: Appearance): string {
  return renderSheet(appearance, "297mm", "210mm");
}

export async function paperPDF(appearance: Appearance): Promise<Blob> {
  return makeSheetPDF((width, height) => renderSheet(appearance, String(width), String(height)));
}
