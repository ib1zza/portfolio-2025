export function canvasRect(
  canvas: HTMLCanvasElement,
  left: number, top: number, right: number, bottom: number,
) {
  const bounds = canvas.getBoundingClientRect();
  const x = Math.round(bounds.left + Math.max(0, left) * bounds.width);
  const y = Math.round(bounds.top + Math.max(0, top) * bounds.height);
  const w = Math.round(bounds.left + Math.min(1, right) * bounds.width) - x;
  const h = Math.round(bounds.top + Math.min(1, bottom) * bounds.height) - y;
  return w > 0 && h > 0 ? new DOMRect(x, y, w, h) : null;
}
