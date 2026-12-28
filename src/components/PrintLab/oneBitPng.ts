import { crc32 } from "../../utils/storedZip";

function chunk(name: string, data = new Uint8Array()) {
  const bytes = new Uint8Array(12 + data.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(name), 4);
  bytes.set(data, 8);
  view.setUint32(8 + data.length, crc32(bytes.subarray(4, 8 + data.length)));
  return bytes;
}

// Canvas PNG export would expand the two ink values back to 8-bit RGBA.
export async function oneBitPng({ width, height, data }: ImageData) {
  const header = new Uint8Array(13);
  const dimensions = new DataView(header.buffer);
  dimensions.setUint32(0, width);
  dimensions.setUint32(4, height);
  header[8] = 1;

  // Each scanline starts with a zero filter byte. The first pixel is the high bit.
  const stride = 1 + Math.ceil(width / 8);
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride + 1;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4] >= 128)
        rows[row + (x >> 3)] |= 128 >> (x & 7);
    }
  }

  const stream = new Blob([rows])
    .stream()
    .pipeThrough(new CompressionStream("deflate"));
  const compressed = await new Response(stream).arrayBuffer();
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header),
      chunk("IDAT", new Uint8Array(compressed)),
      chunk("IEND"),
    ],
    { type: "image/png" },
  );
}
