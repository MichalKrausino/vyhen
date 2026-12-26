// Effects of the Crystals: rays, splinters, shields of light, jumps, shattering stones, darkness that pulls and time that stands still.
import type { WeaponDef } from '../sim/defs.js';
import { Proj } from '../sim/defs.js';
import type { Ev } from '../sim/world.js';
import type { Fx } from './fx.js';
import { lin } from './looks.js';
import type { Renderer } from './renderer.js';

const R = Math.random;
const rr = (a: number, b: number): number => a + (b - a) * R();
export type C3 = [number, number, number];
const ICE: C3 = [0.75, 1.75, 3.1];

/** Light of a stone in the colour of its owner. */
export function gleam(hex: number, k = 1): C3 {
  const q = lin(hex), m = Math.max(q[0], q[1], q[2], 0.01);
  return [((q[0] / m) * 2.3 + 0.4) * k, ((q[1] / m) * 2.3 + 0.4) * k, ((q[2] / m) * 2.3 + 0.45) * k];
}
const soft = (c: C3, k: number): C3 => [c[0] * k, c[1] * k, c[2] * k];

export class Shine {
  /** Pieces that fly around: of a stone, of basalt. */
  shards: number[] = [];
  crumbs: number[] = [];
  /** Colour and race of whoever is concerned right now, as the machines have it. */
  team = 10;
  constructor(readonly r: Renderer, readonly fx: Fx) {}

  /** Glints that hang in the air for a moment. */
  glints(x: number, y: number, z: number, n: number, w: number, c: C3, up = 0.6, v = 0.5): void {
    if (this.fx.cam.dist > 85) return;
    for (let i = Math.ceil(n * (this.fx.cam.dist > 55 ? 0.5 : 1)); i > 0; i--) this.r.emit(6, x + rr(-w, w), y + rr(-w, w) * 0.5, z + rr(-w, w), rr(-v, v), rr(0.1, up), rr(-v, v), rr(0.5, 1.3), rr(0.03, 0.065), 0.015, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 0.8, 0, 0.2);
  }
  /** Shining dust. */
  private haze(x: number, y: number, z: number, s: number, n: number, c: C3): void {
    for (let i = n; i > 0; i--) { const a = R() * 6.28, v = rr(0.2, 1) * s; this.r.emit(5, x + Math.cos(a) * s * 0.3, y, z + Math.sin(a) * s * 0.3, Math.cos(a) * v, rr(0.1, 0.5), Math.sin(a) * v, rr(0.6, 1.3), s * 0.3, s * rr(0.8, 1.2), 0.2 + c[0] * 0.08, 0.21 + c[1] * 0.08, 0.24 + c[2] * 0.08, 2, -0.05, 0.4); }
  }
  private pieces(x: number, y: number, z: number, n: number, s: number, stone = 0.75): void {
    if (this.fx.cam.dist > 85 || !this.shards.length) return;
    for (let i = 0; i < n; i++) { const a = R() < stone ? this.shards : this.crumbs; this.fx.chunk(x + rr(-s, s) * 0.5, y + rr(0, s * 0.5), z + rr(-s, s) * 0.5, s, 0, a[Math.floor(R() * a.length)], this.team); }
  }

  /** A weapon of light fires. */
  shot(d: WeaponDef, e: Ev, c: C3): boolean {
    const { r, fx } = this, x = e.x, z = e.y, h = e.z, dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, near = fx.cam.dist < 60;
    switch (d.skin) {
      case 'strep': {
        if (d.proj === Proj.Bullet || d.proj === Proj.Flak) {
          if (R() < 0.85) fx.tracer(x, h, z, e.x2 + rr(-0.15, 0.15), e.z2 + rr(-0.15, 0.15), e.y2 + rr(-0.15, 0.15), soft(c, 0.95), d.proj === Proj.Flak ? 0.05 : 0.035);
          if (d.proj === Proj.Flak) { const ox = rr(-0.6, 0.6), oy = rr(-0.4, 0.4), oz = rr(-0.6, 0.6); r.emit(2, e.x2 + ox, e.z2 + oy, e.y2 + oz, 0, 0, 0, 0.14, 0.7, 0.4, c[0], c[1], c[2]); fx.sparks(e.x2 + ox, e.z2 + oy, e.y2 + oz, 5, 3, c); this.glints(e.x2 + ox, e.z2 + oy, e.y2 + oz, 3, 0.4, c, 0.2); }
          else if (near && R() < 0.4) fx.sparks(e.x2, e.z2, e.y2, 2, 1.6, c);
          if (near && R() < 0.5) r.emit(2, x, h, z, 0, 0, 0, 0.06, 0.3, 0.2, c[0], c[1], c[2]);
        } else {
          const s = Math.min(1.5, 0.35 + d.dmg / 150);
          r.emit(2, x, h, z, 0, 0, 0, 0.13, 0.9 * s, 0.4 * s, c[0], c[1], c[2]);
          if (near) for (let i = 0; i < 3; i++) r.emit(3, x, h, z, ux * rr(2, 6) * s + rr(-0.8, 0.8), rr(0, 1.4), uz * rr(2, 6) * s + rr(-0.8, 0.8), rr(0.15, 0.35), 0.05 * s, 0.03, c[0], c[1], c[2], 0.8, 6);
        }
        break;
      }
      case 'granat': {
        r.emit(2, x, h, z, 0, 0, 0, 0.18, 1.5, 0.7, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2); fx.sparks(x, h, z, 6, 3, c); this.haze(x, h, z, 0.5, 3, c); fx.lamp(x, h + 0.3, z, 4, c, 0.6, 0.12);
        break;
      }
      case 'tma': {
        r.emit(4, x, h, z, 0, 0, 0, 0.28, 1.6, 0.1, 0.7, 0.35, 1.2, 0);
        for (let i = 0; i < 8; i++) r.emit(0, x + rr(-0.4, 0.4), h + rr(-0.3, 0.3), z + rr(-0.4, 0.4), ux * rr(0.5, 2.5), rr(0.2, 1), uz * rr(0.5, 2.5), rr(0.5, 1), 0.25, 0.8, 0.03, 0.02, 0.05, 1.6, 0, 0);
        this.glints(x, h, z, 6, 0.5, [1.3, 0.7, 2.4], 0.8);
        break;
      }
      case 'cepel': {
        // The blade draws an arc of light around its victim.
        const s = Math.min(1.5, 0.55 + d.dmg / 160), a0 = Math.atan2(uz, ux), g = R() < 0.5 ? 1 : -1, cx = e.x2 - ux * 0.55 * s, cz = e.y2 - uz * 0.55 * s, lift = rr(-0.25, 0.35);
        let px = 0, py = 0, pz = 0;
        for (let i = 0; i <= 6; i++) { const t = i / 6, a = a0 + (t - 0.5) * 2.5 * g, qx = cx + Math.cos(a) * 0.85 * s, qz = cz + Math.sin(a) * 0.85 * s, qy = e.z2 + lift * (t - 0.5) * 2 + 0.1; if (i) fx.ray(px, py, pz, qx, qy, qz, soft(c, 1.25), 0.05 * s * Math.sin(t * 3.1) + 0.02, 0.14 + t * 0.1); px = qx; py = qy; pz = qz; }
        if (near) { fx.sparks(e.x2, e.z2, e.y2, 3 + s * 3, 2.6, c); r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.1, 0.8 * s, 0.4 * s, c[0], c[1], c[2]); }
        break;
      }
      case 'pest': fx.dust(e.x2, e.y2, 1.5, 12); fx.bump(e.x2, e.y2, 0.22); fx.sparks(e.x2, e.z2, e.y2, 12, 4, c); this.pieces(e.x2, e.z2, e.y2, 4, 1.1, 0.2); r.emit(4, e.x2, r.sample(e.x2, e.y2) + 0.15, e.y2, 0, 0, 0, 0.4, 0.5, 3.0, 0.9, 0.8, 0.7, 0); r.splat(e.x2, e.y2, 1.6, R() * 6, 0.3, 0, 0); break;
      case 'skala': fx.dust(x, z, 1.2, 8); this.glints(x, h, z, 10, 0.8, c, 1.2); break;
      default: return false;
    }
    return true;
  }

  /** A ray that burns hotter and hotter, `q` 0 to 1. */
  ray(d: WeaponDef, e: Ev, q: number, c0: C3): void {
    const { r, fx } = this, cold = d.skin === 'mraz', c = cold ? ICE : c0, w = Math.min(2.4, 0.7 + d.dmg / 9), k = 0.55 + q * 0.5;
    // A white core in a wide coloured glow, never quite still.
    fx.ray(e.x, e.z, e.y, e.x2, e.z2, e.y2, soft(c, k), (0.045 + q * 0.075) * w, 0.13);
    fx.ray(e.x, e.z, e.y, e.x2, e.z2, e.y2, [1.5 + q * 1.5, 1.6 + q * 1.5, 1.8 + q * 1.4], (0.011 + q * 0.015) * w, 0.11);
    if (R() < 0.4) r.emit(2, e.x, e.z, e.y, 0, 0, 0, 0.12, (0.5 + q * 0.5) * w * 0.8, 0.3 * w, c[0] * k, c[1] * k, c[2] * k);
    // Dozens of rays often meet in one place; together they must not turn it into a white blot.
    fx.load = Math.min(1, fx.load + 0.012);
    if (R() < 0.6 - fx.load * 0.4) { const b = k * (1.1 - fx.load * 0.7); r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.13, (0.45 + q * 0.75) * Math.min(1.8, w), 0.35 + q * 0.4, c[0] * b, c[1] * b, c[2] * b); }
    if (cold) { if (R() < 0.6) r.emit(0, e.x2 + rr(-0.3, 0.3), e.z2, e.y2 + rr(-0.3, 0.3), 0, 0.4, 0, 0.9, 0.2, 0.75, 0.55, 0.72, 0.9, 1.2, 0, 0.3); this.glints(e.x2, e.z2, e.y2, 1, 0.4, ICE, 0.4); }
    else if (R() < 0.3 + q * 0.5) fx.sparks(e.x2, e.z2, e.y2, 2 + q * 4, 1.8 + q * 2.4, [1.4 + c[0] * 0.6, 1.2 + c[1] * 0.6, 1.1 + c[2] * 0.6]);
    if (q > 0.5 && R() < 0.1) r.splat(e.x2, e.y2, 0.4 + q * 0.3, R() * 6, 0.14, 0.32 * q, 0);
    if (R() < 0.13) fx.lamp(e.x2, e.z2 + 0.5, e.y2, 2.6 + q * 2.4 * Math.min(2, w), c, 0.5 + q * 0.6, 0.16);
  }

  /** The lance: everything in its way is run through. */
  lance(d: WeaponDef, e: Ev, c: C3): void {
    const { r, fx } = this, s = Math.min(1.7, 0.6 + d.dmg / 600), dx = e.x2 - e.x, dz = e.y2 - e.y, dh = e.z2 - e.z, l = Math.hypot(dx, dz, dh) || 1;
    fx.ray(e.x, e.z, e.y, e.x2, e.z2, e.y2, soft(c, 1.3), 0.15 * s, 0.42); fx.ray(e.x, e.z, e.y, e.x2, e.z2, e.y2, [3, 3.1, 3.3], 0.05 * s, 0.26);
    r.emit(2, e.x, e.z, e.y, 0, 0, 0, 0.2, 1.7 * s, 0.8 * s, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3);
    if (fx.cam.dist < 70) for (let k = 0.4; k < l; k += 0.45) { const t = k / l; r.emit(6, e.x + dx * t + rr(-0.12, 0.12), e.z + dh * t + rr(-0.12, 0.12), e.y + dz * t + rr(-0.12, 0.12), rr(-0.5, 0.5), rr(-0.1, 0.6), rr(-0.5, 0.5), rr(0.4, 1), 0.05, 0.015, c[0], c[1], c[2], 1, 0, 0); }
    this.burst(e.x2, e.z2, e.y2, 0.8 * s, c, true);
    fx.lamp(e.x, e.z + 0.4, e.y, 5, c, 1, 0.2);
  }

  /** Something made of glass bursts: straight needles of light in all directions. */
  burst(x: number, h: number, z: number, s: number, c: C3, ground: boolean): void {
    const { r, fx } = this;
    if (!fx.near(x, z, 6)) return;
    const far = fx.cam.dist > 65, n = far ? 4 : 6 + Math.round(s * 3);
    // Many of them at once must not melt into one white blot.
    fx.load = Math.min(1, fx.load + 0.02 + s * 0.02);
    const b = 1 - fx.load * 0.7, g = Math.sqrt(s);
    r.emit(2, x, h + 0.1, z, 0, 0, 0, 0.12 + s * 0.04, g * 1.7, g * 0.8, c[0] * b, c[1] * b, c[2] * b);
    r.emit(2, x, h + 0.1, z, 0, 0, 0, 0.3 + s * 0.06, g * 0.9, g * 1.4, c[0] * 0.2 * b, c[1] * 0.2 * b, c[2] * 0.2 * b);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R() * 0.7, e = rr(0.05, 0.95), q = s * rr(0.7, 1.5), ce = Math.cos(e); fx.ray(x + Math.cos(a) * ce * q * 0.2, h + Math.sin(e) * q * 0.2 + 0.05, z + Math.sin(a) * ce * q * 0.2, x + Math.cos(a) * ce * q, h + Math.sin(e) * q + 0.05, z + Math.sin(a) * ce * q, soft(c, 0.9), 0.02 + s * 0.012, rr(0.12, 0.26)); }
    if (!far) { fx.sparks(x, h + 0.1, z, 4 + s * 6, 3 + s * 1.6, c); this.glints(x, h + 0.2, z, 3 + s * 4, s * 0.6, c, 0.9, 0.9); this.haze(x, h + 0.1, z, s * 0.7, 2, c); }
    if (ground) { r.splat(x, z, s * 0.9, R() * 6, 0.24, 0.1, 0); if (s > 0.8) { fx.dust(x, z, s * 0.6, 4); r.emit(4, x, r.sample(x, z) + 0.13, z, 0, 0, 0, 0.3 + s * 0.05, s * 0.3, s * 1.5, c[0] * 0.3, c[1] * 0.3, c[2] * 0.3, 0); } }
    fx.lamp(x, h + s * 0.4, z, 2.4 + s * 3, c, 0.8 + s * 0.35, 0.22 + s * 0.06);
    if (s > 1) fx.bump(x, z, s * 0.07);
  }

  /** Its projectile lands. */
  hit(d: WeaponDef, x: number, h: number, z: number, splash: number, air: boolean, c: C3): boolean {
    const { r, fx } = this;
    switch (d.skin) {
      case 'strep': this.burst(x, h, z, Math.max(0.32, 0.3 + splash * 0.42) * (d.dmg > 80 ? 1.35 : 1), c, !air); return true;
      case 'granat': this.burst(x, h, z, 0.45 + splash * 0.5, c, !air); this.pieces(x, h, z, 5, 0.8, 1); return true;
      case 'tma': {
        // First everything rushes in, then it bursts.
        const s = splash;
        r.emit(4, x, h + 0.2, z, 0, 0, 0, 0.34, s * 2.2, 0.2, 0.75, 0.4, 1.5, 0); r.emit(4, x, h + 0.5, z, 0, 0, 0, 0.26, s * 1.5, 0.1, 1.2, 0.8, 2, 0);
        for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = s * rr(0.8, 1.7); r.emit(i % 3 ? 0 : 6, x + Math.cos(a) * q, h + rr(0.1, 1), z + Math.sin(a) * q, -Math.cos(a) * q * 2.6, rr(-0.2, 0.3), -Math.sin(a) * q * 2.6, 0.36, i % 3 ? 0.3 : 0.07, i % 3 ? 0.9 : 0.02, i % 3 ? 0.03 : 1.6, i % 3 ? 0.02 : 0.9, i % 3 ? 0.06 : 2.8, 0.2, 0, 0); }
        fx.at(0.3, () => { this.burst(x, h, z, 0.6 + s * 0.42, [1.5, 0.85, 2.7], !air); r.splat(x, z, s * 1.2, R() * 6, 0.55, 0, 0); });
        fx.bump(x, z, 0.2);
        return true;
      }
      case 'skala': fx.boom(x, h, z, 0.5 + splash * 0.22, !air, 0.1); fx.dust(x, z, splash * 0.8, 12); this.pieces(x, h, z, 9, 1.5, 0.3); fx.bump(x, z, 0.3); this.glints(x, h, z, 10, splash * 0.5, c, 1.2); return true;
      default: return false;
    }
  }

  /** A shield gives way. */
  crack(x: number, h: number, z: number, s: number, c: C3): void {
    const { r, fx } = this;
    if (!fx.near(x, z, 4)) return;
    r.emit(2, x, h, z, 0, 0, 0, 0.16, s * 2.4, s * 1.4, 0.4 + c[0] * 0.4, 0.7 + c[1] * 0.4, 1.3 + c[2] * 0.4);
    const n = fx.cam.dist > 60 ? 6 : 14;
    for (let i = 0; i < n; i++) { const a = R() * 6.28, e = rr(-0.3, 1.2), v = rr(1.6, 3.6), ce = Math.cos(e); r.emit(3, x + Math.cos(a) * ce * s * 0.7, h + Math.sin(e) * s * 0.7, z + Math.sin(a) * ce * s * 0.7, Math.cos(a) * ce * v, Math.sin(e) * v + 0.6, Math.sin(a) * ce * v, rr(0.25, 0.6), 0.055, 0.03, 0.9 + c[0] * 0.5, 1.3 + c[1] * 0.4, 2 + c[2] * 0.4, 1, 5); }
  }

  /** Gone here, there at once. */
  blink(x: number, h: number, z: number, x2: number, h2: number, z2: number, s: number, c: C3): void {
    const { r, fx } = this, up = s * 0.8;
    for (const [X, H, Z, k] of [[x, h, z, 0.7], [x2, h2, z2, 1.2]]) {
      if (!fx.near(X, Z)) continue;
      fx.ray(X, H, Z, X, H + s * 3.4, Z, soft(c, k), 0.1 * s, 0.24); r.emit(2, X, H + up, Z, 0, 0, 0, 0.2, s * 2.6 * k, s, c[0] * k, c[1] * k, c[2] * k);
      r.emit(4, X, r.sample(X, Z) + 0.12, Z, 0, 0, 0, 0.3, k > 1 ? 0.2 : s * 1.8, k > 1 ? s * 2.2 : 0.1, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0); this.glints(X, H + up, Z, 7, s * 0.7, c, 1.4);
    }
    fx.ray(x, h + up, z, x2, h2 + up, z2, soft(c, 0.55), 0.05 * s, 0.3);
  }

  /** The machine appears: the beacon throws a ray, light condenses where it falls. */
  born(x: number, h: number, z: number, s: number, x2: number, h2: number, z2: number, c: C3): void {
    const { r, fx } = this;
    if (!fx.near(x, z)) return;
    if (h2 > 0) fx.ray(x2, h2, z2, x, h + s * 0.7, z, soft(c, 0.8), 0.05 + s * 0.03, 0.5);
    fx.ray(x, h, z, x, h + 3.2 + s * 3, z, soft(c, 0.9), 0.12 + s * 0.16, 0.45);
    r.emit(4, x, r.sample(x, z) + 0.12, z, 0, 0, 0, 0.5, 0.2, s * 2.8, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0);
    this.glints(x, h + s * 0.5, z, 10 + s * 8, s * 0.9, c, 1.8, 0.4); fx.lamp(x, h + 1, z, 3 + s * 3, c, 0.8, 0.5);
  }

  /** Light flows from a well into a shield. */
  flow(x: number, h: number, z: number, x2: number, h2: number, z2: number, c: C3): void {
    if (!this.fx.near(x2, z2) || this.fx.cam.dist > 75) return;
    const mx = (x + x2) / 2 + rr(-0.5, 0.5), mz = (z + z2) / 2 + rr(-0.5, 0.5), mh = Math.max(h, h2) + 0.5;
    this.fx.ray(x, h, z, mx, mh, mz, soft(c, 0.5), 0.02, 0.26); this.fx.ray(mx, mh, mz, x2, h2, z2, soft(c, 0.5), 0.02, 0.26);
    this.glints(x2, h2, z2, 4, 0.35, c, 1); this.r.emit(2, x2, h2, z2, 0, 0, 0, 0.2, 0.7, 0.3, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5);
  }

  /** Stones do not burn, they shatter. */
  shatter(x: number, h: number, z: number, s: number, big: boolean, ground: boolean, c: C3): void {
    const { fx, r } = this;
    if (!fx.near(x, z, 8)) return;
    this.burst(x, h + s * 0.4, z, 0.35 + s * 0.85, c, ground);
    this.pieces(x, h + s * 0.2, z, Math.min(16, 3 + Math.round(s * 7)), 0.5 + s * 0.6);
    if (big) {
      for (let i = 0; i < 9; i++) fx.at(0.12 + i * 0.15 + R() * 0.1, () => { const X = x + rr(-s, s), Z = z + rr(-s, s); this.burst(X, h + rr(0, s), Z, 0.8 + R() * 0.8, c, false); this.pieces(X, h + rr(0, s), Z, 3, 1.4); });
      fx.at(0.2, () => { fx.ray(x, h, z, x, h + 34, z, soft(c, 1.2), 0.5 * s, 0.9); r.emit(4, x, h + 0.3, z, 0, 0, 0, 0.8, 0.5, s * 5, c[0], c[1], c[2], 0); });
      fx.bump(x, z, 0.6);
    }
  }

  /** A crack in a stone lets its light out. */
  leak(x: number, h: number, z: number, w: number, c: C3, k: number): void {
    this.glints(x, h, z, 1 + k * 2, w, c, 1.1, 0.3);
    if (R() < k * 0.35) this.r.emit(2, x + rr(-w, w), h, z + rr(-w, w), 0, 0.3, 0, 0.3, 0.35 + w * 0.5, 0.15, c[0] * 0.4, c[1] * 0.4, c[2] * 0.4);
  }

  /** Eclipse: `el` seconds since it began, `left` seconds to its end. */
  still(x: number, z: number, rad: number, el: number, left: number, dt: number, c: C3): void {
    const { r, fx } = this, h = r.sample(x, z), k = Math.min(1, el / 1.0) * Math.min(1, left / 1.2), t = r.time;
    // The ground loses its light…
    for (let i = 0; i < 3; i++) r.disc(x, z, rad * (1.02 - i * 0.24), 1, -0.75, -0.7, -0.55, 0.62 * k, 0, 0.07);
    // …and a corona stands around the dark.
    r.disc(x, z, rad, 0, c[0], c[1], c[2], 0.95 * k, 0.1, 0.12); r.disc(x, z, rad * (0.985 + 0.02 * Math.sin(t * 3)), 0, 2.4, 2.4, 2.6, 0.7 * k, 0.03, 0.14);
    if (el < 1) r.disc(x, z, rad * (1.9 - 0.9 * el), 0, c[0], c[1], c[2], el, 0.06, 0.14);
    if (!fx.near(x, z, rad + 4)) return;
    for (let i = 0; i < 46 * dt || R() < 46 * dt - i; i++) { if (i > 3) break; const a = R() * 6.28, q = rad + rr(-0.12, 0.12); r.emit(2, x + Math.cos(a) * q, r.sample(x + Math.cos(a) * q, z + Math.sin(a) * q) + 0.2, z + Math.sin(a) * q, Math.cos(a) * 0.5, rr(0.6, 2.2), Math.sin(a) * 0.5, rr(0.3, 0.7), 0.45, 0.1, c[0] * 0.55 * k, c[1] * 0.55 * k, c[2] * 0.55 * k); }
    // Dust that hangs and does not fall.
    for (let i = 0; i < 34 * dt * k || R() < 34 * dt * k - i; i++) { if (i > 3) break; const a = R() * 6.28, q = Math.sqrt(R()) * rad; r.emit(6, x + Math.cos(a) * q, h + rr(0.2, 3.6), z + Math.sin(a) * q, 0, 0, 0, rr(1.2, 2.4), 0.045, 0.045, 0.8 + c[0] * 0.3, 0.8 + c[1] * 0.3, 0.9 + c[2] * 0.3, 0, 0, 0); }
    if (el < 0.35) { r.emit(2, x, h + 2, z, 0, 0, 0, 0.2, rad * 1.5, rad, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6); fx.bump(x, z, 0.3); }
  }
}
