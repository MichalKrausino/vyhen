// Vision per team. High ground hides from units below, radars and aircraft see over it.
import { Nav, TPS } from './defs.js';
import type { Ent, World } from './world.js';

const SPAN: number[][] = [];
for (let r = 0; r <= 40; r++) {
  const a: number[] = [];
  for (let y = -r; y <= r; y++) {
    let x = 0;
    while ((x + 1) * (x + 1) + y * y <= r * r + r * 0.6) x++;
    a.push(x);
  }
  SPAN.push(a);
}

/** Can it hide at all? Some always, others only when they stand still on the ground and have learned to dig in. */
const sly = (w: World, e: Ent): boolean => e.def.stealth > 0 || (w.players[e.owner].m.hide && !e.def.b && e.def.nav !== Nav.Air && !e.def.giant && e.spd < 0.05 && w.tick - e.born > 5 * TPS);

/** Mines and submarines: seen only from close by, by scouts and radars, or for a moment after they fire or get hit. */
function found(w: World, e: Ent, team: number, spies: readonly Ent[]): boolean {
  if (w.tick - e.hit < 40 || (e.wp[0] && w.tick - e.wp[0].last < 50)) return true;
  for (const o of spies) if (o.team === team && (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y) < o.def.sniff * o.def.sniff) return true;
  const r = e.def.stealth || 2.6;
  for (const o of w.around(e.x, e.y, r + 2)) if (o.team === team && !o.dead && o.build >= 1 && w.edge(o, e.x, e.y) < r) return true;
  return false;
}

export class Fog {
  readonly vis: Uint8Array[] = [];
  readonly exp: Uint8Array[] = [];
  /** Bumped whenever a team's picture changes. */
  readonly ver: number[] = [];
  constructor(readonly w: number, readonly h: number, teams: number, readonly on: boolean) {
    for (let i = 0; i < teams; i++) {
      this.vis.push(new Uint8Array(w * h).fill(on ? 0 : 1));
      this.exp.push(new Uint8Array(w * h).fill(on ? 0 : 1));
      this.ver.push(1);
    }
  }

  stamp(w: World, team: number, x: number, y: number, r: number, lvl: number): void {
    const vis = this.vis[team], exp = this.exp[team], L = w.nav.lvl, W = this.w, H = this.h;
    const cx = Math.floor(x), cy = Math.floor(y), R = Math.min(40, Math.round(r)), sp = SPAN[R];
    for (let j = -R; j <= R; j++) {
      const Y = cy + j;
      if (Y < 0 || Y >= H) continue;
      const s = sp[j + R], x0 = Math.max(0, cx - s), x1 = Math.min(W - 1, cx + s);
      for (let i = Y * W + x0, e = Y * W + x1; i <= e; i++) if (L[i] <= lvl || (j >= -1 && j <= 1 && i - Y * W - cx <= 1 && i - Y * W - cx >= -1)) { vis[i] = 1; exp[i] = 1; }
    }
  }

  update(w: World, tick: number): void {
    if (!this.on) {
      const spies = w.ents.filter(o => o.def.sniff && !o.dead && o.build >= 1);
      for (const e of w.ents) if (!sly(w, e)) { e.seen = 255; e.known = 255; }
      for (let t = tick % 4; t < this.vis.length; t += 4) if (w.players.some(p => p.team === t)) {
        for (const e of w.ents) if (sly(w, e)) { if (e.team === t || found(w, e, t, spies)) e.seen |= 1 << t; else e.seen &= ~(1 << t); }
      }
      return;
    }
    const slot = tick % 4;
    for (let t = slot; t < this.vis.length; t += 4) {
      if (!w.players.some(p => p.team === t)) continue;
      const vis = this.vis[t], bit = 1 << t, W = this.w, spies = w.ents.filter(o => o.team === t && o.def.sniff && !o.dead && o.build >= 1);
      vis.fill(0);
      for (const e of w.ents) {
        if (e.team !== t || e.dead) continue;
        const c = Math.floor(e.y) * W + Math.floor(e.x), high = e.def.eye || e.def.nav === Nav.Air;
        this.stamp(w, t, e.x, e.y, e.build < 1 ? 3 : e.def.vision * (e.def.b ? 1 : w.players[e.owner].m.eye) * w.sight, high ? 9 : w.nav.lvl[c]);
      }
      for (const z of w.zones) if (z.team === t && (z.k === 'druzice' || z.k === 'palba' || z.k === 'nalet' || z.k === 'emp')) this.stamp(w, t, z.x, z.y, z.r + (z.k === 'druzice' ? 0 : 2), 9);
      if (w.life) for (const l of w.life.labs) if (l.team === t) this.stamp(w, t, l.x, l.y, 9, 9);
      this.ver[t]++;
      for (const e of w.ents) {
        if (e.team === t) { e.seen |= bit; continue; }
        let v = vis[Math.floor(e.y) * W + Math.floor(e.x)];
        if (!v && e.def.b && e.def.w > 1) v = vis[e.by * W + e.bx] | vis[e.by * W + e.bx + e.def.w - 1] | vis[(e.by + e.def.h - 1) * W + e.bx] | vis[(e.by + e.def.h - 1) * W + e.bx + e.def.w - 1];
        if (v && sly(w, e) && !found(w, e, t, spies)) v = 0;
        if (v) { e.seen |= bit; e.known |= bit; } else e.seen &= ~bit;
      }
    }
  }
}
