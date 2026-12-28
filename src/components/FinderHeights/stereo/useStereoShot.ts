import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { WorldHandle } from "../WorldCanvas";

export type StereoPrint = {
  views: readonly ImageData[];
  caption: string;
};

export function useStereoShot(
  camera: RefObject<WorldHandle | null>, enabled: boolean, caption: string,
  present: (photo: StereoPrint) => void, feedback: (error: string) => void,
) {
  const session = useRef<AbortController | null>(null);
  const [developing, setDeveloping] = useState(false);

  const cancel = useCallback(() => {
    if (!session.current) return;
    session.current.abort();
    session.current = null;
    setDeveloping(false);
  }, []);

  useLayoutEffect(() => {
    if (!enabled) return;
    const visibility = () => { if (document.hidden) cancel(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("popstate", cancel);
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("popstate", cancel);
    };
  }, [enabled, caption, cancel]);

  const snap = useCallback(() => {
    if (!enabled || document.hidden || !camera.current || session.current) return;
    const job = new AbortController();
    session.current = job;
    setDeveloping(true);
    feedback("");
    camera.current.stereo(job.signal).then(views => {
      if (!job.signal.aborted) present({ views, caption });
    }).catch(() => {
      if (!job.signal.aborted) feedback("Cannot take a stereo photo. Try again on the street.");
    }).finally(() => {
      if (session.current === job) {
        session.current = null;
        setDeveloping(false);
      }
    });
  }, [enabled, caption, camera, present, feedback]);

  return { developing, snap, cancel };
}
