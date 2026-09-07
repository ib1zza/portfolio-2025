/** Clears the exit-scene interaction lock from the live desktop. */
export const unlockExitDesktop = () => {
  const desktop = document.querySelector<HTMLElement>("[data-desktop]");
  if (!desktop) return;

  // inert blocks all clicks while still allowing the custom cursor to move.
  desktop.inert = false;
  desktop.removeAttribute("inert");
  desktop.style.removeProperty("visibility");
  desktop.removeAttribute("aria-hidden");
  document.body.classList.remove("exit-scene-active");
};
