// What happens on the map by itself, drawn: laboratories, supplies from orbit, meteors, storms, new veins.
import { TPS } from '../sim/defs.js';
import { DROP_FALL, HK, LAB_R, METEOR_R, WARN } from '../sim/events.js';
import { EK } from '../sim/world.js';
import { BUILD, KITS, PK } from './kit.js';
import { COLORS, lin } from './looks.js';
import { M } from './mesh.js';
import type { Scene } from './scene.js';

/* ───────────── Models ───────────── */

/** A platform machines can drive across, with thin pylons around and a core floating above them. */
KITS.laborator = k => {
  k.body(m => {
    m.push().yaw(Math.PI / 6);
    m.mat(M.concreteDark).cyl(0, -0.6, 0, 2.62, 0.66, { seg: 6, b: 0.05 });
    m.mat(M.concrete).cyl(0, 0.05, 0, 2.3, 0.05, { seg: 6, b: 0.02 });
    m.mat(M.hazard).ring(6, () => m.box(1.86, 0.09, 0, 0.12, 0.03, 1.7, { b: 0 }));
    m.pop();
    m.mat(M.dark).cyl(0, 0.08, 0, 0.72, 0.14, { seg: 20, r2: 0.6, b: 0.03 });
    m.mat(M.blue).cyl(0, 0.22, 0, 0.44, 0.02, { seg: 18, b: 0 });
    m.ring(6, i => {
      m.mat(M.paint).box(2.22, 0.06, 0, 0.3, 1.7, 0.36, { b: 0.05, tx: 0.5, tz: 0.6, sx: -0.34 });
      m.mat(M.steel).box(2.3, 0.05, 0, 0.5, 0.26, 0.56, { b: 0.05 });
      m.mat(M.blue).dome(1.86, 1.78, 0, 0.1, { full: true, seg: 8, rings: 5 });
      m.fine(() => { m.mat(M.copper).pipe([[2.02, 0.2, 0.16], [1.5, 0.12, 0.12], [0.75, 0.14, 0.05]], 0.035, 5); m.mat(i % 2 ? M.red : M.lamp).dome(2.4, 0.33, 0.18, 0.04, { seg: 6 }); });
    });
  });
  const a = k.spin(PK.SpinY, 0, 0, 2.55, 0, 0.8, m => {
    m.mat(M.blue).dome(0, 0, 0, 0.3, { full: true, seg: 14, rings: 8 });
    m.mat(M.paint).cyl(0, -0.05, 0, 0.66, 0.1, { seg: 26, open: true });
    m.mat(M.light).ring(3, () => m.box(0.66, -0.09, 0, 0.12, 0.18, 0.14, { b: 0.03 }));
  });
  k.spin(PK.SpinX, a, 0, 0, 0, 1.3, m => { m.mat(M.brass).cyl(0, -0.03, 0, 0.5, 0.06, { seg: 22, open: true }); });
};
KITS.bedna = k => {
  k.body(m => {
    m.mat(M.light).box(0, 0.02, 0, 1.05, 0.66, 0.82, { b: 0.05 });
    m.mat(M.hazard).box(0, 0.3, 0, 1.08, 0.14, 0.85, { b: 0.02 });
    m.mat(M.dark).both(s => m.box(s * 0.34, 0, 0, 0.09, 0.72, 0.88, { b: 0.02 }));
    m.mat(M.steel).box(0, 0.68, 0, 0.4, 0.06, 0.3, { b: 0.02 });
    m.mat(M.red).dome(0, 0.74, 0, 0.07, { seg: 8 });
  });
};
KITS.padak = k => {
  k.body(m => {
    m.mat(M.hazard).dome(0, 1.95, 0, 1.36, { sy: 0.62, seg: 14, rings: 4 });
    m.mat(M.light).cyl(0, 1.93, 0, 1.37, 0.07, { seg: 14, open: true });
    m.mat(M.dark).ring(6, () => m.pipe([[1.3, 1.95, 0], [0.34, 0.7, 0]], 0.012, 3));
  });
};
BUILD.meteorit = k => {
  k.body(m => {
    m.mat(M.char).rock(0, -0.16, 0, 0.66, 0.62, 131, 8);
    m.mat(M.oreDark).rock(0.42, -0.1, 0.26, 0.32, 0.34, 132, 6).rock(-0.4, -0.1, 0.3, 0.26, 0.26, 133, 6);
    m.mat(M.ore).rock(-0.12, 0.1, -0.34, 0.22, 0.34, 134, 5).rock(0.2, 0.14, -0.2, 0.16, 0.36, 135, 5);
  });
};

/* ───────────── The show ───────────── */

const RED: readonly [number, number, number] = [0.85, 0.045, 0.01], AMBER: readonly [number, number, number] = [1.9, 1.05, 0.25];
/** What the wind carries in a storm: sand, snow, ash or rain. */
const WIND: Record<string, 'pisek' | 'snih' | 'dest'> = { poust: 'pisek', popel: 'pisek', sul: 'pisek', led: 'snih' };
/** Colour and density of the haze for each landscape. */
const HAZE: Record<string, [number, number, number, number]> = { poust: [0.82, 0.53, 0.32, 0.86], popel: [0.4, 0.36, 0.34, 0.84], sul: [0.86, 0.78, 0.66, 0.8], led: [0.84, 0.9, 0.95, 0.76] };
const rr = (a: number, b: number): number => a + (b - a) * Math.random();

export class Happen {
  /** How dark and wild it is right now, 0 to 1. */
  gloom = 0;
  private flash = 4;
  private puff = 0;
  private rise: { s: number }[] = [];
  /** Veins that already have their ore. */
  private veins = 0;
  /** Sounds without an event in the game itself: thunder and falling stones. */
  cues: { k: string; x: number; z: number; v: number }[] = [];
  private heard = new Set<number>();
  constructor(readonly s: Scene) {}
  reset(): void { this.gloom = 0; this.rise.length = 0; this.heard.clear(); this.cues.length = 0; this.veins = this.s.w.life?.veins.length ?? 0; }

  private seen(T: number, x: number, z: number): boolean {
    const { s } = this, w = s.w;
    return s.open || !w.cfg.fog || w.fog.exp[T][Math.floor(z) * w.map.w + Math.floor(x)] > 0;
  }
  private tint(T: number): readonly [number, number, number] { const p = this.s.w.players.find(q => q.team === T); return p ? lin(COLORS[p.color].hex, 2.2) : [0.8, 0.9, 1]; }

  event(e: { k: EK; x: number; y: number; a: number; b: number }): void {
    const { s } = this, { r, fx } = s, x = e.x, z = e.y;
    if (e.k === EK.Vein) {
      fx.dust(x, z, 2.4, 16); fx.bump(x, z, 0.5);
      for (let i = 0; i < 7; i++) fx.chunk(x + rr(-1, 1), r.sample(x, z), z + rr(-1, 1), 1.2, 0.3);
    } else if (e.k === EK.Weather && e.a === HK.Burst && e.b === 1) {
      const L = s.w.life?.now;
      for (let i = 0; L && i < L.pts.length; i += 2) {
        const X = L.pts[i], Z = L.pts[i + 1], h = r.sample(X, Z);
        fx.boom(X, h + 0.4, Z, 3, true, 1); fx.bump(X, Z, 0.9); fx.lamp(X, h + 3, Z, 16, [3, 1, 0.2], 3, 1.6);
        for (let k = 0; k < 90; k++) { const a = rr(0, 6.28), v = rr(0, 2.2); r.emit(1, X, h + 0.3, Z, Math.cos(a) * v, rr(5, 13), Math.sin(a) * v, rr(0.6, 1.4), 0.5, 0.9, 1, 1, 1, 0.5, 9); if (k < 26) fx.chunk(X, h + 0.5, Z, 1.8, 1); }
      }
    } else if (e.k === EK.Drop && e.b === 1) { fx.dust(x, z, 1.4, 10); fx.bump(x, z, 0.25); }
    else if (e.k === EK.Found) { const h = r.sample(x, z); fx.sparks(x, h + 0.6, z, 26, 4, [2.6, 2.1, 0.8]); r.emit(4, x, h + 0.2, z, 0, 0, 0, 0.5, 0.4, 2.6, 1.6, 1.3, 0.5, 0); fx.lamp(x, h + 1, z, 6, [2.6, 1.8, 0.6], 1.6, 0.4); }
    else if (e.k === EK.Lab) { const h = r.sample(x, z), c = this.tint(e.a); r.emit(4, x, h + 0.3, z, 0, 0, 0, 0.9, 0.6, LAB_R * 1.4, c[0] * 2, c[1] * 2, c[2] * 2, 0); fx.lamp(x, h + 2.4, z, 11, [c[0] * 2.4, c[1] * 2.4, c[2] * 2.4], 2, 0.8); }
  }

  frame(a: number, dt: number, T: number, inside: (x: number, z: number, m: number) => boolean): void {
    const { s } = this, { w, r, fx, cam } = s, L = w.life;
    for (const p of this.rise) p.s = Math.min(1.02, p.s + dt * 0.8);
    this.rise = this.rise.filter(p => p.s < 1.02);
    const h0 = L?.now, el = h0 ? -h0.t + a : 0, storm = h0?.k === HK.Storm ? (el < 0 ? 0.35 : el < h0.len ? 1 : 0) : 0;
    this.gloom += (storm - this.gloom) * Math.min(1, dt * (storm ? 0.7 : 0.4));
    if (this.gloom < 0.004) this.gloom = 0;
    r.gloom = this.gloom;
    if (this.gloom) r.haze = HAZE[r.look.deco] ?? [0.44, 0.52, 0.56, 0.5];
    if (this.gloom > 0.06) this.blow(dt);
    if (!L) return;
    for (; this.veins < L.veins.length; this.veins += 2) this.rise.push(s.addOre(L.veins[this.veins], L.veins[this.veins + 1]));

    /* Laboratories */
    for (const l of L.labs) {
      if (!inside(l.x, l.y, 5) || !this.seen(T, l.x, l.y)) continue;
      const h = r.sample(l.x, l.y), own = w.players.find(q => q.team === l.team), c = this.tint(l.team), on = l.team >= 0;
      s.still('laborator', own ? own.color : 11, l.x, h, l.y, 0.26, 0, s.time * (on ? 1 : 0.12));
      r.disc(l.x, l.y, LAB_R, 2, c[0], c[1], c[2], on ? 0.7 : 0.42, 0.09, 0.08);
      if (on) r.disc(l.x, l.y, 3.4, 1, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9, 0.6, 0, 0.05);
      if (l.p > 0 && l.by >= 0) { const k = this.tint(l.by); r.disc(l.x, l.y, LAB_R * 0.93, 5, k[0] * 1.4, k[1] * 1.4, k[2] * 1.4, 1, 0.22, 0.1, 0, Math.min(1, l.p)); }
    }

    /* Supplies */
    this.puff += dt;
    const smoke = this.puff > 0.13;
    if (smoke) this.puff = 0;
    for (const d of L.drops) {
      const down = d.t > 0, f = down ? Math.min(1, (d.t - a) / (DROP_FALL * TPS)) : 0, g = r.sample(d.x, d.y);
      if (!inside(d.x, d.y, down ? 40 : 5)) continue;
      const big = Math.max(1.5, cam.dist * 0.035);
      r.disc(d.x, d.y, big, 4, AMBER[0], AMBER[1], AMBER[2], 1, 0.1, 0.12);
      r.disc(d.x, d.y, big * 0.62, 2, AMBER[0], AMBER[1], AMBER[2], 0.75, 0.09, 0.1);
      if (down) {
        const h = g + f * 30, sw = Math.sin(s.time * 1.3 + d.id) * f;
        s.still('bedna', 11, d.x + sw * 1.2, h, d.y + sw * 0.5, d.id + s.time * 0.25);
        s.still('padak', 11, d.x + sw * 1.2, h, d.y + sw * 0.5, d.id + s.time * 0.25);
      } else {
        if (!s.lit(T, d.x, d.y) && !this.seen(T, d.x, d.y)) continue;
        s.still('bedna', 11, d.x, g, d.y, d.id);
        // A flare that can be seen from the other side of the valley.
        if (smoke && cam.dist < 110) r.emit(0, d.x + 0.5, g + 0.5, d.y + 0.2, 0.25, 1.5, 0.1, 3.4, 0.28, 1.5, 0.85, 0.32, 0.05, 0.5, -0.1, 1.2);
        if (smoke && Math.random() < 0.5) fx.lamp(d.x + 0.5, g + 0.8, d.y + 0.2, 4.5, [2.4, 0.9, 0.2], 0.9, 0.2);
      }
    }
    if (!h0) return;

    /* Meteors: a mark that closes in, then the stone itself */
    if (h0.k === HK.Meteors) for (let i = 0; i < h0.pts.length; i += 3) {
      const x = h0.pts[i], z = h0.pts[i + 1], left = (h0.pts[i + 2] - el) / TPS;
      if (left < 0) continue;
      if (left < 1.4 && !this.heard.has(w.tick - Math.round(el) + i)) { this.heard.add(w.tick - Math.round(el) + i); this.cues.push({ k: 'padak', x, z, v: 1 }); }
      if (!inside(x, z, left < 1.4 ? 24 : 4)) continue;
      if (this.seen(T, x, z)) r.disc(x, z, METEOR_R, 6, RED[0], RED[1], RED[2], Math.min(0.95, 0.35 + Math.max(0, 1 - left / 6) * 0.6), 0.1, 0.09, 0, Math.max(0, Math.min(1, 1 - left / (WARN + 2))));
      if (left > 1.4) continue;
      const X = x - left * 11, Z = z - left * 6, h = r.sample(x, z) + left * 27;
      s.still('meteorit', 11, X, h, Z, s.time * 5 + i, 1);
      r.emit(2, X, h + 0.3, Z, 0, 0, 0, 0.07, 3.4, 2.6, 3.4, 1.5, 0.4);
      for (let k = 0; k < 4; k++) r.emit(1, X + rr(-0.3, 0.3), h + rr(0, 0.6), Z + rr(-0.3, 0.3), rr(-3, -1), rr(3, 7), rr(-2, 0), rr(0.35, 0.75), 0.9, 0.4, 1, 1, 1, 0.8, 0);
      if (Math.random() < 0.7) r.emit(0, X, h + 0.6, Z, -1, 2, -0.5, 1.6, 0.6, 2.2, 0.09, 0.08, 0.07, 0.6, -0.1, 0.4);
      fx.lamp(X, h, Z, 12, [3, 1.1, 0.25], 1.6, 0.07);
    }
    if (h0.k === HK.Burst && el < 0) for (let i = 0; i < h0.pts.length; i += 2) {
      const x = h0.pts[i], z = h0.pts[i + 1], p = Math.min(1, 1 + el / (WARN * TPS));
      if (!inside(x, z, 6)) continue;
      if (this.seen(T, x, z)) r.disc(x, z, 5, 6, RED[0], RED[1], RED[2], 0.5 + p * 0.45, 0.12, 0.09, 0, p);
      if (Math.random() < dt * (12 + p * 60)) { const g = r.sample(x, z); r.emit(5, x + rr(-0.7, 0.7), g + 0.2, z + rr(-0.7, 0.7), rr(-0.4, 0.4), 2.5 + p * 4, rr(-0.4, 0.4), 1.6, 0.5, 2.2, 0.7, 0.66, 0.62, 0.4, 0, 0.8); if (p > 0.5) fx.sparks(x, g + 0.3, z, 3, 4, [3, 1.1, 0.2]); }
      fx.lamp(x, r.sample(x, z) + 1, z, 5 + p * 5, [3, 0.9, 0.2], 0.4 + p * 1.6, 0.08);
    }
    if (h0.k === HK.Vein && el < 0) for (let i = 0; i < h0.pts.length; i += 2) {
      const x = h0.pts[i], z = h0.pts[i + 1];
      if (!inside(x, z, 4)) continue;
      r.disc(x, z, 1.9, 4, 1.5, 1.1, 0.5, 0.9, 0.1, 0.1);
      if (Math.random() < dt * 14) { fx.dust(x + rr(-1, 1), z + rr(-1, 1), 0.7, 3); fx.bump(x, z, 0.08); }
    }
  }

  /** Sand, snow or rain driven across the view. */
  private blow(dt: number): void {
    const { s } = this, { r, fx, cam } = s, k = WIND[r.look.deco] ?? 'dest', g = this.gloom, D = cam.dist, q = r.quality > 1 ? 1 : 0.5;
    const at = (): [number, number, number] => [cam.x + rr(-0.95, 0.75) * D, rr(0.5, D * 0.3), cam.z + rr(-0.7, 0.6) * D];
    if (k === 'dest') {
      for (let i = Math.round(95 * g * q); i > 0; i--) { const [x, y, z] = at(), l = 1.1 + D * 0.03; fx.ray(x, y + l, z, x + l * 0.32, y, z + l * 0.1, [0.34, 0.41, 0.48], 0.008 + D * 0.0004, 0.06, 0); }
      if (Math.random() < dt * 26 * g) { const [x, , z] = at(); r.emit(5, x, r.sample(x, z) + 0.05, z, 0, 0.3, 0, 0.4, 0.08, 0.3, 0.5, 0.55, 0.6, 1, 0, 0); }
    } else {
      const sand = k === 'pisek', c = sand ? fx.dustC : [0.75, 0.8, 0.86], n = (sand ? 30 : 16) * g * q * dt * 1.4;
      for (let i = 0; i < n || Math.random() < n - i; i++) { if (i > n) break; const [x, , z] = at(), v = rr(7, 12), S = D * rr(0.05, 0.11); r.emit(5, x, r.sample(x, z) + rr(0.2, D * 0.07), z, v, rr(0, 0.5), v * 0.3, rr(1.1, 1.9), S * 0.6, S * 1.5, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 0, 0, 0); }
      const m = (sand ? 120 : 210) * g * q * dt;
      for (let i = 0; i < m; i++) { const [x, y, z] = at(), v = rr(8, 14), S = D * 0.0017; if (sand) r.emit(6, x, y * 0.6, z, v, rr(-0.6, 0.4), v * 0.3, 1.2, S, S, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 0, 0, 0); else r.emit(6, x, y, z, v * 0.8, rr(-3, -1.5), v * 0.25, 1.4, S * 1.3, S * 1.3, 1, 1.05, 1.1, 0, 0, 0); }
    }
    this.flash -= dt * g;
    if (this.flash < 0) {
      this.flash = rr(4, 10);
      const x = cam.x + rr(-0.6, 0.6) * D, z = cam.z - rr(0.1, 0.7) * D;
      if (k !== 'snih' && !fx.calm) { fx.white = Math.max(fx.white, 0.16); r.flash = 1; if (Math.random() < 0.6) { const h = r.sample(x, z); fx.bolt([x + rr(-3, 3), h + 22, z - 4, x + rr(-1.5, 1.5), h + 10, z - 1.5, x, h + 0.1, z], 0.13, 0.26); } }
      this.cues.push({ k: 'hrom', x, z, v: k === 'snih' ? 0.35 : 1 });
    }
  }
}
