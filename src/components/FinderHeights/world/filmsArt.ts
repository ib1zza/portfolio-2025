export const ink = "#000";
export const paper = "#fff";
export const tau = Math.PI * 2;

export function ease(t: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function filmArt(c: CanvasRenderingContext2D) {
  c.lineJoin = "round";
  function rect(color: string, x: number, y: number, w: number, h: number, radius = 0) {
    c.fillStyle = color;
    if (!radius) return c.fillRect(x, y, w, h);
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fill();
  }
  function disc(color: string, x: number, y: number, r: number) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function path(color: string, d: string, width = 0) {
    const shape = new Path2D(d);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(shape);
    } else {
      c.fillStyle = color;
      c.fill(shape);
    }
  }
  function sparkle(x: number, y: number, r: number, color = paper) {
    c.save();
    c.translate(x, y);
    c.scale(r / 12, r / 12);
    path(color, "M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12");
    c.restore();
  }
  function sky(t: number) {
    rect(ink, 0, 0, 512, 288);
    for (let i = 0; i < 53; i++) {
      const x = (137 * i + 21) % 512;
      const y = (73 * i + 59) % 235;
      if (i % 7 === 0) sparkle(x, y, 7 + 4 * Math.cos(t * tau * 3 + i));
      else rect(paper, x, y, 2, 2);
    }
  }
  return { c, rect, disc, path, sparkle, sky };
}

export type Scene = (
  art: ReturnType<typeof filmArt>,
  t: number,
  image?: HTMLCanvasElement,
) => void;
