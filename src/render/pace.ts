// Keeps the game smooth: lowers the inner resolution as soon as pictures start to come late and raises it only as far as it is known to hold.
const LATE = 21, MIN = 0.55;

export class Pace {
  /** Share of late frames lately, and frames since the last change with the time they took. */
  private late = 0;
  private since = 0;
  private sum = 0;
  /** The level that failed last, and until when it is not worth another try. */
  private top = 9;
  private until = 0;
  private wait = 20000;
  private drop: { from: number; ms: number; n: number } | null = null;
  private leave = 0;
  /** Until when a slow start may still be the reason for late frames. */
  private young = 0;
  constructor(public scale: number) {}

  /** A battle has just begun. Its first seconds are slow because everything is being prepared, which says nothing about the picture. */
  fresh(t: number): void { this.leave = Math.max(this.leave, t + 3500); this.young = t + 16000; this.reset(); }

  /** A frame took `ms`, the clock says `t`. True when the resolution should change. */
  frame(ms: number, t: number): boolean {
    if (ms > 250 || t < this.leave) return false;
    this.since++;
    this.sum += ms;
    this.late += ((ms > LATE ? 1 : 0) - this.late) * 0.035;
    if (this.late > 0.2 && this.since > 26) {
      // After a long calm this is a new story.
      const now = this.sum / this.since, d = this.since > 600 ? null : this.drop;
      if (d && d.n > 2 && now > d.ms * 0.93) {
        // Three steps down and no faster: the device saves power, or the picture is not the cause. Keep it sharp.
        this.scale = d.from;
        this.drop = null;
        this.leave = t + 240000;
      } else if (this.scale <= MIN) return false;
      else {
        this.drop = d ? { from: d.from, ms: Math.max(d.ms, now), n: d.n + 1 } : { from: this.scale, ms: now, n: 1 };
        this.top = this.scale;
        if (t < this.young) this.until = t + 5000; else { this.until = t + this.wait; this.wait = Math.min(240000, this.wait * 2); }
        this.scale = Math.max(MIN, this.scale - (this.late > 0.5 ? 0.15 : 0.1));
      }
      return this.reset();
    }
    // One late frame in twenty is the work of the processor, not of the picture.
    if (this.late < 0.055 && this.since > 420 && this.scale < 1) {
      const n = Math.min(1, this.scale + (this.scale < 0.8 ? 0.1 : 0.05));
      if (n > this.top - 0.001 && t < this.until) return false;
      this.scale = n;
      this.drop = null;
      return this.reset();
    }
    return false;
  }
  private reset(): true { this.since = this.sum = this.late = 0; return true; }
}
