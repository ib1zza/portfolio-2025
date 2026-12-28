import { studioApps } from "../../../store/fileSystem/studioApps";
import { appPath } from "../../../utils/appPath";
import type { Motor, WalkPose } from "./contracts";

const returnKey = "finder-heights-return";

type Checkpoint = { stop: number; position: WalkPose };

export function rememberDoor(motor: Motor) {
  if (motor.riding) return;
  const checkpoint: Checkpoint = { stop: motor.stop, position: motor.save() };
  history.replaceState({ ...history.state, finderWalk: checkpoint }, "");
  try {
    sessionStorage.setItem(returnKey, JSON.stringify(checkpoint));
  } catch {
    // Browser Back can still restore this history entry.
  }
}

export function readDoor(stop: number, arrival = false): WalkPose | undefined {
  let checkpoint: Checkpoint | undefined = history.state?.finderWalk;
  if (arrival && !checkpoint && document.referrer) {
    const source = new URL(document.referrer);
    if (source.origin === location.origin && studioApps.some((app) => appPath(app.app) === source.pathname)) {
      try {
        checkpoint = JSON.parse(sessionStorage.getItem(returnKey) ?? "null");
        sessionStorage.removeItem(returnKey);
      } catch {
        return;
      }
    }
  }
  if (checkpoint?.stop === stop) return checkpoint.position;
}
