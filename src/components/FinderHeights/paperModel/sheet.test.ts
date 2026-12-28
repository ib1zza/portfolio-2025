import { Blob as StreamableBlob } from "node:buffer";
import { inflateSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { faces, tabs } from "./net";
import { paperPDF, paperSVG } from "./sheet";
import type { Point } from "./types";

function readSheet(night = false, screen?: string) {
  const source = paperSVG({ night, screen });
  const xml = new DOMParser().parseFromString(source, "image/svg+xml");
  expect(xml.querySelector("parsererror")).toBeNull();
  return xml;
}

function edgeKey(a: Point, b: Point) {
  return [a.join(","), b.join(",")].sort().join(":");
}

function printedEdges(xml: Document, id: string) {
  const d = xml.getElementById(id)!.getAttribute("d")!;
  return [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)]
    .map(([, ax, ay, bx, by]) => edgeKey([+ax, +ay], [+bx, +by])).sort();
}

describe("A4 paper model", () => {
  it("uses physical A4 landscape dimensions and an unscaled 50 mm ruler", () => {
    const xml = readSheet();
    const svg = xml.documentElement;
    expect([svg.getAttribute("width"), svg.getAttribute("height"), svg.getAttribute("viewBox")])
      .toEqual(["297mm", "210mm", "0 0 297 210"]);
    const ruler = xml.getElementById("fh-scale")!;
    expect(Number(ruler.getAttribute("x2")) - Number(ruler.getAttribute("x1"))).toBe(50);
    expect(ruler.getAttribute("y1")).toBe(ruler.getAttribute("y2"));
    expect(ruler.parentElement?.getAttribute("transform")).toBe("translate(230 14.5)");
    expect(ruler.parentElement?.parentElement).toBe(svg);
  });

  it("fits each printed part inside the model area at 0.78 mm per unit", () => {
    const xml = readSheet();
    for (const part of [...faces, ...tabs]) {
      const selector = "label" in part ? `[data-tab="${part.label}"]` : `[data-face="${part.id}"]`;
      const group = xml.querySelector(selector)!;
      expect(group.getAttribute("transform")).toBe(`translate(${part.x} ${part.y})`);
      expect(group.parentElement?.getAttribute("transform")).toBe("translate(58.8 67.54) scale(.78)");
      for (const [x, y] of part.points) {
        expect(58.8 + (part.x + x) * .78).toBeGreaterThan(11.9);
        expect(58.8 + (part.x + x) * .78).toBeLessThan(222);
        expect(67.54 + (part.y + y) * .78).toBeGreaterThan(14.4);
        expect(67.54 + (part.y + y) * .78).toBeLessThan(196);
      }
    }
    expect([...xml.querySelectorAll("[data-tab] text")].map(node => node.textContent).sort())
      .toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });

  it("prints every shared edge as a fold and every exposed edge as a cut", () => {
    const xml = readSheet();
    const counts = new Map<string, number>();
    for (const { x, y, points } of [...faces, ...tabs]) {
      const corners = points.map(([u, v]): Point => [x + u, y + v]);
      corners.forEach((start, i) => {
        const key = edgeKey(start, corners[(i + 1) % corners.length]);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      });
    }
    const allEdges = [...counts];
    expect(Math.max(...counts.values())).toBe(2);
    expect(printedEdges(xml, "fh-cuts")).toEqual(allEdges.filter(([, n]) => n === 1).map(([key]) => key).sort());
    expect(printedEdges(xml, "fh-folds")).toEqual(allEdges.filter(([, n]) => n === 2).map(([key]) => key).sort());
    expect(xml.getElementById("fh-folds")!.hasAttribute("stroke-dasharray")).toBe(true);
    expect(xml.getElementById("fh-cuts")!.hasAttribute("stroke-dasharray")).toBe(false);
  });

  it.each([false, true])("resolves all print resources within the sheet (night = %s)", night => {
    const xml = readSheet(night, "https://example.invalid/screen.png");
    const ids = [...xml.querySelectorAll("[id]")].map(node => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const node of xml.querySelectorAll("*")) {
      for (const { name, value } of node.attributes) {
        if (name === "href" || name === "xlink:href") expect(value).toMatch(/^(#|data:image\/png;base64,)/);
        for (const match of value.matchAll(/url\(([^)]+)\)/g)) {
          expect(match[1][0]).toBe("#");
          expect(xml.getElementById(match[1].slice(1))).not.toBeNull();
        }
      }
    }
    expect(xml.querySelector("script,foreignObject,style")).toBeNull();
  });

  it("writes a lossless, 300 dpi image to a single A4 PDF with valid byte offsets", async () => {
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("Blob", StreamableBlob);
    vi.stubGlobal("URL", { createObjectURL: () => "blob:sheet", revokeObjectURL });
    vi.stubGlobal("Image", class { decode() { return Promise.resolve(); } });
    const pen = {
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: Uint8ClampedArray.of(20, 99, 173, 255) })),
    };
    const context = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(pen as unknown as CanvasRenderingContext2D);
    try {
      const pdf = await paperPDF({ night: false });
      expect(pdf.type).toBe("application/pdf");
      expect(pen.getImageData).toHaveBeenCalledWith(0, 0, 3508, 2480);
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:sheet");
      const bytes = Buffer.from(await pdf.arrayBuffer());
      const text = bytes.toString("latin1");
      expect(text).toMatch(/^%PDF-1\.6/);
      expect(text).toContain("/MediaBox [0 0 841.88976 595.27559]");
      expect(text).toContain("/Count 1");
      expect(text).toContain("/PrintScaling /None");
      const xrefOffset = Number(/startxref\n(\d+)\n%%EOF/.exec(text)![1]);
      const table = text.slice(xrefOffset).split("\n");
      expect(table.slice(0, 3)).toEqual(["xref", "0 6", "0000000000 65535 f "]);
      for (let id = 1; id <= 5; id++) {
        const offset = Number(table[2 + id].slice(0, 10));
        expect(text.startsWith(`${id} 0 obj\n`, offset)).toBe(true);
      }
      const stream = /\/Subtype \/Image[^\n]*\/Length (\d+) >>\nstream\n/.exec(text)!;
      const start = stream.index + stream[0].length;
      const payload = bytes.subarray(start, start + Number(stream[1]));
      const pixels = stream[0].includes("/FlateDecode") ? inflateSync(payload) : payload;
      expect(pixels.length).toBe(3508 * 2480 * 3);
      expect([...pixels.subarray(0, 3)]).toEqual([20, 99, 173]);
    } finally {
      context.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
