import {
  createBlankIconPixels,
  ICON_GRID_SIZE,
  iconPixelsToRects,
} from "../IconPainter/iconPainterDesktop";

export interface BadgeInput {
  name: string;
  role: string;
  company: string;
  about: string;
  contacts: BadgeContact[];
  pixels: boolean[];
}

export interface BadgeContact {
  label: string;
  href: string;
}

export const CARD_WIDTH = 320;
export const CARD_HEIGHT = 180;
export const BADGE_QR_SIZE = 192;

const ICON_SCALE = 1;
const ICON_SIZE = ICON_GRID_SIZE * ICON_SCALE;
const EXPORT_SCALE = 4;
const NAME_BACKGROUND_MIN_WIDTH = 80;
const NAME_BACKGROUND_MAX_WIDTH = 230;
const NAME_BACKGROUND_CHAR_WIDTH = 10;
const CARD_CENTER_X = CARD_WIDTH / 2;
const CARD_LINES = [13, 16, 19] as const;
const CARD_LINE_START_X = 14;
const CARD_LINE_END_X = 306;
const NAME_Y = 16;
const ICON_FRAME = { x: 22, padding: 4 } as const;
const ICON_ORIGIN = { x: 24 } as const;
const TEXT_X = 68;
const ABOUT_X = 22;
const LINE_END_X = 300;
const TITLE_FONT = '18px "ChiKareGo2", Arial, sans-serif';
const BODY_FONT = '16px "FindersKeepers", Arial, sans-serif';
const COMPANY_FONT = '16px "FindersKeepers", Arial, sans-serif';

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const toLatinOnly = (value: string) =>
  value.replace(/[^\x20-\x7E\n\r\t]/g, "");

export const trimLine = (value: string, maxLength: number) =>
  value.length > maxLength ? `${value.slice(0, maxLength - 1)}.` : value;

export const wrapText = (
  text: string,
  maxCharsPerLine: number,
  maxLines: number,
): string[] => {
  if (!text || !text.trim()) return [];

  const rawParagraphs = text.split(/\r?\n/);
  const result: string[] = [];

  for (const paragraph of rawParagraphs) {
    if (result.length >= maxLines) break;

    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      result.push("");
      continue;
    }

    let current = "";
    for (const word of words) {
      if (result.length >= maxLines) break;

      if (!current) {
        if (word.length <= maxCharsPerLine) {
          current = word;
        } else {
          let rem = word;
          while (rem.length > maxCharsPerLine && result.length < maxLines - 1) {
            result.push(rem.slice(0, maxCharsPerLine));
            rem = rem.slice(maxCharsPerLine);
          }
          current = rem;
        }
      } else {
        if (`${current} ${word}`.length <= maxCharsPerLine) {
          current = `${current} ${word}`;
        } else {
          result.push(current);
          if (result.length >= maxLines) {
            current = "";
            break;
          }
          current = word;
        }
      }
    }

    if (current && result.length < maxLines) {
      result.push(current);
    }
  }

  if (result.length > maxLines) {
    result.length = maxLines;
  }

  return result;
};

const getBadgeLayout = (role: string, company: string, about: string) => {
  const roleLines = wrapText(role, 26, 2);
  if (roleLines.length === 0) roleLines.push("");
  const isTwoLineRole = roleLines.length > 1;

  const roleY = isTwoLineRole ? 56 : 62;
  const roleLineHeight = 14;
  const iconFrameY = roleY - 14;
  const iconOriginY = iconFrameY + 2;
  const companyLine = trimLine(company, 36);
  const companyY = isTwoLineRole ? 84 : 76;
  const underlineY = isTwoLineRole ? 92 : iconFrameY + ICON_SIZE + ICON_FRAME.padding;
  const aboutStartY = isTwoLineRole ? 108 : 100;
  const aboutLineHeight = 16;
  const aboutLines = wrapText(about, 54, 4);

  return {
    roleLines,
    roleY,
    roleLineHeight,
    iconFrameY,
    iconOriginY,
    companyLine,
    companyY,
    underlineY,
    aboutStartY,
    aboutLineHeight,
    aboutLines,
  };
};

const getNameMetrics = (name: string) => {
  const width = Math.min(
    NAME_BACKGROUND_MAX_WIDTH,
    Math.max(NAME_BACKGROUND_MIN_WIDTH, name.length * NAME_BACKGROUND_CHAR_WIDTH),
  );
  const x = Math.round((CARD_WIDTH - width) / 2);

  return { x, width };
};

export const createBadgeSvg = ({
  name,
  role,
  company,
  about,
  pixels,
}: BadgeInput) => {
  const layout = getBadgeLayout(role, company, about);
  const iconRects = iconPixelsToRects(
    pixels,
    ICON_SCALE,
    ICON_ORIGIN.x,
    layout.iconOriginY,
  );
  const nameMetrics = getNameMetrics(name);
  const linePath = CARD_LINES.map(
    (y) => `M${CARD_LINE_START_X} ${y}H${CARD_LINE_END_X}`,
  ).join("");

  const roleSvg = layout.roleLines
    .map(
      (line, i) =>
        `<text x="${TEXT_X}" y="${layout.roleY + i * layout.roleLineHeight}" font-family="ChiKareGo2, Arial, sans-serif" font-size="18" fill="black">${escapeXml(line)}</text>`,
    )
    .join("");

  const aboutSvg = layout.aboutLines
    .map(
      (line, i) =>
        `<text x="${ABOUT_X}" y="${layout.aboutStartY + i * layout.aboutLineHeight}" font-family="FindersKeepers, Arial, sans-serif" font-size="16" fill="black">${escapeXml(line)}</text>`,
    )
    .join("");

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" shape-rendering="crispEdges">
    <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="white"/>
    <rect x="0.5" y="0.5" width="${CARD_WIDTH - 1}" height="${CARD_HEIGHT - 1}" fill="none" stroke="black"/>
    <path d="${linePath}" stroke="black"/>
    <rect x="${nameMetrics.x}" y="6" width="${nameMetrics.width}" height="22" fill="white"/>
    <text x="${CARD_CENTER_X}" y="${NAME_Y}" dominant-baseline="middle" text-anchor="middle" font-family="ChiKareGo2, Arial, sans-serif" font-size="18" fill="black">${escapeXml(trimLine(name, 22))}</text>
    <rect x="${ICON_FRAME.x}" y="${layout.iconFrameY}" width="${ICON_SIZE + ICON_FRAME.padding}" height="${ICON_SIZE + ICON_FRAME.padding}" fill="white" stroke="black"/>
    ${iconRects}
    ${roleSvg}
    <text x="${TEXT_X}" y="${layout.companyY}" font-family="FindersKeepers, Arial, sans-serif" font-size="16" fill="black">${escapeXml(layout.companyLine)}</text>
    <line x1="${TEXT_X}" y1="${layout.underlineY}" x2="${LINE_END_X}" y2="${layout.underlineY}" stroke="black"/>
    ${aboutSvg}
  </svg>
  `;
};

const drawText = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
) => {
  context.font = font;
  context.fillStyle = "#000";
  context.fillText(text, x, y);
};

export const renderBadgeCanvas = async (input: BadgeInput) => {
  if (document.fonts?.status !== "loaded") {
    await document.fonts?.ready;
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const nameMetrics = getNameMetrics(input.name);

  canvas.width = CARD_WIDTH * EXPORT_SCALE;
  canvas.height = CARD_HEIGHT * EXPORT_SCALE;
  context.scale(EXPORT_SCALE, EXPORT_SCALE);
  context.imageSmoothingEnabled = false;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.strokeStyle = "#000";
  context.lineWidth = 1;
  context.strokeRect(0.5, 0.5, CARD_WIDTH - 1, CARD_HEIGHT - 1);

  CARD_LINES.forEach((y) => {
    context.beginPath();
    context.moveTo(CARD_LINE_START_X, y);
    context.lineTo(CARD_LINE_END_X, y);
    context.stroke();
  });

  context.fillStyle = "#fff";
  context.fillRect(nameMetrics.x, 6, nameMetrics.width, 22);
  context.textAlign = "center";
  context.textBaseline = "middle";
  drawText(
    context,
    trimLine(input.name, 22),
    CARD_CENTER_X,
    NAME_Y,
    TITLE_FONT,
  );

  const layout = getBadgeLayout(input.role, input.company, input.about);

  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.strokeRect(
    ICON_FRAME.x + 0.5,
    layout.iconFrameY + 0.5,
    ICON_SIZE + ICON_FRAME.padding - 1,
    ICON_SIZE + ICON_FRAME.padding - 1,
  );
  context.fillStyle = "#000";
  input.pixels.forEach((pixel, index) => {
    if (!pixel) return;

    context.fillRect(
      ICON_ORIGIN.x + (index % ICON_GRID_SIZE) * ICON_SCALE,
      layout.iconOriginY + Math.floor(index / ICON_GRID_SIZE) * ICON_SCALE,
      ICON_SCALE,
      ICON_SCALE,
    );
  });

  layout.roleLines.forEach((line, i) => {
    drawText(
      context,
      line,
      TEXT_X,
      layout.roleY + i * layout.roleLineHeight,
      TITLE_FONT,
    );
  });
  drawText(
    context,
    layout.companyLine,
    TEXT_X,
    layout.companyY,
    COMPANY_FONT,
  );
  context.beginPath();
  context.moveTo(TEXT_X, layout.underlineY);
  context.lineTo(LINE_END_X, layout.underlineY);
  context.stroke();
  layout.aboutLines.forEach((line, i) => {
    drawText(
      context,
      line,
      ABOUT_X,
      layout.aboutStartY + i * layout.aboutLineHeight,
      BODY_FONT,
    );
  });

  return canvas;
};

const pixelsToHex = (pixels: boolean[]) => {
  let output = "";

  for (let index = 0; index < pixels.length; index += 4) {
    const value =
      Number(Boolean(pixels[index])) * 8 +
      Number(Boolean(pixels[index + 1])) * 4 +
      Number(Boolean(pixels[index + 2])) * 2 +
      Number(Boolean(pixels[index + 3]));

    output += value.toString(16);
  }

  return output;
};

const pixelsFromHex = (value: string | null) => {
  if (!value) return createBlankIconPixels();

  const pixels: boolean[] = [];

  value
    .slice(0, ICON_GRID_SIZE * ICON_GRID_SIZE / 4)
    .split("")
    .forEach((char) => {
      const nibble = Number.parseInt(char, 16);

      pixels.push(
        Boolean(nibble & 8),
        Boolean(nibble & 4),
        Boolean(nibble & 2),
        Boolean(nibble & 1),
      );
    });

  return pixels.length === ICON_GRID_SIZE * ICON_GRID_SIZE
    ? pixels
    : createBlankIconPixels();
};

export const createBadgeUrl = (input: BadgeInput) => {
  const url = new URL("/badge", window.location.origin);

  url.searchParams.set("name", input.name);
  url.searchParams.set("role", input.role);
  url.searchParams.set("company", input.company);
  url.searchParams.set("about", input.about);
  input.contacts
    .filter((contact) => contact.href.trim())
    .forEach((contact, index) => {
      url.searchParams.set(`contact${index}Label`, contact.label);
      url.searchParams.set(`contact${index}Href`, contact.href);
    });
  url.searchParams.set("icon", pixelsToHex(input.pixels));

  return url.toString();
};

export const readBadgeInputFromSearch = (
  search: string,
  fallback: BadgeInput,
): BadgeInput => {
  const params = new URLSearchParams(search);
  const contacts = Array.from({ length: 8 }, (_, index) => ({
    label: params.get(`contact${index}Label`) || "",
    href: params.get(`contact${index}Href`) || "",
  })).filter((contact) => contact.href);

  return {
    name: params.get("name") || fallback.name,
    role: params.get("role") || fallback.role,
    company: params.get("company") || params.get("stack") || fallback.company,
    about: params.get("about") || params.get("contact") || fallback.about,
    contacts: contacts.length ? contacts : fallback.contacts,
    pixels: pixelsFromHex(params.get("icon")),
  };
};
