// Effects of the Rust: nails, clouds of rust, cold fire, chains, wrecks that get up, bells, trucks that unfold and the day when all of them rise.
import type { WeaponDef } from '../sim/defs.js';
import { Proj } from '../sim/defs.js';
import type { Ev } from '../sim/world.js';
import type { Fx } from './fx.js';
import type { Renderer } from './renderer.js';
import type { C3 } from './shine.js';

const R = Math.random;
const rr = (a: number, b: number): number => a + (b - a) * R();
/** Cold light of the dead, rust in the air, sparks from old iron. */
const GHOST: C3 = [0.16, 1.5, 0.52], RUST: C3 = [0.36, 0.15, 0.058], IRON: C3 = [2.6, 1.35, 0.5];
const k3 = (c: C3, k: number): C3 => [c[0] * k, c[1] * k, c[2] * k];

export class Rust {
  /** Bent sheets that fly around. */
  sheets: number[] = [];
  constructor(readonly r: Renderer, readonly fx: Fx) {}

  /** Little lights that climb and go out. */
  motes(x: number, y: number, z: number, n: number, w: number, up = 1, k = 1): void {
    if (this.fx.cam.dist > 85) return;
    for (let i = Math.ceil(n * (this.fx.cam.dist > 55 ? 0.5 : 1)); i > 0; i--) this.r.emit(6, x + rr(-w, w), y + rr(0, 0.3), z + rr(-w, w), rr(-0.25, 0.25), rr(0.3, 1.2) * up, rr(-0.25, 0.25), rr(0.6, 1.5), rr(0.03, 0.06), 0.012, GHOST[0] * k, GHOST[1] * k, GHOST[2] * k, 0.3, -0.2, 0.3);
  }
  /** A chimney breathes: a lick of cold fire, then grey-green smoke. */
  puff(x: number, y: number, z: number, s: number): void {
    const { r } = this, k = rr(0.7, 1.2);
    r.emit(2, x, y + s * 0.1, z, 0, 0.5, 0, 0.4, s * 0.75, s * 0.4, GHOST[0] * 0.3, GHOST[1] * 0.3, GHOST[2] * 0.3);
    r.emit(5, x, y, z, 0.1, rr(0.7, 1.1), 0, rr(2, 3.4), s * 0.34, s * 1.7, 0.13 * k, 0.17 * k, 0.13 * k, 0.25, -0.02, 1);
    if (R() < 0.3) this.motes(x, y, z, 1, s * 0.2, 1.4);
  }
  /** Fog with light in it. */
  private fog(x: number, y: number, z: number, s: number, n: number, k = 1): void {
    for (let i = n; i > 0; i--) { const a = R() * 6.28, v = rr(0.1, 0.6) * s; this.r.emit(5, x + Math.cos(a) * s * 0.4, y, z + Math.sin(a) * s * 0.4, Math.cos(a) * v, rr(0.15, 0.6), Math.sin(a) * v, rr(0.8, 1.7), s * 0.35, s * rr(0.8, 1.3), 0.1 * k, 0.42 * k, 0.19 * k, 1.4, -0.05, 0.5); }
  }
  /** Rust in the air. */
  private powder(x: number, y: number, z: number, s: number, n: number, up = 0.4): void {
    for (let i = n; i > 0; i--) { const a = R() * 6.28, v = rr(0.2, 1.1) * s, k = rr(0.7, 1.2); this.r.emit(5, x + Math.cos(a) * s * 0.3, y, z + Math.sin(a) * s * 0.3, Math.cos(a) * v, rr(0.05, up), Math.sin(a) * v, rr(0.8, 1.7), s * 0.35, s * rr(0.8, 1.3), RUST[0] * k, RUST[1] * k, RUST[2] * k, 1.7, 0.02, 0.4); }
  }
  private flakes(x: number, y: number, z: number, n: number, v: number): void { if (this.fx.cam.dist < 70) for (let i = n; i > 0; i--) this.r.emit(6, x + rr(-0.3, 0.3), y, z + rr(-0.3, 0.3), rr(-v, v), rr(0.3, 1.4) * v, rr(-v, v), rr(0.5, 1.1), rr(0.03, 0.07), 0.03, 0.42, 0.18, 0.07, 1.4, 5, 0.2); }
  private scrap(x: number, y: number, z: number, n: number, s: number): void { if (this.sheets.length && this.fx.cam.dist < 85) for (let i = 0; i < n; i++) this.fx.chunk(x + rr(-s, s) * 0.5, y + rr(0, s * 0.5), z + rr(-s, s) * 0.5, s, 0, this.sheets[Math.floor(R() * this.sheets.length)], 11 + 192); }

  /** A weapon with its own look fires. */
  shot(d: WeaponDef, e: Ev): boolean {
    const { r, fx } = this, x = e.x, z = e.y, h = e.z, dx = e.x2 - x, dz = e.y2 - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, near = fx.cam.dist < 60;
    switch (d.skin) {
      case 'hreb': {
        if (R() < 0.8) fx.tracer(x, h, z, e.x2 + rr(-0.2, 0.2), e.z2 + rr(-0.2, 0.2), e.y2 + rr(-0.2, 0.2), [1.9, 1.15, 0.55], d.proj === Proj.Flak ? 0.04 : 0.028);
        if (d.proj === Proj.Flak) { const ox = rr(-0.6, 0.6), oy = rr(-0.4, 0.4), oz = rr(-0.6, 0.6); this.powder(e.x2 + ox, e.z2 + oy, e.y2 + oz, 0.45, 2); fx.sparks(e.x2 + ox, e.z2 + oy, e.y2 + oz, 4, 2.6, IRON); r.emit(2, e.x2 + ox, e.z2 + oy, e.y2 + oz, 0, 0, 0, 0.1, 0.5, 0.3, 2, 1.1, 0.4); }
        else if (near && R() < 0.5) { fx.sparks(e.x2, e.z2, e.y2, 2, 1.8, IRON); if (R() < 0.3) this.flakes(e.x2, e.z2, e.y2, 1, 0.8); }
        if (near && R() < 0.4) r.emit(5, x, h, z, ux * 1.6, 0.15, uz * 1.6, 0.35, 0.05, 0.22, 0.34, 0.3, 0.26, 2, 0, 0);
        break;
      }
      case 'duch': {
        if (d.proj === Proj.Bullet) {
          // A thread of cold fire that writhes on the way.
          const n = 4, w = 0.03 + Math.min(0.05, d.dmg / 600), pts = [x, h, z];
          for (let i = 1; i < n; i++) { const t = i / n, j = l * 0.045; pts.push(x + dx * t + rr(-j, j), h + (e.z2 - h) * t + rr(-j, j), z + dz * t + rr(-j, j)); }
          pts.push(e.x2, e.z2, e.y2);
          fx.rays.push({ p: pts, w, kind: 2, c: k3(GHOST, 0.8), t: 0, life: 0.16, jag: 0.03 });
          r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.14, 0.55, 0.3, GHOST[0], GHOST[1], GHOST[2]);
          if (near && R() < 0.6) this.motes(e.x2, e.z2, e.y2, 2, 0.2, 0.8);
          if (R() < 0.15) fx.lamp(e.x2, e.z2 + 0.4, e.y2, 2.4, k3(GHOST, 0.6), 0.7, 0.16);
        } else { r.emit(2, x, h, z, 0, 0, 0, 0.16, 0.95, 0.45, GHOST[0], GHOST[1], GHOST[2]); this.fog(x, h, z, 0.45, 2, 1.2); if (R() < 0.4) fx.lamp(x, h, z, 3.4, k3(GHOST, 0.7), 0.7, 0.15); }
        break;
      }
      case 'zelezo': {
        const s = Math.min(1.8, 0.45 + d.dmg / 110);
        if (!near && R() < 0.6) break;
        fx.sparks(e.x2 + rr(-0.2, 0.2) * s, e.z2 + rr(-0.1, 0.2), e.y2 + rr(-0.2, 0.2) * s, 3 + s * 4, 2 + s * 1.4, IRON);
        if (d.dmg > 40) { r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.08, 0.5 * s, 0.3 * s, 2.4, 1.4, 0.6); if (R() < 0.4) this.flakes(e.x2, e.z2, e.y2, 3, 1.6); }
        break;
      }
      case 'kosa': {
        // The scythe draws a wide half circle low over the ground.
        const a0 = Math.atan2(uz, ux), cx = e.x2 - ux * 1.7, cz = e.y2 - uz * 1.7;
        let px = 0, py = 0, pz = 0;
        for (let i = 0; i <= 9; i++) { const t = i / 9, a = a0 + (t - 0.5) * 3.0, qx = cx + Math.cos(a) * 2.7, qz = cz + Math.sin(a) * 2.7, qy = h * 0.35 + e.z2 * 0.65 + 0.3 - Math.sin(t * 3.14) * 0.3; if (i) fx.ray(px, py, pz, qx, qy, qz, k3(GHOST, 1.1), 0.18 * Math.sin(t * 3.1) + 0.03, 0.18 + t * 0.14); px = qx; py = qy; pz = qz; }
        fx.dust(e.x2, e.y2, 1.5, 10); fx.sparks(e.x2, e.z2, e.y2, 16, 5, IRON); this.motes(e.x2, e.z2, e.y2, 10, 1.4, 1.3); fx.bump(e.x2, e.y2, 0.16); fx.lamp(e.x2, e.z2 + 1, e.y2, 7, k3(GHOST, 0.6), 1, 0.24);
        break;
      }
      case 'hak': this.powder(x, h, z, 0.45, 4, 0.8); fx.sparks(x, h, z, 6, 2.6, IRON); break;
      case 'rez': if (d.proj === Proj.Arty) { this.powder(x, h, z, 0.7, 6, 1.4); r.emit(2, x, h, z, 0, 0, 0, 0.16, 1.1, 0.5, 1.6, 0.8, 0.25); fx.sparks(x, h, z, 5, 3, IRON); } break;
      case 'lebka': r.emit(2, x, h, z, 0, 0, 0, 0.22, 2, 0.9, GHOST[0], GHOST[1], GHOST[2]); this.motes(x, h, z, 8, 0.4, 1.4); fx.lamp(x, h, z, 6, k3(GHOST, 0.8), 1.1, 0.2); break;
      case 'vrak': fx.dust(x, z, 1.4, 9); this.flakes(x, h, z, 8, 2.4); fx.bump(x, z, 0.12); break;
      case 'chrtan': {
        // Everything near is dragged into the gullet.
        for (let i = 0; i < 16; i++) { const a = R() * 6.28, q = rr(1.5, 5), X = x + ux * 1.5 + Math.cos(a) * q, Z = z + uz * 1.5 + Math.sin(a) * q; r.emit(i % 2 ? 5 : 6, X, r.sample(X, Z) + rr(0.1, 1), Z, (x - X) * 2.4, rr(0, 0.6), (z - Z) * 2.4, 0.4, i % 2 ? 0.35 : 0.06, i % 2 ? 0.8 : 0.02, i % 2 ? RUST[0] : GHOST[0], i % 2 ? RUST[1] : GHOST[1], i % 2 ? RUST[2] : GHOST[2], 0, 0, 0); }
        r.emit(4, x + ux, h * 0.5 + r.sample(x, z) * 0.5 + 0.3, z + uz, 0, 0, 0, 0.3, 4.4, 0.3, 0.3, 1.2, 0.5, 0); fx.bump(x, z, 0.12); fx.lamp(x + ux, h, z + uz, 5, k3(GHOST, 0.7), 1, 0.22);
        break;
      }
      case 'sud': break;
      default: return false;
    }
    return true;
  }

  /** Its projectile lands. */
  hit(d: WeaponDef, x: number, h: number, z: number, splash: number, air: boolean): boolean {
    const { r, fx } = this;
    switch (d.skin) {
      case 'rez': {
        r.emit(2, x, h + 0.2, z, 0, 0, 0, 0.18, splash, splash * 0.5, 1.5, 0.7, 0.2);
        this.powder(x, h + 0.2, z, splash * 0.7, 9, 0.9); this.flakes(x, h + 0.2, z, 8, 2.4); this.scrap(x, h, z, 2, 0.7);
        if (!air) { r.splat(x, z, splash, R() * 6, 0.3, 0, 0); r.emit(4, x, r.sample(x, z) + 0.12, z, 0, 0, 0, 0.4, 0.3, splash * 1.5, 0.8, 0.38, 0.12, 0); }
        return true;
      }
      case 'hak': fx.sparks(x, h, z, 12, 4, IRON); r.emit(2, x, h, z, 0, 0, 0, 0.1, 0.9, 0.5, 2.6, 1.4, 0.5); this.powder(x, h, z, 0.5, 3); return true;
      case 'duch': {
        fx.load = Math.min(1, fx.load + 0.02);
        const b = 1 - fx.load * 0.6, s = 0.5 + splash * 0.6;
        r.emit(2, x, h + 0.1, z, 0, 0, 0, 0.2, s * 1.9, s, GHOST[0] * b, GHOST[1] * b, GHOST[2] * b); this.motes(x, h, z, 7, s * 0.6, 1.4); this.fog(x, h + 0.1, z, s * 0.8, 2, 1.2);
        if (!air) { r.splat(x, z, s, R() * 6, 0.25, 0, 0); r.emit(4, x, r.sample(x, z) + 0.12, z, 0, 0, 0, 0.3, 0.2, s * 1.6, 0.2, 0.9, 0.35, 0); }
        if (R() < 0.45) fx.lamp(x, h + 0.5, z, 2 + s * 2.6, k3(GHOST, 0.7), 0.9, 0.22);
        return true;
      }
      case 'lebka': {
        const s = 0.7 + splash * 0.45;
        r.emit(2, x, h + 0.2, z, 0, 0, 0, 0.26, s * 2.4, s * 1.2, GHOST[0], GHOST[1], GHOST[2]); this.motes(x, h, z, 16, s, 2); this.fog(x, h + 0.2, z, s * 1.1, 5, 1.6); fx.sparks(x, h + 0.2, z, 8, 5, [1, 2.4, 1]);
        if (!air) { fx.dust(x, z, s, 5); r.splat(x, z, s * 1.2, R() * 6, 0.45, 0, 0); r.emit(4, x, r.sample(x, z) + 0.13, z, 0, 0, 0, 0.4, 0.3, s * 2.4, 0.3, 1.5, 0.55, 0); }
        fx.lamp(x, h + 1, z, 3 + s * 3.4, k3(GHOST, 0.9), 1.2, 0.36); fx.bump(x, z, 0.08);
        return true;
      }
      case 'sud': fx.boom(x, h, z, 0.45 + splash * 0.34, !air, 0.4); this.powder(x, h + 0.2, z, splash * 0.6, 5, 0.8); this.scrap(x, h, z, 2, 0.8); return true;
      case 'vrak': fx.boom(x, h, z, 0.6 + splash * 0.3, !air, 0.2); fx.dust(x, z, splash, 12); this.scrap(x, h, z, 8, 1.4); this.powder(x, h + 0.3, z, splash * 0.8, 6, 1); fx.bump(x, z, 0.3); return true;
      case 'zelezo': case 'kosa': case 'chrtan': return true;
      default: return false;
    }
  }

  /** Spray of rust. */
  spray(x: number, y: number, z: number, dx: number, dz: number, range: number): void {
    const { r, fx } = this;
    if (!fx.near(x, z)) return;
    const down = dx * dx + dz * dz < 0.01;
    for (let i = fx.cam.dist > 60 ? 2 : 4; i > 0; i--) {
      const v = range * rr(1.5, 2.1), a = rr(-0.15, 0.15), c = Math.cos(a), s = Math.sin(a), k = rr(0.7, 1.3);
      r.emit(5, x, y, z, (dx * c - dz * s) * v, down ? -2 : rr(-0.4, 0.4), (dx * s + dz * c) * v, rr(0.45, 0.75), 0.14, rr(0.6, 1), RUST[0] * k * 1.3, RUST[1] * k * 1.3, RUST[2] * k * 1.3, 1.1, 0.4, 0);
      if (i % 2) r.emit(3, x, y, z, (dx * c - dz * s) * v, rr(-0.2, 0.9), (dx * s + dz * c) * v, rr(0.35, 0.6), 0.07, 0.04, 1.5, 0.62, 0.16, 1, 4);
    }
    if (R() < 0.3) r.splat(x + dx * range * rr(0.6, 1), z + dz * range * rr(0.6, 1), 0.7, R() * 6, 0.05, 0, 0);
  }
  /** Rain of rust from an airship. */
  rain(x: number, y: number, z: number, w: number): void {
    const { r, fx } = this;
    if (!fx.near(x, z)) return;
    for (let i = fx.cam.dist > 60 ? 2 : 5; i > 0; i--) { const X = x + rr(-w, w), Z = z + rr(-w, w), k = rr(0.7, 1.3); r.emit(3, X, y, Z, rr(-0.3, 0.3), rr(-5, -3), rr(-0.3, 0.3), 0.6, 0.07, 0.05, 1.3, 0.56, 0.15, 0.3, 4); if (i % 2) r.emit(5, X, y - 0.4, Z, 0, -2.4, 0, 0.9, 0.2, rr(0.6, 1), RUST[0] * k, RUST[1] * k, RUST[2] * k, 0.8, 0.2, 0.2); }
    if (R() < 0.4) r.splat(x + rr(-w, w), z + rr(-w, w), 0.8, R() * 6, 0.05, 0, 0);
  }

  /** The chain between a harpoon and its launcher; `s` from 0 to 1 how tight. */
  chain(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sag: number): void {
    const { r, fx } = this, n = fx.cam.dist > 60 ? 4 : 8, w = Math.max(0.045, fx.cam.dist * 0.0012);
    let px = x0, py = y0, pz = z0;
    for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z = z0 + (z1 - z0) * t; r.beam(px, py, pz, x, y, z, w, 1, 0.55, 0.42, 0.32, 0.8); px = x; py = y; pz = z; }
  }
  /** It goes tight and somebody flies out of the line. */
  yank(x: number, h: number, z: number, x2: number, h2: number, z2: number, sx: number, sh: number, sz: number): void {
    const { fx } = this;
    fx.ray(sx, sh, sz, x2, h2, z2, [0.9, 0.7, 0.5], 0.035, 0.4, 1);
    for (let i = 0; i < 5; i++) { const t = i / 5; fx.dust(x + (x2 - x) * t, z + (z2 - z) * t, 0.5, 2); }
    fx.sparks(x2, h2, z2, 6, 2.4, IRON);
  }

  /** The hearse works on a wreck: light drips out of its lantern into it. */
  lift(x: number, h: number, z: number, x2: number, h2: number, z2: number): void {
    const { r, fx } = this;
    if (!fx.near(x2, z2) || fx.cam.dist > 90) return;
    const mx = (x + x2) / 2 + rr(-0.4, 0.4), mz = (z + z2) / 2 + rr(-0.4, 0.4), mh = Math.max(h, h2) + 0.35;
    fx.ray(x, h, z, mx, mh, mz, k3(GHOST, 0.45), 0.025, 0.5); fx.ray(mx, mh, mz, x2, h2, z2, k3(GHOST, 0.45), 0.025, 0.5);
    this.motes(x2, h2 - 0.2, z2, 5, 0.5, 1.2); r.emit(2, x2, h2, z2, 0, 0, 0, 0.5, 1.2, 0.8, GHOST[0] * 0.35, GHOST[1] * 0.35, GHOST[2] * 0.35);
    r.emit(4, x2, r.sample(x2, z2) + 0.1, z2, 0, 0, 0, 0.6, 1.3, 0.3, 0.12, 0.6, 0.24, 0);
  }
  /** It stands up. */
  rise(x: number, z: number, h: number, s: number): void {
    const { r, fx } = this;
    if (!fx.near(x, z, 4)) return;
    fx.ray(x, h, z, x, h + 2.6 + s * 2.4, z, k3(GHOST, 0.7), 0.12 + s * 0.14, 0.5);
    r.emit(4, x, r.sample(x, z) + 0.12, z, 0, 0, 0, 0.5, 0.2, s * 2.8, 0.2, 1.1, 0.42, 0);
    fx.dust(x, z, 0.5 + s * 0.5, 5); this.motes(x, h, z, 8 + s * 8, s * 0.9, 2); this.fog(x, h + 0.1, z, 0.4 + s * 0.6, 3, 1.3); this.flakes(x, h + s * 0.4, z, 6, 1.6);
    // Pieces jump back to where they belong.
    if (fx.cam.dist < 60) for (let i = 0; i < 6; i++) { const a = R() * 6.28, q = s * rr(1, 1.9); r.emit(3, x + Math.cos(a) * q, h + 0.1, z + Math.sin(a) * q, -Math.cos(a) * q * 2.2, rr(1.6, 3), -Math.sin(a) * q * 2.2, 0.4, 0.09, 0.05, 0.8, 0.5, 0.25, 0, 7); }
    fx.lamp(x, h + 1, z, 2.6 + s * 2.4, k3(GHOST, 0.7), 0.9, 0.5);
  }
  /** Its time is over: it falls apart where it stands. */
  crumble(x: number, h: number, z: number, s: number): void {
    const { r, fx } = this;
    if (!fx.near(x, z, 4)) return;
    this.powder(x, h + s * 0.5, z, s * 0.9, 4 + s * 4, 0.6); this.flakes(x, h + s * 0.6, z, 6 + s * 6, 1.6); this.scrap(x, h + s * 0.3, z, Math.min(6, 2 + s * 2), 0.6 + s * 0.3); this.motes(x, h + 0.3, z, 6, s * 0.7, 2.4);
    r.splat(x, z, s, R() * 6, 0.18, 0, 0);
  }
  /** One of their own is destroyed. */
  death(x: number, h: number, z: number, s: number, big: boolean, ground: boolean): void {
    const { r, fx } = this;
    fx.wreck(x, h, z, s, big, !ground);
    if (!fx.near(x, z, 8)) return;
    this.powder(x, h + s * 0.4, z, s, 4 + s * 3, 0.9); this.scrap(x, h + s * 0.3, z, Math.min(12, 3 + s * 4), 0.6 + s * 0.5); this.motes(x, h + s * 0.5, z, 8 + s * 6, s, 2.4);
    r.emit(2, x, h + s * 0.6, z, 0, 1.4, 0, 0.5, s * 1.4, s * 0.6, GHOST[0] * 0.5, GHOST[1] * 0.5, GHOST[2] * 0.5);
    if (big) for (let i = 0; i < 6; i++) fx.at(0.2 + i * 0.2, () => { const X = x + rr(-s, s), Z = z + rr(-s, s); this.motes(X, h + rr(0, s), Z, 14, s * 0.4, 3); this.scrap(X, h + 1, Z, 4, 1.6); });
  }
  /** Smoke of a badly damaged one: rust flakes off it and its light leaks out. */
  leak(x: number, h: number, z: number, w: number, k: number): void {
    if (R() < 0.3 + k * 0.4) this.powder(x + rr(-w, w), h, z + rr(-w, w), 0.25 + w * 0.5, 1, 0.8);
    if (R() < k) this.motes(x, h, z, 1 + k * 2, w, 1.4);
  }
  /** A machine that rust eats. */
  itch(x: number, h: number, z: number, w: number): void { if (R() < 0.5) this.flakes(x + rr(-w, w), h, z + rr(-w, w), 1, 0.5); if (R() < 0.25) this.r.emit(5, x + rr(-w, w), h, z + rr(-w, w), 0, 0.3, 0, 1, 0.12, 0.45, RUST[0], RUST[1], RUST[2], 0.6, 0, 0.6); }

  /** The bell: a ring of cold light rolls over the ground. */
  toll(x: number, h: number, z: number, rad: number): void {
    const { r, fx } = this, g = r.sample(x, z);
    for (let i = 0; i < 3; i++) fx.at(i * 0.18, () => { r.emit(4, x, g + 0.16 + i * 0.2, z, 0, 0, 0, 1, 0.4, rad * 1.12, 0.1 - i * 0.025, 0.75 - i * 0.2, 0.27 - i * 0.07, 0); });
    r.emit(2, x, h, z, 0, 0, 0, 0.5, 2.6, 1.6, GHOST[0], GHOST[1], GHOST[2]); fx.lamp(x, h, z, rad * 1.3, k3(GHOST, 0.8), 1.4, 0.8); fx.bump(x, z, 0.1);
  }
  /** Building folds up or unfolds: clatter, sparks and a cloud of dust. */
  clatter(x: number, h: number, z: number, w: number): void {
    const { fx } = this;
    if (!fx.near(x, z, 5)) return;
    fx.dust(x, z, w * 0.42, 7); fx.sparks(x, h + 0.3, z, 7, 2.6, IRON); this.powder(x, h + 0.2, z, w * 0.4, 4, 0.7); this.scrap(x, h, z, Math.min(5, w), 0.6); this.motes(x, h + 0.2, z, 5, w * 0.4, 1.6);
  }
  /** A soul leaves the wreck. */
  soul(x: number, h: number, z: number): void { const { r, fx } = this; if (!fx.near(x, z)) return; r.emit(2, x, h + 0.4, z, 0, 1.6, 0, 0.5, 1.3, 0.5, GHOST[0], GHOST[1], GHOST[2]); this.motes(x, h, z, 9, 0.35, 2.6); fx.ray(x, h, z, x, h + 2.4, z, k3(GHOST, 0.5), 0.05, 0.4); }

  /** A cloud of rust that hangs over the ground. */
  cloud(f: { x: number; y: number; r: number; t: number }, dt: number): void {
    const { r, fx } = this, h = r.sample(f.x, f.y), k = Math.min(1, f.t / 30), far = fx.cam.dist > 60;
    let n = dt * 6 * f.r * (far ? 0.4 : 1);
    while (n > 0 && (n > 1 || R() < n)) { n--; const a = R() * 6.28, q = Math.sqrt(R()) * f.r, c = rr(0.75, 1.15) * k; r.emit(5, f.x + Math.cos(a) * q, h + rr(0.1, 0.8), f.y + Math.sin(a) * q, rr(-0.3, 0.3), rr(0, 0.25), rr(-0.3, 0.3), rr(1.2, 2.2), 0.3, rr(0.8, 1.35), RUST[0] * c, RUST[1] * c, RUST[2] * c, 0.4, 0, 0.3); }
    if (!far && R() < dt * 8) this.flakes(f.x + rr(-1, 1) * f.r, h + rr(0.4, 1.2), f.y + rr(-1, 1) * f.r, 1, 0.4);
  }

  /** Judgement day: `el` seconds since the horn sounded, `left` to the moment when they rise. */
  doom(x: number, z: number, rad: number, el: number, left: number, dt: number): void {
    const { r, fx } = this, h = r.sample(x, z), k = Math.min(1, el / 1.2), t = r.time;
    r.disc(x, z, rad, 0, 0.35, 1.9, 0.7, 0.9 * k, 0.09, 0.12); r.disc(x, z, rad * k, 1, 0.1, 0.62, 0.24, 0.6 * k, 0, 0.07);
    for (let i = 0; i < 3; i++) { const q = ((t * 0.45 + i / 3) % 1); r.disc(x, z, rad * (1 - q), 0, 0.3, 1.5, 0.55, 0.6 * k * q, 0.05, 0.13); }
    if (!fx.near(x, z, rad + 4)) return;
    // Light breaks out of cracks, everywhere at once.
    for (let i = 0; i < 60 * dt * k || R() < 60 * dt * k - i; i++) { if (i > 4) break; const a = R() * 6.28, q = Math.sqrt(R()) * rad, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, H = r.sample(X, Z); fx.ray(X, H, Z, X + rr(-0.2, 0.2), H + rr(0.8, 2.6) * k, Z + rr(-0.2, 0.2), k3(GHOST, 0.55), 0.03, 0.35); if (R() < 0.5) this.motes(X, H, Z, 2, 0.3, 2); }
    if (R() < dt * 14) { const a = R() * 6.28, q = Math.sqrt(R()) * rad; fx.dust(x + Math.cos(a) * q, z + Math.sin(a) * q, 0.7, 3); }
    if (R() < dt * 5) fx.lamp(x + rr(-4, 4), h + 1, z + rr(-4, 4), 8, k3(GHOST, 0.6), 0.9, 0.5);
    fx.bump(x, z, 0.1 + 0.16 * k);
    if (left < 0.75 && left + dt >= 0.75) {
      fx.ray(x, h, z, x, h + 40, z, k3(GHOST, 1), 1.3, 0.9); r.emit(4, x, h + 0.3, z, 0, 0, 0, 0.9, 0.5, rad * 1.7, 0.5, 2.6, 1, 0); fx.lamp(x, h + 3, z, rad * 2.4, GHOST, 3, 1); fx.bump(x, z, 0.9);
      for (let i = 0; i < 16; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * rad; fx.dust(x + Math.cos(a) * q, z + Math.sin(a) * q, 1, 4); this.scrap(x + Math.cos(a) * q, h, z + Math.sin(a) * q, 2, 1.2); }
    }
  }
}
