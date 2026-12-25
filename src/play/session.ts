// One running match: feeds commands into the world at a steady 20 ticks per second.
import { TPS } from '../sim/defs.js';
import { Cmd, Player, World } from '../sim/world.js';

export interface Turn { p: number; c: Cmd }
/** Where commands come from: this device only, or this device and a partner. */
export interface Source {
  readonly solo: boolean;
  /** Commands for the next tick, or null while the partner's are missing. */
  take(w: World): Turn[] | null;
  push(c: Cmd): void;
  /** After every executed tick. */
  done(w: World): void;
  /** Small speed correction that keeps two computers in step. */
  readonly rate: number;
}
export class Solo implements Source {
  readonly solo = true;
  readonly rate = 1;
  private q: Turn[] = [];
  constructor(readonly me: number) {}
  take(): Turn[] { const q = this.q; this.q = []; return q; }
  push(c: Cmd): void { this.q.push({ p: this.me, c }); }
  done(): void { /* nothing to report */ }
}

/** Army and base value of every player over time, for the closing chart. */
export interface Sample { t: number; v: number[]; m: number[] }

export class Session {
  paused = false;
  speed = 1;
  /** Position between the last two ticks, 0..1. */
  alpha = 1;
  /** Seconds spent waiting for the partner. */
  wait = 0;
  hist: Sample[] = [];
  private acc = 0;
  readonly hooks: ((w: World) => void)[] = [];
  constructor(public w: World, readonly me: number, public src: Source) {}
  get p(): Player { return this.w.players[this.me]; }
  get team(): number { return this.p.team; }
  get over(): boolean { return this.w.winner >= 0; }

  send(c: Cmd): void { this.src.push(c); }

  update(dt: number): void {
    if (this.paused && this.src.solo) { this.alpha = Math.min(1, this.acc); return; }
    this.acc += dt * TPS * (this.src.solo ? this.speed : this.src.rate);
    // A slow device plays slower instead of freezing.
    const most = Math.ceil(3 * this.speed) + 2;
    let n = 0;
    while (this.acc >= 1) {
      const c = this.src.take(this.w);
      if (!c) { this.wait += dt; this.acc = 1; break; }
      this.wait = 0;
      this.w.step(c);
      this.acc -= 1;
      if (this.w.tick % (TPS * 10) === 1) this.sample();
      this.src.done(this.w);
      for (const f of this.hooks) f(this.w);
      if (++n >= most) { this.acc = Math.min(this.acc, 1); break; }
    }
    this.alpha = Math.min(1, this.acc);
  }

  /** Carry out what was just ordered although the game is paused. One tick passes. */
  nudge(): void {
    if (!this.src.solo || !this.paused) return;
    const c = this.src.take(this.w);
    if (!c) return;
    this.w.step(c);
    this.src.done(this.w);
    for (const f of this.hooks) f(this.w);
  }

  private sample(): void {
    const w = this.w, v = w.players.map(() => 0);
    for (const e of w.ents) v[e.owner] += e.def.cost * (e.def.b ? e.build : 1);
    this.hist.push({ t: w.tick / TPS, v: v.map(Math.round), m: w.players.map(p => Math.round(p.st.metal)) });
    // Keep the series short: drop every other point of a long match.
    if (this.hist.length > 240) this.hist = this.hist.filter((_, i) => i % 2 === 0);
  }
}
