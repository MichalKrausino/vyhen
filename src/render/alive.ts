// Effects of living machines: bites, spikes, acid, webs, dust, spilled ichor and clouds of insects.
import type { WeaponDef } from '../sim/defs.js';
import { Proj } from '../sim/defs.js';
import type { Ev } from '../sim/world.js';
import type { Fx } from './fx.js';
import type { Renderer } from './renderer.js';

const R = Math.random;
const rr = (a: number, b: number): number => a + (b - a) * R();
type C3 = [number, number, number];
const ACID: C3 = [1.15, 2.5, 0.22], BONE: C3 = [1.9, 1.6, 1.05], SILK: C3 = [1.1, 1.15, 1.1], HONEY: C3 = [2.6, 1.3, 0.2];

export class Alive {
  /** Pieces of shell that fly around. */
  shards: number[] = [];
  constructor(readonly r: Renderer, readonly fx: Fx) {}

  private drops(x: number, y: number, z: number, n: number, v: number, c: C3, size = 0.075): void {
    const far = this.fx.cam.dist > 60 ? 0.4 : 1;
    for (let i = Math.ceil(n * far); i > 0; i--) { const a = R() * 6.28, u = rr(0.25, 1) * v; this.r.emit(3, x, y, z, Math.cos(a) * u, rr(0.5, 1.5) * v, Math.sin(a) * u, rr(0.35, 0.8), size * rr(0.8, 1.5), size * 0.6, c[0], c[1], c[2], 0.7, 10, 0, y - 0.7); }
  }
  private mist(x: number, y: number, z: number, s: number, n: number, c: C3, up = 0.4): void {
    for (let i = n; i > 0; i--) { const a = R() * 6.28, v = rr(0.2, 1.1) * s; this.r.emit(5, x + Math.cos(a) * s * 0.3, y, z + Math.sin(a) * s * 0.3, Math.cos(a) * v, rr(0.1, up), Math.sin(a) * v, rr(0.8, 1.7), s * 0.35, s * rr(0.9, 1.4), c[0], c[1], c[2], 1.6, -0.03, 0.5); }
  }

  /** A weapon with its own look fires. False when it should be drawn as powder and steel. */
  shot(d: WeaponDef, e: Ev): boolean {
    if (!d.skin || d.skin === 'dron' || d.skin === 'torpedo') return false;
    const { r, fx } = this, x = e.x, z = e.y, h = e.z, dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, near = fx.cam.dist < 60;
    switch (d.skin) {
      case 'kus': {
        // Jaws snap: splinters of whatever they caught.
        if (!near && R() < 0.6) break;
        const k = Math.min(2.2, 0.5 + d.dmg / 90);
        fx.sparks(e.x2 + rr(-0.15, 0.15) * k, e.z2, e.y2 + rr(-0.15, 0.15) * k, 2 + k * 3, 1.5 + k, [2.2, 1.5, 0.8]);
        if (d.dmg > 40) { r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.09, 0.35 * k, 0.25 * k, 1.8, 1.5, 1); if (d.dmg > 300) { fx.dust(e.x2, e.y2, 1.1, 7); fx.bump(e.x2, e.y2, 0.12); } }
        break;
      }
      case 'bodec': {
        if (d.proj === Proj.Bullet || d.proj === Proj.Flak) {
          if (R() < 0.8) fx.tracer(x, h, z, e.x2 + rr(-0.15, 0.15), e.z2 + rr(-0.15, 0.15), e.y2 + rr(-0.15, 0.15), [1.7, 1.45, 0.9], d.proj === Proj.Flak ? 0.045 : 0.03);
          if (d.proj === Proj.Flak) { const ox = rr(-0.6, 0.6), oy = rr(-0.4, 0.4), oz = rr(-0.6, 0.6); this.mist(e.x2 + ox, e.z2 + oy, e.y2 + oz, 0.5, 2, [0.62, 0.52, 0.34]); this.drops(e.x2 + ox, e.z2 + oy, e.y2 + oz, 3, 2, BONE, 0.05); }
          else if (near && R() < 0.4) fx.sparks(e.x2, e.z2, e.y2, 2, 1.5, [1.8, 1.4, 0.8]);
        }
        if (near && R() < 0.5) r.emit(5, x, h, z, ux * 1.5, 0.1, uz * 1.5, 0.3, 0.06, 0.24, 0.5, 0.42, 0.28, 2, 0, 0);
        break;
      }
      case 'jed': {
        const s = Math.min(1.6, 0.4 + d.dmg / 130);
        r.emit(2, x, h, z, 0, 0, 0, 0.12, 0.7 * s, 0.4 * s, ACID[0], ACID[1], ACID[2]);
        for (let i = 0; i < 3 + s * 3; i++) r.emit(3, x, h, z, ux * rr(1.5, 5) * s + rr(-0.6, 0.6), rr(0.2, 1.8), uz * rr(1.5, 5) * s + rr(-0.6, 0.6), rr(0.2, 0.5), 0.07 * s, 0.04, ACID[0], ACID[1], ACID[2], 0.8, 9);
        break;
      }
      case 'sit': if (near) for (let i = 0; i < 5; i++) r.emit(6, x, h, z, ux * rr(2, 5) + rr(-0.5, 0.5), rr(0, 1), uz * rr(2, 5) + rr(-0.5, 0.5), rr(0.3, 0.6), 0.05, 0.03, 0.9, 0.95, 0.9, 1.2, 2, 0); break;
      case 'koule': fx.dust(x, z, 0.8, 5); fx.sparks(x, h, z, 8, 3, [3, 1.1, 0.2]); r.emit(2, x, h, z, 0, 0, 0, 0.2, 1.3, 0.7, 3, 1, 0.2); break;
      case 'prach': if (near) this.mist(x, h, z, 0.5, 1, [0.42, 0.3, 0.34]); break;
      default: break;
    }
    return true;
  }

  /** Its projectile lands. False when it should explode like a shell. */
  hit(d: WeaponDef, x: number, h: number, z: number, splash: number, air: boolean): boolean {
    const { r, fx } = this, s = Math.max(0.35, splash * 0.62);
    switch (d.skin) {
      case 'jed': {
        const big = splash > 1.2;
        r.emit(2, x, h + 0.1, z, 0, 0, 0, 0.22, s * 1.7, s * 0.9, ACID[0], ACID[1], ACID[2]);
        this.drops(x, h + 0.15, z, big ? 12 : 5, big ? 3.6 : 2.4, ACID, big ? 0.1 : 0.07);
        this.mist(x, h + 0.15, z, s * 0.9, big ? 5 : 2, [0.36, 0.52, 0.1]);
        if (!air) { r.splat(x, z, s * 0.9, R() * 6, 0.22, 0, 0); if (big) r.emit(4, x, r.sample(x, z) + 0.12, z, 0, 0, 0, 0.35, 0.2, s * 1.5, 0.6, 1.3, 0.15, 0); }
        if (big) fx.lamp(x, h + 0.6, z, 2 + splash * 1.6, [0.5, 1.2, 0.12], 1, 0.3);
        return true;
      }
      case 'sit': {
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + R(), q = splash * rr(0.6, 1), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; fx.ray(x, h + 0.25, z, X, r.sample(X, Z) + 0.12, Z, [0.7, 0.75, 0.7], 0.018, 1.1, 0); }
        this.mist(x, h, z, s, 3, [0.7, 0.72, 0.68]);
        return true;
      }
      case 'koule': {
        fx.boom(x, h, z, 0.55 + splash * 0.3, !air, 1);
        for (let i = 0; i < 5; i++) fx.chunk(x + rr(-0.4, 0.4), h + 0.2, z + rr(-0.4, 0.4), 1.2, 1);
        return true;
      }
      case 'prach': {
        this.mist(x, h + 0.2, z, splash * 0.6, 6, [0.4, 0.27, 0.36], 0.8);
        for (let i = 0; i < 6; i++) r.emit(6, x + rr(-1, 1), h + rr(0, 1), z + rr(-1, 1), rr(-0.4, 0.4), rr(-0.1, 0.4), rr(-0.4, 0.4), rr(0.8, 1.6), 0.05, 0.02, 1.8, 1.2, 0.5, 0.5, 0.1, 0.6);
        return true;
      }
      case 'bodec': {
        r.emit(2, x, h, z, 0, 0, 0, 0.12, s, s * 0.6, 1.6, 1.3, 0.8);
        this.drops(x, h, z, 5, 2.4, BONE, 0.06);
        this.mist(x, h, z, s * 0.7, 2, [0.5, 0.42, 0.3]);
        return true;
      }
      default: return false;
    }
  }

  /** Death of something alive: it bursts, no fire. */
  goo(x: number, h: number, z: number, size: number, big: boolean, ground: boolean): void {
    const { r, fx } = this;
    if (!fx.near(x, z, 8)) return;
    const n = Math.min(26, 5 + size * 9);
    r.emit(2, x, h + size * 0.3, z, 0, 0, 0, 0.18, size * 1.6, size, HONEY[0] * 0.7, HONEY[1] * 0.9, HONEY[2]);
    this.drops(x, h + size * 0.35, z, n, 2 + size * 1.7, [1.5, 1.5, 0.2], 0.07 + size * 0.05);
    this.mist(x, h + size * 0.3, z, size * 0.9, Math.min(9, 2 + size * 3), [0.4, 0.4, 0.14]);
    if (ground) { r.splat(x, z, size * 1.1, R() * 6, 0.3, 0, 0); if (size > 0.7) fx.dust(x, z, size * 0.7, 4); }
    if (this.shards.length && fx.cam.dist < 80) for (let i = 0; i < Math.min(12, size * 4); i++) fx.chunk(x + rr(-size, size) * 0.5, h + rr(0, size * 0.5), z + rr(-size, size) * 0.5, size * 0.8, 0, this.shards[Math.floor(R() * this.shards.length)]);
    if (big) {
      for (let i = 0; i < 7; i++) fx.at(0.12 + i * 0.16 + R() * 0.1, () => { const X = x + rr(-size, size), Z = z + rr(-size, size); this.drops(X, h + rr(0, size), Z, 14, 4.5, [1.4, 1.7, 0.2], 0.12); this.mist(X, h + rr(0, size), Z, size * 0.6, 4, [0.4, 0.42, 0.12]); r.emit(2, X, h + size * 0.4, Z, 0, 0, 0, 0.25, size, size * 0.5, 1.6, 1.8, 0.3); });
      fx.bump(x, z, 0.5);
    }
  }

  /** Acid breath and spray. */
  spray(x: number, y: number, z: number, dx: number, dz: number, range: number): void {
    const { r, fx } = this;
    if (!fx.near(x, z)) return;
    const n = fx.cam.dist > 60 ? 2 : 4;
    for (let i = 0; i < n; i++) { const v = range * rr(1.5, 2.1), a = rr(-0.14, 0.14), c = Math.cos(a), s = Math.sin(a); r.emit(3, x, y, z, (dx * c - dz * s) * v, rr(-0.3, 0.8), (dx * s + dz * c) * v, rr(0.42, 0.7), 0.12, 0.07, ACID[0], ACID[1], ACID[2], 1.1, 3); r.emit(5, x, y, z, (dx * c - dz * s) * v, rr(-0.4, 0.3), (dx * s + dz * c) * v, rr(0.5, 0.8), 0.1, rr(0.6, 1.1), 0.36, 0.55, 0.08, 1.3, 0, 0.2); }
    if (R() < 0.3) fx.lamp(x + dx * range * 0.5, y + 0.4, z + dz * range * 0.5, range, [0.5, 1.2, 0.12], 0.9, 0.14);
  }

  /** Threads that jump from one victim to the next. */
  web(p: readonly number[]): void {
    for (let i = 3; i < p.length; i += 3) for (let k = 0; k < 2; k++) this.fx.ray(p[i - 3] + rr(-0.1, 0.1), p[i - 2], p[i - 1] + rr(-0.1, 0.1), p[i] + rr(-0.3, 0.3), p[i + 1] + rr(-0.2, 0.2), p[i + 2] + rr(-0.3, 0.3), SILK, 0.02, 0.5, 0);
  }

  /** A puddle of acid or a cloud of dust that stays on the ground. */
  pool(f: { x: number; y: number; r: number; t: number; k: number }, dt: number): void {
    const { r, fx } = this, h = r.sample(f.x, f.y), k = Math.min(1, f.t / 30), far = fx.cam.dist > 60;
    if (f.k === 1) {
      r.disc(f.x, f.y, f.r * 1.15, 8, 0.42, 0.95, 0.06, 0.85 * k, 0, 0.05, (f.x * 3.7 + f.y) % 6.28);
      r.disc(f.x, f.y, f.r * 1.9, 1, 0.45, 1.1, 0.08, 0.3 * k, 0, 0.05);
      if (!far && R() < dt * 5 * f.r) { const a = R() * 6.28, q = Math.sqrt(R()) * f.r * 0.8; r.emit(3, f.x + Math.cos(a) * q, h + 0.08, f.y + Math.sin(a) * q, rr(-0.3, 0.3), rr(0.6, 1.5), rr(-0.3, 0.3), rr(0.3, 0.6), 0.06, 0.04, ACID[0], ACID[1], ACID[2], 0.4, 5); }
      if (R() < dt * 2 * f.r) { const a = R() * 6.28, q = R() * f.r; r.emit(5, f.x + Math.cos(a) * q, h + 0.1, f.y + Math.sin(a) * q, 0, rr(0.3, 0.7), 0, rr(0.9, 1.6), 0.12, rr(0.4, 0.8), 0.34, 0.48, 0.12, 0.5, 0, 0.6); }
    } else {
      let n = dt * 5 * f.r * (far ? 0.4 : 1);
      while (n > 0 && (n > 1 || R() < n)) { n--; const a = R() * 6.28, q = Math.sqrt(R()) * f.r; r.emit(5, f.x + Math.cos(a) * q, h + rr(0.1, 0.7), f.y + Math.sin(a) * q, rr(-0.3, 0.3), rr(0, 0.25), rr(-0.3, 0.3), rr(1.2, 2.2), 0.3, rr(0.8, 1.3), 0.38 * k, 0.26 * k, 0.34 * k, 0.4, 0, 0.3); }
      if (!far && R() < dt * 6) r.emit(6, f.x + rr(-1, 1) * f.r, h + rr(0.1, 1), f.y + rr(-1, 1) * f.r, rr(-0.3, 0.3), 0.15, rr(-0.3, 0.3), 1.2, 0.045, 0.02, 1.8, 1.1, 0.4, 0.4, 0, 0.4);
    }
  }

  /** The Swarm comes down from the sky and gnaws at everything. `el` seconds since it was called, `left` seconds to its end. */
  cloud(x: number, z: number, rad: number, el: number, left: number, dt: number, my: boolean): void {
    const { r, fx } = this, h = r.sample(x, z), k = Math.min(1, el / 1.6) * Math.min(1, left / 1.5), t = r.time;
    r.disc(x, z, rad, 2, my ? 0.9 : 1.4, my ? 0.95 : 0.35, 0.2, 0.8, 0.1, 0.14);
    if (!fx.near(x, z, rad + 6)) return;
    const down = Math.min(1, el / 1.5), n = 210 * dt * k * (fx.cam.dist > 70 ? 0.5 : 1);
    for (let i = 0; i < n || R() < n - i; i++) {
      if (i > n) break;
      const a = R() * 6.28, q = Math.sqrt(R()) * rad, y = h + rr(0.2, 2.6) + (1 - down) * 14, w = 3.4 + (rad - q) * 0.6;
      r.emit(6, x + Math.cos(a) * q, y, z + Math.sin(a) * q, -Math.sin(a) * w + rr(-1.5, 1.5), rr(-0.7, 0.7) - (1 - down) * 8, Math.cos(a) * w + rr(-1.5, 1.5), rr(0.5, 1), rr(0.05, 0.1), 0.05, 0.05, 0.035, 0.02, 0.2, 0, 0);
    }
    // Dark smoke of bodies, spinning.
    for (let i = 0; i < 26 * dt * k || R() < 26 * dt * k - i; i++) { if (i > 2) break; const a = R() * 6.28, q = Math.sqrt(R()) * rad * 0.9; r.emit(0, x + Math.cos(a) * q, h + rr(0.4, 1.8), z + Math.sin(a) * q, -Math.sin(a) * 3.2, rr(-0.2, 0.4), Math.cos(a) * 3.2, rr(0.7, 1.2), 0.5, rr(1, 1.7), 0.07, 0.05, 0.03, 0.5, 0, 0); }
    if (R() < dt * 9 * k) { const a = t * 3 + R() * 3, q = R() * rad; fx.sparks(x + Math.cos(a) * q, h + 0.5, z + Math.sin(a) * q, 3, 2, [2, 1.3, 0.5]); }
  }

  /** Wounds drip. */
  bleed(x: number, h: number, z: number, w: number): void { this.r.emit(3, x + rr(-w, w), h, z + rr(-w, w), rr(-0.4, 0.4), rr(0.2, 1.2), rr(-0.4, 0.4), rr(0.4, 0.8), 0.07, 0.05, 1.2, 1.4, 0.2, 0.5, 9); }
}
