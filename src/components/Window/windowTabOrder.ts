const controls = [
  "button", "input", "select", "textarea", "a[href]", "summary", "iframe",
  "[tabindex]", "[contenteditable]", "[data-window-scroll]", "[data-scroll-container]",
].join(",");

// Keep exposed controls clickable, including on the click that brings the window forward.
export function suspendWindowTabOrder(root: HTMLElement) {
  const previous = new WeakMap<Element, string | null>();

  function suspend(control: Element) {
    const index = control.getAttribute("tabindex");
    if (index === "-1") return;
    previous.set(control, index);
    control.setAttribute("tabindex", "-1");
  }

  root.querySelectorAll(controls).forEach(suspend);

  // An app can finish loading or change its controls while another window is in front.
  const observer = new MutationObserver((changes) => {
    const updated = new Set<Element>();
    for (const change of changes) {
      if (change.type === "attributes" && change.target instanceof Element) {
        previous.delete(change.target);
        updated.add(change.target);
      }
      for (const node of change.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(controls)) updated.add(node);
        node.querySelectorAll(controls).forEach((control) => updated.add(control));
      }
    }
    updated.forEach(suspend);
    observer.takeRecords(); // Ignore our own tabindex writes.
  });
  observer.observe(root, { subtree: true, childList: true, attributeFilter: ["tabindex"] });

  return () => {
    observer.disconnect();
    root.querySelectorAll('[tabindex="-1"]').forEach((control) => {
      const index = previous.get(control);
      if (index === null) control.removeAttribute("tabindex");
      else if (index !== undefined) control.setAttribute("tabindex", index);
    });
  };
}
