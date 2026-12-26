import type { createFilmReel } from "./world/films";

export function createProjection(wake: () => void) {
  let reel: ReturnType<typeof createFilmReel> | undefined;
  let closed = false;
  let showing = "";
  let start = 0;
  let changed = true;
  const slate = document.createElement("canvas");
  slate.width = 512;
  slate.height = 288;

  function message(text: string) {
    const c = slate.getContext("2d")!;
    c.fillStyle = "black";
    c.fillRect(0, 0, 512, 288);
    c.fillStyle = "white";
    c.textAlign = "center";
    c.font = "bold 20px monospace";
    c.fillText(text, 256, 150);
    changed = true;
  }

  message("PROJECT CINEMA");
  import("./world/films").then(({ createFilmReel }) => {
    if (closed) return;
    reel = createFilmReel(wake);
    wake();
  }).catch(() => {
    if (closed) return;
    message("Film unavailable. Open the project below.");
    wake();
  });

  return {
    get canvas() { return reel?.canvas ?? slate; },
    render(show: string, time: number) {
      if (show !== showing) {
        showing = show;
        start = time;
      }
      if (reel) return reel.render(show, time - start);
      const updated = changed;
      changed = false;
      return updated;
    },
    dispose() {
      closed = true;
      reel?.dispose();
    },
  };
}
