export function isPickerOpen(target: EventTarget | null): boolean {
  if (target instanceof HTMLOptionElement) return true;
  return target instanceof HTMLSelectElement &&
    Boolean(globalThis.CSS?.supports?.("selector(select:open)")) &&
    target.matches(":open");
}
