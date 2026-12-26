// What comes down when a conqueror calls to orbit: landing modules, machines on braking engines, a salvo, a crate of metal.
// And headquarters that rise from the ashes, and works in a fever.
import { AIDS } from '../sim/aids.js';
import { DEFS, Proj, TPS } from '../sim/defs.js';
import type { Zone } from '../sim/doctrine.js';
import type { Ev } from '../sim/world.js';
import { KITS } from './kit.js';
import { COLORS, lin } from './looks.js';
import { M } from './mesh.js';
import type { Scene } from './scene.js';
import type { C3 } from './shine.js';

const R = Math.random, TAU = Math.PI * 2, rr = (a: number, b: number): number => a + (b - a) * R();
const FIRE: C3 = [2.6, 0.9, 0.18], GOLD: C3 = [2.6, 1.7, 0.5], RED: C3 = [1.5, 0.16, 0.05], AMBER: C3 = [1.9, 1.05, 0.25];
const KEYS = Object.keys(AIDS);

/** A landing module: scorched shield below, eight walls, fins that steered it down. */
KITS.modul = k => {
  k.body(m => {
    m.mat(M.char).cyl(0, 0.02, 0, 0.6, 0.18, { seg: 16, r2: 0.8, b: 0.03 });
    m.mat(M.steel).cyl(0, 0.2, 0, 0.8, 0.07, { seg: 16, b: 0.02 });
    m.mat(M.light).cyl(0, 0.27, 0, 0.72, 0.6, { seg: 8, r2: 0.6, b: 0.04 });
    m.mat(M.paint).cyl(0, 0.87, 0, 0.61, 0.32, { seg: 8, r2: 0.4, b: 0.04 });
    m.mat(M.dark).cyl(0, 1.19, 0, 0.3, 0.14, { seg: 8, r2: 0.2, b: 0.02 });
    m.push().yaw(Math.PI / 8);
    m.ring(4, () => { m.mat(M.hazard).box(0.67, 0.34, 0, 0.05, 0.4, 0.3, { b: 0.015, sx: -0.05 }); m.fine(() => m.mat(M.dark).box(0.71, 0.4, 0, 0.03, 0.26, 0.05, { b: 0.01 })); });
    m.yaw(Math.PI / 4);
    m.ring(4, () => { m.mat(M.gun).box(0.72, 0.98, 0, 0.42, 0.05, 0.3, { b: 0.015 }); m.mat(M.steel).box(0.5, 0.9, 0, 0.16, 0.2, 0.06, { b: 0.015 }); m.fine(() => m.mat(M.red).dome(0.9, 1.02, 0, 0.035, { seg: 6 })); });
    m.pop();
  });
};
/** The same one with its walls down: ramps for whatever has just driven out. */
KITS.modulotevreny = k => {
  k.body(m => {
    m.mat(M.char).cyl(0, -0.02, 0, 0.76, 0.12, { seg: 16, r2: 0.8, b: 0.03 });
    m.mat(M.steel).cyl(0, 0.1, 0, 0.76, 0.06, { seg: 16, b: 0.02 });
    m.mat(M.lamp).cyl(0, 0.155, 0, 0.3, 0.02, { seg: 12, b: 0 });
    m.push().yaw(Math.PI / 4);
    m.ring(4, () => { m.push().move(0.72, 0.12, 0).pitch(-0.16); m.mat(M.light).box(0.42, 0, 0, 0.84, 0.07, 0.74, { b: 0.02, tz: 0.8 }); m.mat(M.hazard).box(0.76, 0.04, 0, 0.1, 0.045, 0.56, { b: 0.01 }); m.fine(() => m.mat(M.dark).both(s => m.box(0.4, 0.05, s * 0.2, 0.6, 0.03, 0.05, { b: 0.01 }))); m.pop(); });
    m.yaw(Math.PI / 4);
    m.ring(4, i => m.mat(i % 2 ? M.paint : M.steel).limb([[0.62, 0.12, 0], [0.66, 0.62, 0], [0.42, 0.98, 0]], [0.05, 0.045, 0.02], { seg: 5 }));
    m.pop();
  });
};

export class Orbit {
  /** Modules that stay on the ground for a while. */
  private down: { x: number; z: number; a: number; team: number; t: number }[] = [];
  private live = new Set<Zone>();
  private struck = new WeakSet<Zone>();
  constructor(readonly s: Scene) {}
  reset(): void { this.down.length = 0; this.live.clear(); }

  private wave(x: number, z: number, r: number, c: C3, k = 1, life = 0.5, from = 0.4): void { const q = this.s.r; q.emit(4, x, q.sample(x, z) + 0.16, z, 0, 0, 0, life, from, r * 1.06, c[0] * k, c[1] * k, c[2] * k, 0); }
  private flame(x: number, h: number, z: number, k: number): void {
    const { r, fx } = this.s;
    r.emit(2, x, h - 0.1, z, 0, 0, 0, 0.05, 0.95 * k, 0.6 * k, 1.8, 0.9, 0.3);
    for (let i = 0; i < 3; i++) r.emit(1, x + rr(-0.2, 0.2) * k, h - 0.1, z + rr(-0.2, 0.2) * k, rr(-0.8, 0.8), rr(-9, -5), rr(-0.8, 0.8), rr(0.14, 0.3), 0.42 * k, 0.16, 1, 1, 1, 0.4, 0);
    if (R() < 0.4) fx.lamp(x, h, z, 7 * k, FIRE, 1, 0.07);
  }
  /** Fire and smoke that hang in the sky behind it. */
  private tail(x: number, h: number, z: number, k: number): void {
    const { r } = this.s;
    r.emit(1, x + rr(-0.2, 0.2), h + 0.9 * k, z + rr(-0.2, 0.2), rr(-0.4, 0.4), rr(1, 4), rr(-0.4, 0.4), rr(0.25, 0.5), 0.75 * k, 0.3, 1, 1, 1, 0.6, 0);
    if (R() < 0.6) r.emit(0, x, h + 1.3 * k, z, rr(-0.3, 0.3), rr(0.5, 1.5), rr(-0.3, 0.3), rr(1, 1.8), 0.5 * k, 1.5 * k, 0.2, 0.18, 0.17, 0.6, -0.1, 0.4);
  }

  zone(q: Zone, el: number, left: number, dt: number, mine: boolean): void {
    const { s } = this, { r, fx, w } = s, x = q.x, z = q.y, h = r.sample(x, z), team = w.players[q.owner].color, tone = lin(COLORS[team].hex, 1.9) as C3, sky = Math.min(40, 6 + s.cam.dist * 0.5);
    if (q.k === 'vysadek') {
      this.live.add(q);
      const c = mine ? tone : RED, all = q.t0 / TPS, k = Math.min(1, el / all);
      r.disc(x, z, q.r, 6, c[0], c[1], c[2], 0.9, 0.1, 0.1, 0, k); r.disc(x, z, q.r * 0.5, 4, c[0], c[1], c[2], 0.8, 0.1, 0.12, s.time * 1.4);
      const d = q.a > 0 ? DEFS[q.a - 1] : null, n = d ? 1 : 3;
      for (let i = 0; i < n; i++) {
        // Fast at first, then the engines bite.
        const f = Math.max(0, Math.min(1, (left - i * 0.09) / (all * 0.86))), b = i * TAU / 3 + 0.5, X = x + (d ? 0 : Math.cos(b) * 1.75), Z = z + (d ? 0 : Math.sin(b) * 1.75), H = r.sample(X, Z) + sky * Math.pow(f, 1.5), big = d ? 0.7 + d.r * 0.5 : 1;
        if (d) s.still(d.key, team, X, H, Z, Math.atan2(w.map.h / 2 - z, w.map.w / 2 - x), Math.min(0.75, f * 1.6)); else s.still('modul', team, X, H, Z, b + f * 2.4, Math.min(0.8, f * 1.5));
        if (f > 0.02) { this.tail(X, H + (d ? d.tall * 0.6 : 0.6), Z, big); if (f < 0.5) this.flame(X, H, Z, big); }
        if (f > 0 && f < 0.24) { const g = fx.dustC, v = 5 * (1 - f * 3), a = R() * TAU; r.emit(5, X + Math.cos(a) * 0.5, r.sample(X, Z) + 0.12, Z + Math.sin(a) * 0.5, Math.cos(a) * v, 0.3, Math.sin(a) * v, rr(0.6, 1.1), 0.5, 1.5, g[0], g[1], g[2], 1.6, 0, 0.2); }
      }
    } else if (q.k === 'zasilka') {
      this.live.add(q);
      const f = Math.min(1, left / (q.t0 / TPS)), H = h + Math.min(24, sky) * f, y = q.x * 3 + s.time * 0.3;
      r.disc(x, z, 1.6, 4, AMBER[0], AMBER[1], AMBER[2], 1, 0.1, 0.12); r.disc(x, z, 1.1, 2, AMBER[0], AMBER[1], AMBER[2], 0.75, 0.09, 0.1);
      s.still('bedna', team, x, H, z, y); s.still('padak', team, x, H, z, y);
    } else if (q.k === 'salva') {
      // It is under way for 12 ticks from tick 26 on.
      if (el * TPS >= 38 && !this.struck.has(q)) { this.struck.add(q); this.hit(x, z, q.r); }
      const k = Math.min(1, el / 1.3), c = RED, on = k < 1;
      r.disc(x, z, q.r, 6, c[0], c[1], c[2], 0.95, 0.12, 0.12, 0, k);
      r.disc(x, z, q.r * (1.5 - 0.5 * k), 0, c[0], c[1], c[2], 0.5 + 0.4 * k, 0.1, 0.12); r.disc(x, z, q.r * 0.55, 4, c[0], c[1], c[2], 0.95, 0.12, 0.13, -s.time * 1.8); r.disc(x, z, q.r * 1.3, 1, c[0], c[1], c[2], 0.35 + 0.4 * k, 0, 0.08);
      // Three beams from the sky close in on one point.
      if (on) for (let i = 0; i < 3; i++) { const b = i * TAU / 3 + s.time * 0.9, d = q.r * 1.6 * (1 - k), X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d, g = r.sample(X, Z); fx.ray(X, g + 0.1, Z, X + 5, g + 60, Z - 9, [2.6, 0.24, 0.1], 0.045 + 0.05 * k, 0.05); r.emit(2, X, g + 0.2, Z, 0, 0, 0, 0.05, 0.7, 0.4, 3, 0.5, 0.2); }
      for (const o of w.shots) {
        if (o.k !== Proj.Bomb || o.src || o.dead || Math.hypot(o.tx - x, o.ty - z) > q.r + 1) continue;
        const g = o.dmg > 600 ? 1.7 : 1;
        r.emit(2, o.x, o.z, o.y, 0, 0, 0, 0.07, 2.4 * g, 1.6 * g, 3.4, 1.5, 0.45);
        for (let i = 0; i < 2; i++) r.emit(1, o.x + rr(-0.2, 0.2), o.z + rr(0, 0.8), o.y + rr(-0.2, 0.2), rr(-0.4, 0.4), rr(3, 9), rr(-0.4, 0.4), rr(0.2, 0.45), 0.6 * g, 0.2, 1, 1, 1, 0.5, 0);
        if (R() < 0.35) fx.lamp(o.x, o.z, o.y, 9 * g, FIRE, 1.2, 0.06);
      }
    }
  }

  /** It has touched the ground. */
  private land(q: Zone): void {
    const { r, fx, w } = this.s, x = q.x, z = q.y, h = r.sample(x, z);
    if (q.k === 'zasilka') { fx.dust(x, z, 1.3, 9); this.wave(x, z, 3, GOLD, 0.7, 0.5); fx.sparks(x, h + 0.5, z, 22, 5, [2.8, 2, 0.6]); return; }
    const d = q.a > 0 ? DEFS[q.a - 1] : null;
    fx.dust(x, z, 2.2, 16); fx.bump(x, z, d?.giant ? 1.1 : 0.6); this.wave(x, z, q.r * 1.5, GOLD, 0.7, 0.5); r.splat(x, z, q.r * 0.8, R() * 6, 0.45, 0.5, 0);
    for (let i = 0; i < 6; i++) fx.chunk(x + rr(-1.5, 1.5), h, z + rr(-1.5, 1.5), 1.1, 0.3);
    if (!d) for (let i = 0; i < 3; i++) { const b = i * TAU / 3 + 0.5; this.down.push({ x: x + Math.cos(b) * 1.75, z: z + Math.sin(b) * 1.75, a: b, team: w.players[q.owner].color, t: 9 }); }
  }

  /** The heavy shell in the middle of a salvo. */
  private hit(x: number, z: number, rad: number): void {
    const { r, fx } = this.s, h = r.sample(x, z);
    fx.white = Math.max(fx.white, 0.14); fx.bump(x, z, 1);
    fx.ray(x, h, z, x + 3, h + 42, z - 5, [3, 1.7, 0.6], 0.9, 0.55); fx.ray(x, h, z, x + 3, h + 42, z - 5, [3.4, 3, 2.2], 0.28, 0.4);
    this.wave(x, z, rad * 1.7, GOLD, 0.95, 0.55); this.wave(x, z, rad * 1.2, FIRE, 0.8, 0.4);
    for (let i = 0; i < 46; i++) { const a = R() * TAU, d = rr(0.2, 1.6); r.emit(1, x + Math.cos(a) * d, h + rr(0, 0.8), z + Math.sin(a) * d, Math.cos(a) * rr(0.5, 3), rr(5, 13), Math.sin(a) * rr(0.5, 3), rr(0.35, 0.9), 0.85, 0.3, 0.7, 0.7, 0.7, 0.7, 3); }
    for (let i = 0; i < 14; i++) { const a = R() * TAU, d = rr(0.3, 1.8); r.emit(0, x + Math.cos(a) * d, h + 0.5, z + Math.sin(a) * d, Math.cos(a) * 0.8, rr(2.5, 6), Math.sin(a) * 0.8, rr(1.6, 3), 1, 3, 0.09, 0.08, 0.075, 0.8, -0.1, 0.8); }
    for (let i = 0; i < 9; i++) fx.chunk(x + rr(-1, 1), h, z + rr(-1, 1), 1.9, 1);
    fx.lamp(x, h + 3, z, rad * 3.2, [2.6, 1.2, 0.36], 1.9, 0.6);
  }

  /** The moment support is called. `a` its number in the list; with `b` a machine comes by itself. */
  call(e: Ev, seen: boolean): void {
    const { s } = this, { r, fx, w } = s, x = e.x, z = e.y, h = r.sample(x, z), k = KEYS[e.a], tone = s.hue(e.o);
    if (k === 'horecka') {
      // Fire runs from the headquarters through everything that works.
      for (const o of w.ents) {
        if (o.owner !== e.o || !o.def.b || o.def.wall || o.dead) continue;
        const d = Math.hypot(o.x - x, o.y - z);
        if (!fx.near(o.x, o.y, 4)) continue;
        fx.at(Math.min(1.2, d * 0.03), () => { if (o.dead) return; const g = r.sample(o.x, o.y); fx.sparks(o.x, g + o.def.tall * 0.7, o.y, 14, 4.5, [3, 1.5, 0.35]); fx.lamp(o.x, g + 1.4, o.y, o.def.w * 2.2, FIRE, 1.6, 0.5); this.wave(o.x, o.y, o.def.w * 0.9, GOLD, 0.6, 0.45); });
      }
      if (seen) { this.wave(x, z, 14, FIRE, 0.6, 1.1); this.wave(x, z, 9, GOLD, 0.7, 0.8); }
      return;
    }
    if (!seen || !fx.near(x, z, e.x2 + 6)) return;
    if (k === 'salva') { fx.lamp(x, h + 1, z, 8, [2.6, 0.3, 0.1], 1.4, 0.5); return; }
    fx.ray(x, h, z, x, h + 34, z, tone, k === 'vysadek' ? 0.16 : 0.3, 0.7); this.wave(x, z, e.x2, tone, 0.7, 0.5); fx.lamp(x, h + 1.5, z, 8, tone, 1.2, 0.5);
  }

  /** Headquarters come back from the ashes under a dome. */
  phoenix(e: Ev): void {
    const { s } = this, { r, fx } = s, x = e.x, z = e.y, h = r.sample(x, z), tone = s.hue(e.o);
    fx.white = Math.max(fx.white, 0.55); fx.bump(x, z, 1.3);
    fx.ray(x, h, z, x, h + 46, z, [2.2, 0.9, 0.2], 1.5, 1.7); fx.ray(x, h, z, x, h + 46, z, [3, 2.4, 1.4], 0.5, 1.2);
    for (let i = 0; i < 5; i++) fx.at(i * 0.14, () => this.wave(x, z, 7 + i * 3, i % 2 ? tone : FIRE, 0.95 - i * 0.12, 0.8));
    for (let i = 0; i < 120; i++) { const a = R() * TAU, d = rr(0.4, 3.6); r.emit(i % 3 ? 1 : 6, x + Math.cos(a) * d, h + rr(0, 1), z + Math.sin(a) * d, Math.cos(a + 1.4) * 2.2, rr(3, 9), Math.sin(a + 1.4) * 2.2, rr(0.6, 1.6), i % 3 ? 0.7 : 0.09, i % 3 ? 0.2 : 0.03, i % 3 ? 1 : 3, i % 3 ? 1 : 1.3, i % 3 ? 1 : 0.3, 0.5, 0); }
    fx.lamp(x, h + 4, z, 26, [3, 1.5, 0.5], 4, 1.8); fx.dust(x, z, 3.4, 22); r.splat(x, z, 4.4, R() * 6, 0.8, 1, 0);
  }

  frame(dt: number, T: number, inside: (x: number, z: number, m: number) => boolean): void {
    const { s } = this, { w, r, fx } = s;
    for (const q of this.live) if (q.t <= 0 || !w.zones.includes(q)) { this.live.delete(q); this.land(q); }
    for (const q of this.down) {
      q.t -= dt;
      if (!inside(q.x, q.z, 3) || !s.lit(T, q.x, q.z)) continue;
      const h = r.sample(q.x, q.z) - Math.max(0, 1 - q.t / 1.4) * 0.5;
      s.still('modulotevreny', q.team, q.x, h, q.z, q.a, Math.max(0, (q.t - 5) / 4) * 0.5);
      if (q.t > 4 && R() < dt * 6) r.emit(0, q.x + rr(-0.4, 0.4), h + 0.3, q.z + rr(-0.4, 0.4), 0, 0.8, 0, 1.8, 0.25, 1, 0.3, 0.29, 0.28, 0.4, 0, 0.8);
    }
    this.down = this.down.filter(q => q.t > 0);
    // In a fever chimneys burn and sparks fly from everything that is being made.
    for (const p of w.players) if (p.fever > w.tick) for (const e of w.ents) {
      if (e.owner !== p.id || !e.def.b || e.dead || !(e.build < 1 || e.q.length || e.def.hq) || R() > dt * 9 || !inside(e.x, e.y, 3) || !(e.team === T || s.lit(T, e.x, e.y))) continue;
      const g = e.def.w * 0.34, h = r.sample(e.x, e.y);
      fx.sparks(e.x + rr(-g, g), h + e.def.tall * rr(0.5, 0.9), e.y + rr(-g, g), 4, 3.4, [3, 1.4, 0.3]);
      r.emit(1, e.x + rr(-g, g), h + e.def.tall * 0.8, e.y + rr(-g, g), 0, rr(1.4, 2.6), 0, rr(0.35, 0.7), 0.4, 0.14, 1, 1, 1, 0.5, -0.3);
      if (R() < 0.3) fx.lamp(e.x, h + 1.2, e.y, e.def.w * 1.8, FIRE, 0.8, 0.25);
    }
  }
}
