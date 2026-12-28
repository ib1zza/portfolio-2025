export type Frame = {
  image: HTMLCanvasElement;
  preview: string;
  mode: string;
  caption: string;
  night: boolean;
};

function paper(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("Cannot create a filmstrip");
  pen.imageSmoothingEnabled = false;
  return pen;
}

export function freezeFrame(source: HTMLCanvasElement, mode: string, caption: string, night: boolean): Frame {
  // Both renderers reuse the live canvas, and WebGL can discard it after this turn.
  const print = paper(source.width, source.height);
  print.drawImage(source, 0, 0);
  const image = print.canvas;
  const scale = 160 / Math.max(image.width, image.height);
  const thumbnail = paper(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
  thumbnail.drawImage(image, 0, 0, thumbnail.canvas.width, thumbnail.canvas.height);
  return { image, preview: thumbnail.canvas.toDataURL(), mode, caption, night };
}

export function printStrip(frames: Frame[]) {
  if (frames.length !== 3) throw new Error("Incomplete strip");
  const width = 1024;
  const margin = 72;
  const aperture = width - margin * 2;
  const prints = frames.map(({ image, mode, caption, night }, index) => {
    const scale = Math.min(aperture / image.width, 660 / image.height);
    const name = mode === caption ? mode : mode + " / " + caption;
    return {
      image,
      width: Math.round(image.width * scale),
      height: Math.round(image.height * scale),
      label: "0" + (index + 1) + "   " + name.toUpperCase(),
      light: night ? "NIGHT" : "DAY",
    };
  });
  const height = prints.reduce((h, frame) => h + frame.height + 70, 96);
  const pen = paper(width, height);
  pen.fillStyle = "black";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "white";
  const holes = Math.floor(height / 56);
  for (let i = 0; i < holes; i++) {
    const y = Math.round((i + 0.5) * height / holes) - 13;
    pen.fillRect(18, y, 34, 26);
    pen.fillRect(width - 52, y, 34, 26);
  }
  pen.font = "48px ChiKareGo2, monospace";
  pen.fillText("Finder Heights", margin, 62);
  pen.font = "bold 30px monospace";
  pen.textAlign = "right";
  pen.fillText("B/W   01-03", width - margin, 60);
  let y = 90;
  for (const frame of prints) {
    const x = Math.round((width - frame.width) / 2);
    pen.fillRect(x - 2, y - 2, frame.width + 4, frame.height + 4);
    pen.drawImage(frame.image, x, y, frame.width, frame.height);
    y += frame.height;
    pen.textAlign = "left";
    pen.fillText(frame.label, margin, y + 44, aperture - 130);
    pen.textAlign = "right";
    pen.fillText(frame.light, width - margin, y + 44);
    y += 70;
  }
  return pen.canvas;
}

export function saveStrip(strip: HTMLCanvasElement) {
  const link = document.createElement("a");
  link.href = strip.toDataURL("image/png");
  link.download = "Finder-Heights-Filmstrip.png";
  link.click();
}
