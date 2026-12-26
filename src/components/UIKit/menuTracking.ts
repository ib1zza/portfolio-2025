import type { PointerEvent } from "react";

function release({ currentTarget }: PointerEvent<HTMLButtonElement>) {
  delete currentTarget.dataset.tracking;
}

export const menuTracking = {
  onPointerEnter({ currentTarget, buttons, pointerType }: PointerEvent<HTMLButtonElement>) {
    if (pointerType === "mouse" && buttons === 1 && !currentTarget.disabled) {
      currentTarget.dataset.tracking = "";
    }
  },
  onPointerUpCapture: release,
  onPointerLeave: release,
  onPointerCancel: release,
};
