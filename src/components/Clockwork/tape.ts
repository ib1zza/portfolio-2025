import type { Machine } from "./machine";

function capture(m: Machine) {
  return {
    balls: m.balls.map((b) => ({ ...b })),
    trails: m.balls.map((b) => m.tracks.get(b)!.slice()),
    wheels: m.wheels.map((w) => ({ ...w })),
    rails: m.rails.slice(),
    time: m.time,
    gravity: m.gravity,
    rotate: m.rotate,
  };
}

export class Tape {
  static readonly capacity = 8 * 30;
  frames: ReturnType<typeof capture>[] = [];
  cursor = 0;
  saveEdits(m: Machine) {
    this.frames[this.cursor] = capture(m);
  }
  record(m: Machine) {
    this.frames.splice(this.cursor + 1);
    this.frames.push(capture(m));
    if (this.frames.length > Tape.capacity + 1) this.frames.shift();
    this.cursor = this.frames.length - 1;
  }
  seek(m: Machine, index: number) {
    this.saveEdits(m);
    this.restore(m, index);
  }
  advanceLoop(m: Machine) {
    this.restore(m, (this.cursor + 1) % this.frames.length);
  }
  private restore(m: Machine, index: number) {
    this.cursor = Math.max(0, Math.min(index, this.frames.length - 1));
    const { trails, ...frame } = this.frames[this.cursor];
    Object.assign(m, {
      ...frame,
      balls: frame.balls.map((b) => ({ ...b })),
      wheels: frame.wheels.map((w) => ({ ...w })),
      rails: frame.rails.slice(),
      preview: null,
      magnet: null,
      selected: -1,
    });
    m.tracks.clear();
    m.balls.forEach((b, i) => m.tracks.set(b, trails[i].slice()));
  }
}
