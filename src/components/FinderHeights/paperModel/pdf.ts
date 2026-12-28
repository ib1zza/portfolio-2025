const dpi = 300;
const pageWidth = 297;
const pageHeight = 210;
const pointsPerMillimetre = 72 / 25.4;

async function sheetPixels(svg: string, width: number, height: number) {
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d", { alpha: false });
    if (!pen) throw new Error("Cannot prepare the paper model for printing.");
    pen.drawImage(image, 0, 0, width, height);
    const rgba = pen.getImageData(0, 0, width, height).data;
    const rgb = new Uint8Array(width * height * 3);
    for (let source = 0, target = 0; source < rgba.length; source += 4) {
      rgb[target++] = rgba[source];
      rgb[target++] = rgba[source + 1];
      rgb[target++] = rgba[source + 2];
    }
    return new Blob([rgb]);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function makeSheetPDF(render: (width: number, height: number) => string): Promise<Blob> {
  const width = Math.round(pageWidth * dpi / 25.4);
  const height = Math.round(pageHeight * dpi / 25.4);
  const rgb = await sheetPixels(render(width, height), width, height);
  const compress = typeof CompressionStream === "function";
  const pixels = compress
    ? await new Response(rgb.stream().pipeThrough(new CompressionStream("deflate"))).blob()
    : rgb;
  const w = (pageWidth * pointsPerMillimetre).toFixed(5);
  const h = (pageHeight * pointsPerMillimetre).toFixed(5);
  const paint = `q\n${w} 0 0 ${h} 0 0 cm\n/Sheet Do\nQ\n`;
  const objects = [
    new Blob(["<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>"]),
    new Blob(["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]),
    new Blob([`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Sheet 4 0 R >> >> /Contents 5 0 R >>`]),
    new Blob([
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 `,
      `${compress ? "/Filter /FlateDecode " : ""}/Length ${pixels.size} >>\nstream\n`,
      pixels, "\nendstream",
    ]),
    new Blob([`<< /Length ${paint.length} >>\nstream\n${paint}endstream`]),
  ];
  const header = new Blob(["%PDF-1.6\n%", Uint8Array.of(0xe2, 0xe3, 0xcf, 0xd3), "\n"]);
  const chunks: BlobPart[] = [header];
  const xref = ["0000000000 65535 f "];
  let offset = header.size;
  for (const [i, body] of objects.entries()) {
    const object = new Blob([`${i + 1} 0 obj\n`, body, "\nendobj\n"]);
    xref.push(`${String(offset).padStart(10, "0")} 00000 n `);
    chunks.push(object);
    offset += object.size;
  }
  chunks.push(`xref\n0 ${xref.length}\n${xref.join("\n")}\ntrailer\n<< /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}
