export function canUseMediaKey(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey ||
      event.altKey || event.shiftKey || document.hidden) return false;
  if (event.target instanceof Element && event.target.closest(
    'input, textarea, select, [contenteditable], [role="slider"], [role="menubar"]',
  )) return false;
  return !document.querySelector('button[aria-expanded="true"], [aria-modal="true"], dialog[open]');
}
