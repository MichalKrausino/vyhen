// Explosions, muzzle flashes, trails and everything else that burns.
import type { Renderer } from './renderer.js';
import type { Camera } from './camera.js';

interface Lamp { x: number; y: number; z: number; r: number; c: [number, number, number]; k: number; t: number; life: number }
interface Ray { p: number[]; w: number; kind: number; c: [number, number, number]; t: number; life: number; jag: number }
export interface Chunk { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; b: number; va: number; s: number; t: number; heat: number; mesh: number; team: number }
interface Later { t: number; f: () => void }

const R = Math.random;
const rr = (a: number, b: number): number => a + (b - a) * R();
/** Colours in linear light. */
const ORANGE: [number, number, number] = [2.6, 0.9, 0.18], WHITE: [number, number, number] = [3.2, 2.4, 1.5], BLUE: [number, number, number] = [0.4, 1.3, 3.2];

export class Fx {
  lamps: Lamp[] = [];
  rays: Ray[] = [];
  chunks: Chunk[] = [];
  later: Later[] = [];
  /** Screen shake requests are scaled by distance to the view. */
  shake = 0;
  shakeOn = true;
  /** Softer flashes for people who asked their system for less motion. */
  calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  white = 0;
  chunkMeshes: number[] = [];
  /** 0..1, fewer particles when many things explode. */
  /** How many blasts there are right now, 0 to 1. */
  load = 0;
  smokeC: [number, number, number] = [0.1, 0.085, 0.075];
  dustC: [number, number, number] = [0.3, 0.17, 0.1];
  constructor(readonly r: Renderer, readonly cam: Camera) {}

  /** Is this place worth drawing? */
  near(x: number, z: number, m = 6): boolean {
    const c = this.cam, w = (c.w / c.scale) * 0.62 + m, h = (c.h / c.scale) * 0.8 + m;
    return Math.abs(x - c.x) < w && Math.abs(z - c.z) < h;
  }
  private n(k: number): number {
    const far = this.cam.dist > 90 ? 0.35 : this.cam.dist > 50 ? 0.6 : 1;
    return Math.max(1, Math.round(k * far * (1 - this.load * 0.7) * (this.r.quality > 1 ? 1 : 0.6)));
  }
  lamp(x: number, y: number, z: number, r: number, c: [number, number, number], k: number, life: number): void {
    if (this.lamps.length < 40) this.lamps.push({ x, y, z, r, c, k, t: 0, life });
  }
  bump(x: number, z: number, k: number): void {
    const d = Math.hypot(x - this.cam.x, z - this.cam.z), f = Math.max(0, 1 - d / (this.cam.dist * 1.1 + 12));
    this.shake = Math.min(1.6, Math.max(this.shake, k * f));
  }

  muzzle(x: number, y: number, z: number, dx: number, dz: number, s: number, dy = 0): void {
    if (!this.near(x, z)) return;
    const q = this.r;
    q.emit(2, x, y, z, 0, 0, 0, 0.09, s * 1.5, s * 1.1, 3.4, 1.9, 0.7);
    for (let i = this.n(2 + s * 2); i > 0; i--) { const v = rr(1.5, 5) * s; q.emit(1, x, y, z, dx * v + rr(-0.4, 0.4), dy * v + rr(0, 0.5), dz * v + rr(-0.4, 0.4), rr(0.08, 0.17), s * 0.22, s * 0.5, 1, 1, 1, 5); }
    if (s > 0.55) for (let i = this.n(2 + s); i > 0; i--) { const v = rr(1, 3) * s; q.emit(0, x, y, z, dx * v + rr(-0.5, 0.5), rr(0.2, 0.9), dz * v + rr(-0.5, 0.5), rr(0.5, 1.1), s * 0.2, s * 0.75, 0.3, 0.27, 0.24, 2.6, -0.2, 0.25); }
    this.lamp(x, y + 0.2, z, 2.2 + s * 2.6, ORANGE, 0.7 + s * 0.5, 0.09);
    if (s > 1.2) { this.dust(x, z, s * 0.9, 5); this.bump(x, z, s * 0.05); }
  }

  sparks(x: number, y: number, z: number, n: number, v: number, c: [number, number, number] = [2.4, 1.1, 0.3]): void {
    for (let i = this.n(n); i > 0; i--) { const a = R() * 6.28, u = rr(0.3, 1) * v; this.r.emit(3, x, y, z, Math.cos(a) * u, rr(0.4, 1.3) * v, Math.sin(a) * u, rr(0.25, 0.7), rr(0.05, 0.1), 0.04, c[0], c[1], c[2], 0.6, 11, 0, y - 0.6); }
  }
  dust(x: number, z: number, s: number, n: number): void {
    const h = this.r.sample(x, z) + 0.1, c = this.dustC;
    for (let i = this.n(n); i > 0; i--) { const a = R() * 6.28, v = rr(0.5, 2) * s; this.r.emit(5, x + Math.cos(a) * s * 0.3, h, z + Math.sin(a) * s * 0.3, Math.cos(a) * v, rr(0.1, 0.5), Math.sin(a) * v, rr(0.7, 1.5), s * 0.4, s * 1.05, c[0], c[1], c[2], 2.6, -0.05, 0.5); }
  }

  /** Explosion of a given radius in cells. */
  boom(x: number, y: number, z: number, s: number, ground = true, heat = 0.6): void {
    if (!this.near(x, z, 8)) { if (ground && s > 0.5) this.r.splat(x, z, s * 1.05, R() * 6, 0.5, heat * 0.6, 0); return; }
    const q = this.r, far = this.cam.dist > 70;
    this.load = Math.min(1, this.load + 0.03 + s * 0.02);
    // Many blasts at once would melt into one white blot, so each of them shines less.
    const b = 1 - this.load * 0.68;
    q.emit(2, x, y + s * 0.2, z, 0, 0.6, 0, 0.16 + s * 0.05, s * 2.2, s * 1.6, 4.2 * b, 2.3 * b, 0.9 * b);
    q.emit(2, x, y + s * 0.2, z, 0, 0.4, 0, 0.42 + s * 0.1, s * 1.5, s * 2.2, 1.0 * b, 0.32 * b, 0.07 * b);
    for (let i = this.n(4 + s * 5); i > 0; i--) { const a = R() * 6.28, v = rr(0.2, 2.2) * Math.sqrt(s) * 1.3; q.emit(1, x + Math.cos(a) * s * 0.2, y + rr(0, s * 0.3), z + Math.sin(a) * s * 0.2, Math.cos(a) * v, rr(0.6, 2.6) * Math.sqrt(s), Math.sin(a) * v, rr(0.3, 0.62) * (0.8 + s * 0.18), s * 0.34, s * rr(0.65, 1.0), 1, 1, 1, 2.8, -0.6); }
    for (let i = this.n(2 + s * 2.6); i > 0; i--) { const a = R() * 6.28, v = rr(0.2, 1.4) * Math.sqrt(s), c = this.smokeC, k = rr(0.7, 1.5); q.emit(0, x + Math.cos(a) * s * 0.25, y + rr(0, s * 0.4), z + Math.sin(a) * s * 0.25, Math.cos(a) * v, rr(0.7, 1.9) * Math.sqrt(s), Math.sin(a) * v, rr(1.1, 2.4) * (0.8 + s * 0.22), s * 0.4, s * rr(1.0, 1.6), c[0] * k, c[1] * k, c[2] * k, 1.7, -0.3, 1, -99, rr(0, 0.1)); }
    if (!far) this.sparks(x, y + 0.1, z, 5 + s * 7, 3.2 + s * 1.6);
    if (s > 0.9) q.emit(4, x, (ground ? q.sample(x, z) : y) + 0.14, z, 0, 0, 0, 0.32 + s * 0.06, s * 0.4, s * 1.9, 1.5, 0.95, 0.55, 0);
    if (ground) {
      if (!far) this.dust(x, z, s * 0.9, 3 + s * 2);
      q.splat(x, z, s * 1.1, R() * 6, 0.62, heat, 0);
      if (s > 1.1 && !far) for (let i = this.n(s * 2); i > 0; i--) this.chunk(x, y, z, s * 0.7, 0.8);
    }
    this.lamp(x, y + s * 0.5, z, 3 + s * 3.4, ORANGE, 1.3 + s * 0.45, 0.32 + s * 0.09);
    if (s > 1) this.bump(x, z, s * 0.11);
  }

  chunk(x: number, y: number, z: number, s: number, heat: number, mesh = -1, team = 10): void {
    if (this.chunks.length > 130 || !this.chunkMeshes.length) return;
    const a = R() * 6.28, v = rr(1.5, 5) * Math.sqrt(s);
    this.chunks.push({ x, y: y + 0.3, z, vx: Math.cos(a) * v, vy: rr(3, 7.5) * Math.sqrt(s), vz: Math.sin(a) * v, a: R() * 6, b: R() * 6, va: rr(-9, 9), s: rr(0.5, 1.3) * Math.min(2.4, 0.6 + s * 0.4), t: 0, heat, team, mesh: mesh >= 0 ? mesh : this.chunkMeshes[Math.floor(R() * this.chunkMeshes.length)] });
  }

  /** Death of a machine or a building. */
  wreck(x: number, y: number, z: number, r: number, big: boolean, air: boolean): void {
    this.boom(x, y + 0.2, z, r * 1.5, !air, 0.8);
    for (let i = this.n(3 + r * 5); i > 0; i--) this.chunk(x + rr(-r, r) * 0.6, y + rr(0, r * 0.6), z + rr(-r, r) * 0.6, r, 1);
    if (big) {
      for (let i = 0; i < 9; i++) this.at(0.1 + i * 0.13 + R() * 0.08, () => this.boom(x + rr(-r, r), y + rr(0, r), z + rr(-r, r), r * rr(0.45, 0.95), false, 0.7));
      this.bump(x, z, 0.5);
    }
    // A column of smoke marks the spot for a while.
    if (this.near(x, z, 8)) for (let i = this.n(5 + r * 4); i > 0; i--) { const c = this.smokeC, k = rr(0.5, 1); this.r.emit(0, x + rr(-r, r) * 0.4, y + 0.2, z + rr(-r, r) * 0.4, rr(-0.2, 0.2), rr(0.7, 1.4), rr(-0.2, 0.2), rr(2, 4), r * 0.4, r * rr(1.2, 1.9), c[0] * k, c[1] * k, c[2] * k, 0.3, -0.02, 1, -99, rr(0.2, 3.2)); }
  }

  at(t: number, f: () => void): void { this.later.push({ t: this.r.time + t, f }); }

  tracer(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: [number, number, number], w = 0.035): void {
    this.rays.push({ p: [x0, y0, z0, x1, y1, z1], w, kind: 0, c, t: 0, life: 0.07, jag: 0 });
  }
  ray(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: [number, number, number], w: number, life: number, kind = 1): void {
    this.rays.push({ p: [x0, y0, z0, x1, y1, z1], w, kind, c, t: 0, life, jag: 0 });
  }
  /** Lightning through a list of points x,y,z. */
  bolt(p: number[], w: number, life = 0.22): void {
    const c: [number, number, number] = [0.55, 1.35, 3.4];
    for (let i = 3; i < p.length; i += 3) {
      const a = p.slice(i - 3, i), b = p.slice(i, i + 3), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.min(9, Math.round(l * 1.6)));
      for (let q = 0; q < 2; q++) {
        const pts: number[] = [];
        for (let k = 0; k <= n; k++) { const t = k / n, j = k === 0 || k === n ? 0 : l * 0.075 * (q ? 1.7 : 1); pts.push(a[0] + (b[0] - a[0]) * t + rr(-j, j), a[1] + (b[1] - a[1]) * t + rr(-j, j), a[2] + (b[2] - a[2]) * t + rr(-j, j)); }
        this.rays.push({ p: pts, w: q ? w * 0.5 : w, kind: 2, c, t: 0, life: q ? life * 0.6 : life, jag: l * 0.03 });
      }
      this.sparks(b[0], b[1], b[2], 5, 2.6, [0.9, 1.7, 3]);
      this.r.emit(2, b[0], b[1], b[2], 0, 0, 0, 0.16, 0.7, 0.5, 0.8, 1.8, 3.6);
      this.lamp(b[0], b[1] + 0.3, b[2], 4, BLUE, 0.8, 0.16);
    }
  }

  flame(x: number, y: number, z: number, dx: number, dz: number, range: number): void {
    if (!this.near(x, z)) return;
    for (let i = this.n(3); i > 0; i--) { const v = range * rr(1.5, 2.1), a = rr(-0.13, 0.13), c = Math.cos(a), s = Math.sin(a); this.r.emit(1, x, y, z, (dx * c - dz * s) * v, rr(-0.5, 0.35), (dx * s + dz * c) * v, rr(0.42, 0.66), 0.1, rr(0.6, 1.0), 1, 0.9, 0.8, 1.1, -0.9, 0, -99, rr(0, 0.05)); }
    if (R() < 0.35) this.r.emit(0, x + dx * range * 0.7, y + 0.2, z + dz * range * 0.7, dx, 1, dz, 1.3, 0.3, 1.2, 0.09, 0.08, 0.075, 1.4, -0.3, 0.6);
    if (R() < 0.3) this.lamp(x + dx * range * 0.5, y + 0.4, z + dz * range * 0.5, range * 1.1, ORANGE, 1.1, 0.14);
  }

  /** Coolant spray. */
  frost(x: number, y: number, z: number, dx: number, dz: number, range: number): void {
    if (!this.near(x, z)) return;
    for (let i = this.n(3); i > 0; i--) { const v = range * rr(1.5, 2.1), a = rr(-0.15, 0.15), c = Math.cos(a), s = Math.sin(a), k = rr(0.75, 1.1); this.r.emit(0, x, y, z, (dx * c - dz * s) * v, rr(-0.4, 0.3), (dx * s + dz * c) * v, rr(0.45, 0.75), 0.09, rr(0.6, 1.05), 0.6 * k, 0.78 * k, 0.95 * k, 1.5, 0.2, 0.2); }
    if (R() < 0.6) { const v = range * rr(1.2, 1.9); this.r.emit(6, x, y, z, dx * v + rr(-0.7, 0.7), rr(-0.2, 0.7), dz * v + rr(-0.7, 0.7), rr(0.5, 0.9), 0.045, 0.02, 1.4, 2.0, 2.6, 0.8, 2, 0); }
    if (R() < 0.2) this.lamp(x + dx * range * 0.5, y + 0.4, z + dz * range * 0.5, range, [0.35, 0.8, 1.6], 0.5, 0.14);
  }
  /** Electromagnetic bomb: a ring, a flash and stray lightning. */
  pulse(x: number, y: number, z: number, r: number): void {
    if (!this.near(x, z, 6)) return;
    const h = this.r.sample(x, z);
    this.r.emit(4, x, h + 0.25, z, 0, 0, 0, 0.55, 0.4, r * 1.25, 0.8, 2, 4, 0);
    this.r.emit(2, x, y + 0.3, z, 0, 0, 0, 0.3, r * 1.1, r * 0.6, 0.8, 2, 4);
    for (let i = this.n(4); i > 0; i--) { const a = R() * 6.28, d = rr(0.5, 1) * r; this.bolt([x, h + 0.7, z, x + Math.cos(a) * d, h + rr(0.1, 0.9), z + Math.sin(a) * d], 0.045, 0.24); }
    this.lamp(x, h + 1, z, r * 2.4, BLUE, 1.6, 0.35);
  }

  weld(x: number, y: number, z: number, x1: number, y1: number, z1: number, blue: boolean): void {
    if (!this.near(x1, z1) || this.cam.dist > 75) return;
    const c: [number, number, number] = blue ? [0.6, 1.5, 3] : [2.8, 1.5, 0.5];
    this.ray(x, y, z, x1, y1, z1, c, 0.02, 0.12, 1);
    this.sparks(x1, y1, z1, 7, 2.2, blue ? [1.2, 2, 3.2] : [3, 1.5, 0.45]);
    this.r.emit(2, x1, y1, z1, 0, 0, 0, 0.13, 0.32, 0.24, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5);
    this.lamp(x1, y1 + 0.2, z1, 2.4, c, 0.55, 0.13);
  }

  /** Nuclear strike: flash, fireball, mushroom, ring of dust. */
  nuke(x: number, y: number, z: number, r: number): void {
    const q = this.r;
    this.white = Math.max(this.white, this.near(x, z, 30) ? 1 : 0.35);
    this.shake = Math.max(this.shake, 1.5);
    this.lamp(x, y + 6, z, r * 4.5, WHITE, 9, 2.6);
    this.lamp(x, y + 2, z, r * 2.2, ORANGE, 4, 6);
    q.splat(x, z, r * 1.15, R() * 6, 1, 1, 0);
    q.splat(x, z, r * 0.7, R() * 6, 0.6, 1, 0);
    for (let i = 0; i < 3; i++) q.emit(4, x, y + 0.4 + i * 0.5, z, 0, 0, 0, 1.0 + i * 0.35, r * 0.25, r * (1.7 + i * 0.5), 2.4 - i * 0.6, 1.5 - i * 0.4, 0.9 - i * 0.2, 0);
    q.emit(2, x, y + 3, z, 0, 3, 0, 1.4, r * 1.7, r * 2.3, 5, 3, 1.4);
    for (let i = 0; i < 80; i++) { const a = R() * 6.28, v = rr(0.5, 7); q.emit(1, x + Math.cos(a) * rr(0, 2), y + rr(0, 3), z + Math.sin(a) * rr(0, 2), Math.cos(a) * v, rr(1.5, 8), Math.sin(a) * v, rr(0.9, 2.2), r * 0.16, r * rr(0.3, 0.5), 1, 1, 1, 1.5, -0.5); }
    // Stem and cap
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, k = rr(0.5, 1); q.emit(0, x + Math.cos(a) * rr(0, 1.6), y + rr(0, 2), z + Math.sin(a) * rr(0, 1.6), Math.cos(a) * 0.3, rr(3, 7), Math.sin(a) * 0.3, rr(4.5, 7.5), r * 0.14, r * 0.3, 0.13 * k, 0.1 * k, 0.085 * k, 0.45, 0, 1.4, -99, rr(0, 1.6)); }
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, v = rr(1.6, 4.4), k = rr(0.55, 1.1); q.emit(0, x + Math.cos(a) * 1.5, y + rr(6, 9), z + Math.sin(a) * 1.5, Math.cos(a) * v, rr(1.4, 3.6), Math.sin(a) * v, rr(5, 8.5), r * 0.2, r * rr(0.4, 0.62), 0.15 * k, 0.11 * k, 0.09 * k, 0.5, 0, 2, -99, rr(0.5, 1.5)); }
    const c = this.dustC;
    for (let i = 0; i < 90; i++) { const a = R() * 6.28, v = rr(7, 16); q.emit(5, x + Math.cos(a) * 2, y + rr(0.2, 1), z + Math.sin(a) * 2, Math.cos(a) * v, rr(0.1, 1.2), Math.sin(a) * v, rr(2, 4), r * 0.15, r * rr(0.28, 0.46), c[0], c[1], c[2], 1.1, 0, 0.8); }
    for (let i = 0; i < 26; i++) this.at(rr(0.1, 1.6), () => { const a = R() * 6.28, d = rr(1, r * 0.9); this.boom(x + Math.cos(a) * d, y + 0.2, z + Math.sin(a) * d, rr(0.8, 1.9), true, 1); });
    for (let i = 0; i < 40; i++) this.chunk(x + rr(-2, 2), y + 0.5, z + rr(-2, 2), 3, 1);
  }

  /** Advance timers and hand lights and rays to the renderer. */
  update(dt: number, height: (x: number, z: number) => number): void {
    const q = this.r;
    this.load = Math.max(0, this.load - dt * 0.9);
    this.shake = Math.max(0, this.shake - dt * (0.6 + this.shake * 1.6));
    this.white = Math.max(0, this.white - dt * (this.white > 0.6 ? 1.5 : 0.7));
    this.cam.shake = this.shakeOn ? this.shake : 0;
    q.white = Math.min(this.calm ? 0.25 : 0.88, this.white * this.white * 1.1);
    for (let i = 0; i < this.later.length; i++) if (this.later[i].t <= q.time) { const f = this.later[i].f; this.later[i] = this.later[this.later.length - 1]; this.later.pop(); i--; f(); }
    let n = 0;
    for (const l of this.lamps) {
      l.t += dt;
      if (l.t >= l.life) continue;
      this.lamps[n++] = l;
    }
    this.lamps.length = n;
    const c = this.cam, vis = this.lamps.filter(l => this.near(l.x, l.z, l.r)).map(l => ({ l, v: l.k * l.r * (1 - l.t / l.life) / (6 + Math.hypot(l.x - c.x, l.z - c.z)) })).sort((a, b) => b.v - a.v);
    for (let i = 0; i < Math.min(8, vis.length); i++) { const l = vis[i].l, k = 1 - l.t / l.life; q.lights.push({ x: l.x, y: l.y, z: l.z, r: l.r, c: l.c, k: l.k * k * k }); }
    n = 0;
    for (const b of this.rays) {
      b.t += dt;
      const k = 1 - b.t / b.life;
      if (k <= 0) continue;
      this.rays[n++] = b;
      const w = b.w * (b.kind === 0 ? 1 : 0.5 + k * 0.5), min = c.dist * 0.0011;
      for (let i = 3; i < b.p.length; i += 3) {
        const j = b.jag;
        q.beam(b.p[i - 3] + rr(-j, j), b.p[i - 2] + rr(-j, j), b.p[i - 1] + rr(-j, j), b.p[i] + rr(-j, j), b.p[i + 1] + rr(-j, j), b.p[i + 2] + rr(-j, j), Math.max(w * 2.4, min * 2), b.kind, b.c[0], b.c[1], b.c[2], b.kind === 0 ? 1 : k);
      }
    }
    this.rays.length = n;
    n = 0;
    for (const h of this.chunks) {
      h.t += dt;
      if (h.t > 3.4) continue;
      this.chunks[n++] = h;
      h.vy -= 13 * dt;
      h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
      h.a += h.va * dt; h.b += h.va * 0.7 * dt;
      const g = height(h.x, h.z) + 0.06;
      if (h.y < g) { h.y = g; h.vy = Math.abs(h.vy) > 1.4 ? -h.vy * 0.36 : 0; h.vx *= 0.55; h.vz *= 0.55; h.va *= 0.4; }
      else if (h.heat > 0.6 && R() < dt * 26 && this.cam.dist < 60) q.emit(0, h.x, h.y, h.z, 0, 0.3, 0, 0.7, 0.08, 0.36, 0.12, 0.1, 0.09, 0.5, 0, 1);
    }
    this.chunks.length = n;
  }
}
