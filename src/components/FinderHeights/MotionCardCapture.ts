import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { View } from "./camera";
import type { MotionCard, RecordMotion } from "./filmstrip/motionRecorder";

type Capture = { progress: number } | { caption: string; card: MotionCard };

export function useMotionCard(
  enabled: boolean,
  mode: View["ride"] | NonNullable<View["show"]>,
  record: RecordMotion,
  onError: (message: string) => void,
) {
  const [capture, setCapture] = useState<Capture>();
  const session = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    session.current?.abort();
    session.current = null;
    setCapture(undefined);
  }, []);
  const interrupt = useCallback(() => {
    if (session.current) cancel();
  }, [cancel]);

  useLayoutEffect(interrupt, [record, interrupt]);

  useLayoutEffect(() => {
    // The title and stop can change as a tram passes stations during one take.
    cancel();
    if (!enabled) return;
    const hide = () => { if (document.hidden) interrupt(); };
    window.addEventListener("blur", interrupt);
    window.addEventListener("pagehide", cancel);
    window.addEventListener("popstate", cancel, true);
    document.addEventListener("visibilitychange", hide);
    return () => {
      session.current?.abort();
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("pagehide", cancel);
      window.removeEventListener("popstate", cancel, true);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [enabled, mode, cancel, interrupt]);

  const hasPreview = capture !== undefined && "card" in capture;
  const start = useCallback(async (caption: string) => {
    if (!enabled || hasPreview || document.hidden || session.current) return;
    const take = new AbortController();
    session.current = take;
    setCapture({ progress: 0 });
    try {
      const card = await record(caption, take.signal, (progress) => {
        if (session.current === take && !take.signal.aborted) setCapture({ progress });
      });
      if (take.signal.aborted) return;
      session.current = null;
      setCapture({ caption, card });
    } catch (error) {
      if (take.signal.aborted) return;
      cancel();
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        onError("Couldn’t record this view. Try recording again.");
      }
    }
  }, [enabled, hasPreview, record, cancel, onError]);

  return { capture, start, cancel };
}
