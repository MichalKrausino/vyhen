// What commanders do, drawn: every skill has its own picture, so that one can tell from afar who has just done what.
import { TPS } from '../sim/defs.js';
import type { Zone } from '../sim/doctrine.js';
import { SKILLS } from '../sim/heroes.js';
import type { Ent, Ev } from '../sim/world.js';
import { COLORS, lin } from './looks.js';
import type { Scene } from './scene.js';
import type { C3 } from './shine.js';

const R = Math.random, TAU = Math.PI * 2;
const rr = (a: number, b: number): number => a + (b - a) * R();
const GHOST: C3 = [0.16, 1.5, 0.52], FIRE: C3 = [2.6, 0.9, 0.18], GOLD: C3 = [2.6, 1.7, 0.5], BLOOD: C3 = [2.2, 0.22, 0.1], HONEY: C3 = [1.9, 1.15, 0.2];
/** Colours of what every race calls its own. */
const OWN: readonly C3[] = [FIRE, HONEY, [0.9, 1.7, 2.8], GHOST];

export class Feats {
  constructor(readonly s: Scene) {}

  /** A ring that runs over the ground. */
  private wave(x: number, z: number, r: number, c: C3, k = 1, life = 0.5, from = 0.4, lift = 0.16): void { const q = this.s.r; q.emit(4, x, q.sample(x, z) + lift, z, 0, 0, 0, life, from, r * 1.06, c[0] * k, c[1] * k, c[2] * k, 0); }
  /** Glowing cracks from the middle outwards. */
  private cracks(x: number, z: number, r: number, n: number, c: C3, life: number): void {
    const { r: q, fx } = this.s, o = R() * TAU;
    for (let i = 0; i < n; i++) {
      let a = o + (i / n) * TAU + rr(-0.2, 0.2), px = x + Math.cos(a) * 0.3, pz = z + Math.sin(a) * 0.3;
      const p = [px, q.sample(px, pz) + 0.09, pz], l = r * rr(0.6, 1);
      for (let d = 0.3; d < l; d += r * 0.16) { a += rr(-0.42, 0.42); px += Math.cos(a) * r * 0.16; pz += Math.sin(a) * r * 0.16; p.push(px, q.sample(px, pz) + 0.09, pz); }
      fx.rays.push({ p, w: 0.075, kind: 1, c: [...c], t: 0, life: life * rr(0.7, 1.1), jag: 0 });
    }
  }
  private bits(x: number, y: number, z: number, n: number, w: number, c: C3, up = 1.4, v = 0.6): void {
    if (this.s.fx.cam.dist > 90) return;
    for (let i = this.s.fx.cam.dist > 55 ? n * 0.5 : n; i > 0; i--) this.s.r.emit(6, x + rr(-w, w), y + rr(0, 0.4), z + rr(-w, w), rr(-v, v), rr(0.3, 1.2) * up, rr(-v, v), rr(0.5, 1.4), rr(0.035, 0.075), 0.015, c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, 0.7, 0, 0);
  }
  /** Dirt thrown up in a circle. */
  private throwUp(x: number, z: number, r: number, n: number): void {
    const { r: q, fx } = this.s, c = fx.dustC;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rr(-0.1, 0.1), v = r * rr(1.3, 2.2); q.emit(5, x + Math.cos(a) * 0.5, q.sample(x, z) + 0.15, z + Math.sin(a) * 0.5, Math.cos(a) * v, rr(0.3, 1.3), Math.sin(a) * v, rr(0.7, 1.4), r * 0.13, r * rr(0.28, 0.42), c[0], c[1], c[2], 2.4, 0, 0.3); }
  }

  /* ───────────── Skills ───────────── */

  cast(e: Ev, seen: boolean): void {
    const S = SKILLS[e.a], { s } = this, { r, fx, w } = s;
    if (!S) return;
    const x = e.x, z = e.y, h = e.z, he = w.byId[e.id], rad = e.x2, hit = e.y2 === 1, team = s.hue(e.o);
    if (he && !hit) { const v = s.look(he); v.heat = Math.max(v.heat, 0.42); }
    if (!seen || !fx.near(x, z, rad + 8)) return;
    switch (S.key) {
      case 'uder':
        fx.bump(x, z, 0.55);
        this.throwUp(x, z, rad, 26); this.cracks(x, z, rad, 9, FIRE, 1.5);
        this.wave(x, z, rad, FIRE, 0.7, 0.42); this.wave(x, z, rad * 0.7, GOLD, 0.5, 0.3);
        fx.sparks(x, h + 0.3, z, 30, 6.5); r.splat(x, z, rad * 0.8, R() * 6, 0.5, 0.7, 0); r.emit(2, x, h + 0.3, z, 0, 0, 0, 0.24, 3.4, 1.6, 3, 1.4, 0.4);
        for (let i = 0; i < 9; i++) fx.chunk(x + rr(-1, 1), h, z + rr(-1, 1), 1.2, 0.5);
        fx.lamp(x, h + 1.2, z, rad * 2.2, FIRE, 2, 0.4);
        break;
      case 'vyhen': this.wave(x, z, rad, [0.7, 2.2, 1.2], 0.5, 0.6); fx.lamp(x, h + 1.5, z, rad * 1.6, FIRE, 1.4, 0.6); fx.sparks(x, h + 0.3, z, 20, 4.5); fx.dust(x, z, 1.2, 8); break;
      case 'pancire':
        this.wave(x, z, rad, FIRE, 0.75, 0.6); this.wave(x, z, rad, GOLD, 0.4, 0.8);
        fx.lamp(x, h + 1.6, z, rad * 1.8, FIRE, 1.8, 0.6); this.bits(x, h + 0.4, z, 40, rad * 0.8, FIRE, 1.8);
        break;
      case 'nalet': r.emit(4, x, h + 0.2, z, 0, 0, 0, 0.8, rad * 2.2, 0.4, 1.6, 0.4, 0.15, 0); break;
      case 'tavba':
        fx.bump(x, z, 0.4); this.throwUp(x, z, rad * 0.6, 16); this.cracks(x, z, rad, 11, FIRE, 1.6); fx.sparks(x, h + 0.2, z, 34, 7, [3, 1.1, 0.2]); fx.lamp(x, h + 1, z, rad * 2.4, FIRE, 2, 1);
        break;
      case 'skok':
        if (hit) {
          fx.bump(x, z, 0.4); this.throwUp(x, z, rad, 22); this.wave(x, z, rad * 1.15, HONEY, 0.5, 0.36); s.alive.goo(x, h + 0.2, z, 0.9, false, true); r.splat(x, z, rad * 0.7, R() * 6, 0.5, 0, 0);
          for (let i = 0; i < 6; i++) fx.chunk(x + rr(-0.8, 0.8), h, z + rr(-0.8, 0.8), 1, 0);
        } else if (he) { this.throwUp(he.hx || he.x, he.hy || he.y, 1.6, 12); }
        break;
      case 'snuska': for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, X = x + Math.cos(a) * 1.9, Z = z + Math.sin(a) * 1.9; fx.at(i * 0.03, () => { fx.dust(X, Z, 0.8, 5); s.alive.goo(X, r.sample(X, Z) + 0.15, Z, 0.42, false, true); fx.chunk(X, r.sample(X, Z), Z, 0.5, 0); }); } this.wave(x, z, 3, HONEY, 0.5, 0.5); break;
      case 'past': fx.bump(x, z, 0.3); this.throwUp(x, z, rad * 0.5, 14); break;
      case 'hlad':
        this.wave(x, z, 4.6, BLOOD, 0.9, 0.5); this.wave(x, z, 3.2, HONEY, 0.5, 0.36); fx.bump(x, z, 0.25); this.throwUp(x, z, 1.8, 12); this.bits(x, h + 0.6, z, 26, 0.9, BLOOD, 2.4, 1.6); fx.lamp(x, h + 1, z, 6, BLOOD, 1.8, 0.5);
        break;
      case 'mracno': case 'cas': break;
      case 'prulet':
        this.flash(x, z, rad, team);
        break;
      case 'klenba': case 'odrazy': fx.ray(x, h, z, x, h + 9, z, [team[0] * 0.6, team[1] * 0.6, team[2] * 0.6], 0.3, 0.5); this.wave(x, z, S.key === 'klenba' ? rad : 3, team, 0.6, 0.6); s.shine.glints(x, h + 0.8, z, 26, 1.6, team, 2.4, 1.2); fx.lamp(x, h + 2, z, rad * 1.6, team, 1.4, 0.5); break;
      case 'nova':
        if (hit) {
          fx.bump(x, z, 0.9); fx.white = Math.max(fx.white, 0.42);
          s.shine.burst(x, h + 1.2, z, 4.2, team, true);
          for (let i = 0; i < 3; i++) this.wave(x, z, rad * (1 + i * 0.22), i ? team : [2.4, 2.5, 2.8], 0.8 - i * 0.2, 0.5 + i * 0.18);
          for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + rr(-0.1, 0.1), q = rad * rr(0.7, 1.15); fx.ray(x + Math.cos(a), h + 1, z + Math.sin(a), x + Math.cos(a) * q, h + rr(0.2, 2.4), z + Math.sin(a) * q, [team[0] * 1.2, team[1] * 1.2, team[2] * 1.2], 0.1, rr(0.3, 0.6)); }
          for (let i = 0; i < 7; i++) fx.at(0.05 + i * 0.05, () => { const a = R() * TAU, q = rr(1, rad * 0.9), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; s.shine.burst(X, r.sample(X, Z) + 0.3, Z, 1.2, team, true); });
          fx.lamp(x, h + 3, z, rad * 3.4, [2.6, 2.7, 3], 4, 0.8); r.splat(x, z, rad * 0.9, R() * 6, 0.7, 0.3, 0);
        }
        break;
      case 'hak': if (he) { s.rust.yank(he.x, he.z + 1.4, he.y, x, h + 0.8, z, he.x, he.z + 1.4, he.y); this.wave(x, z, 1.8, GHOST, 0.6, 0.3); this.bits(x, h + 0.5, z, 12, 0.5, GHOST, 1.8); } break;
      case 'vstavejte': this.wave(x, z, rad, GHOST, 0.8, 0.7); this.wave(x, z, rad * 0.6, GHOST, 0.6, 0.5); this.bits(x, h, z, 46, rad * 0.8, GHOST, 2.2); fx.lamp(x, h + 1.5, z, rad * 1.8, GHOST, 1.6, 0.8); break;
      case 'mlha': this.wave(x, z, rad, [0.3, 0.7, 0.5], 0.6, 0.8); break;
      case 'lod': fx.bump(x, z, 0.3); s.rust.rise(x, z, h, 1.6); this.wave(x, z, 3.4, GHOST, 0.8, 0.6); break;
      case 'umrlcizvon': fx.bump(x, z, 0.3); for (let i = 0; i < 3; i++) fx.at(i * 0.28, () => this.wave(x, z, rad, GHOST, 0.7 - i * 0.15, 0.8)); this.bits(x, h, z, 50, rad * 0.8, GHOST, 1.6); break;
    }
  }

  /** Light bursts where he was and where he is. */
  flash(x: number, z: number, rad: number, c: C3): void { const { r, shine } = this.s, h = r.sample(x, z); this.wave(x, z, rad, c, 0.7, 0.4); r.emit(2, x, h + 0.7, z, 0, 0, 0, 0.26, 3, 1.2, c[0], c[1], c[2]); shine.burst(x, h + 0.6, z, 1.6, c, true); }
  /** The hammer comes down; the scythe swings. */
  strike(e: Ev, skin: string): boolean {
    const { r, fx, rust } = this.s, dx = e.x2 - e.x, dz = e.y2 - e.y, a0 = Math.atan2(dz, dx);
    if (skin === 'buchar') {
      const h = r.sample(e.x2, e.y2);
      fx.dust(e.x2, e.y2, 1.1, 8); fx.sparks(e.x2, Math.max(h + 0.2, e.z2 - 0.2), e.y2, 14, 4.4, [3, 1.5, 0.4]); this.wave(e.x2, e.y2, 1.9, FIRE, 0.5, 0.26); r.emit(2, e.x2, e.z2, e.y2, 0, 0, 0, 0.12, 1.5, 0.8, 3, 1.6, 0.5); r.splat(e.x2, e.y2, 0.7, R() * 6, 0.25, 0.4, 0); fx.bump(e.x2, e.y2, 0.12);
      return true;
    }
    if (skin === 'srp') {
      const cx = e.x2 - Math.cos(a0) * 0.9, cz = e.y2 - Math.sin(a0) * 0.9;
      let px = 0, py = 0, pz = 0;
      for (let i = 0; i <= 8; i++) { const t = i / 8, a = a0 + (t - 0.5) * 2.9, X = cx + Math.cos(a) * 1.35, Z = cz + Math.sin(a) * 1.35, Y = e.z2 + 0.45 - t * 0.6; if (i) fx.ray(px, py, pz, X, Y, Z, [GHOST[0] * 1.2, GHOST[1] * 1.2, GHOST[2] * 1.2], 0.05 + 0.05 * Math.sin(t * 3.14), 0.22); px = X; py = Y; pz = Z; }
      fx.sparks(e.x2, e.z2, e.y2, 9, 3.6, [2.6, 1.35, 0.5]); rust.motes(e.x2, e.z2, e.y2, 5, 0.6, 1.2);
      return true;
    }
    return false;
  }

  /** What stays on the battlefield. `el` seconds since it began, `left` seconds to go. */
  zone(q: Zone, el: number, left: number, dt: number, mine: boolean, a: number): void {
    const { s } = this, { r, fx, w } = s, x = q.x, z = q.y, h = r.sample(x, z), far = fx.cam.dist > 60, fade = Math.min(1, left / 0.8);
    switch (q.k) {
      case 'opravy': {
        // A brazier of a forge stands in the middle, sparks fly over whoever is being mended.
        r.disc(x, z, q.r, 2, 0.35, 1.1, 0.7, 0.8, 0.08, 0.12);
        r.disc(x, z, q.r * 0.7, 1, 1.5, 0.6, 0.14, 0.6 * fade, 0, 0.08);
        const g = Math.min(1, el / 0.4) * fade;
        s.still('kovarna', 11, x, h - (1 - g) * 1.2, z, (x * 3 + z) % 6, 0.4);
        if (fx.near(x, z, q.r)) {
          for (let i = 0; i < 24 * dt || R() < 24 * dt - i; i++) { if (i > 3) break; r.emit(1, x + rr(-0.25, 0.25), h + 0.9 * g, z + rr(-0.25, 0.25), rr(-0.3, 0.3), rr(1, 2.2), rr(-0.3, 0.3), rr(0.3, 0.6), 0.34, 0.12, 1, 1, 1, 0.5, -0.4); }
          for (let i = 0; i < 30 * dt || R() < 30 * dt - i; i++) { if (i > 4) break; const b = R() * TAU, d = Math.sqrt(R()) * q.r; r.emit(6, x + Math.cos(b) * d, h + 0.2, z + Math.sin(b) * d, Math.sin(b) * 0.8, 1.2 + R(), -Math.cos(b) * 0.8, 1.1, 0.05, 0.03, 0.7, 2.6, 1.5, 0.3, 0, 0); }
          if (R() < dt * 4) fx.sparks(x, h + 0.9, z, 5, 3);
        }
        break;
      }
      case 'nalet': r.disc(x, z, 3, 2, 1.3, 0.3, 0.14, 0.8, 0.1, 0.14); break;
      case 'tavba': {
        const g = q.r * Math.min(1, 0.35 + el / 1.3) * (0.7 + 0.3 * fade);
        r.disc(x, z, q.r * 1.1, 9, 1, 1, 1, fade, 0, 0.09, 0, (g / (q.r * 1.1)));
        r.disc(x, z, g * 1.7, 1, 1.3, 0.3, 0.04, 0.45 * fade, 0, 0.07);
        if (mine) r.disc(x, z, q.r, 2, 1.3, 0.5, 0.15, 0.4, 0.07, 0.14);
        if (!fx.near(x, z, g)) break;
        for (let i = 0; i < 22 * dt || R() < 22 * dt - i; i++) { if (i > 3) break; const b = R() * TAU, d = Math.sqrt(R()) * g; const X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d; if (R() < 0.6) r.emit(3, X, r.sample(X, Z) + 0.1, Z, rr(-0.6, 0.6), rr(1.4, 3.4), rr(-0.6, 0.6), rr(0.4, 0.8), 0.09, 0.05, 3, 1.1, 0.2, 0.5, 7); else r.emit(1, X, r.sample(X, Z) + 0.1, Z, 0, rr(0.6, 1.4), 0, rr(0.4, 0.8), 0.3, 0.7, 1, 1, 1, 0.5, -0.4); }
        if (!far && R() < dt * 5) { const b = R() * TAU, d = R() * g; r.emit(0, x + Math.cos(b) * d, h + 0.5, z + Math.sin(b) * d, 0, 1, 0, 2.2, 0.4, 1.5, 0.05, 0.045, 0.042, 0.4, 0, 1); }
        if (R() < dt * 5) fx.lamp(x + rr(-1, 1) * g * 0.6, h + 0.8, z + rr(-1, 1) * g * 0.6, g * 1.2, [2, 0.5, 0.08], 0.55, 0.3);
        break;
      }
      case 'past': {
        const k = Math.min(1, el / 0.7) * fade, c = fx.dustC;
        r.disc(x, z, q.r, 10, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, k, 0, 0.08);
        r.disc(x, z, q.r, 2, mine ? 0.9 : 1.4, mine ? 0.85 : 0.35, 0.2, 0.55 * k, 0.09, 0.14);
        if (!fx.near(x, z, q.r)) break;
        for (let i = 0; i < 60 * dt * k || R() < 60 * dt * k - i; i++) {
          if (i > 5) break;
          const b = R() * TAU, d = q.r * rr(0.35, 1), v = 2.6, X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d;
          r.emit(5, X, r.sample(X, Z) + 0.12, Z, -Math.cos(b) * v - Math.sin(b) * 2.4, 0.1, -Math.sin(b) * v + Math.cos(b) * 2.4, rr(0.5, 0.9), 0.28, 0.75, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2, 0.6, 0, 0);
        }
        // Jaws snap in the middle
        if (R() < dt * 5) { const b = R() * 3.14; for (const g of [0, 3.14]) fx.ray(x + Math.cos(b + g) * 1.4, h + 0.15, z + Math.sin(b + g) * 1.4, x + Math.cos(b + g) * 0.2, h + 0.9, z + Math.sin(b + g) * 0.2, [1.7, 1.4, 0.8], 0.06, 0.18); fx.chunk(x, h, z, 0.5, 0); }
        break;
      }
      case 'nova': {
        const c = s.hue(q.owner), k = Math.min(1, el / 2);
        r.disc(x, z, q.r, 2, mine ? c[0] * 0.5 : 1.5, mine ? c[1] * 0.5 : 0.3, mine ? c[2] * 0.5 : 0.14, 0.9, 0.12, 0.16); r.disc(x, z, q.r * (1 - k), 0, c[0] * 0.6, c[1] * 0.6, c[2] * 0.6, 0.9, 0.12, 0.16); r.disc(x, z, q.r * 1.2, 1, c[0], c[1], c[2], 0.3 + k, 0, 0.1);
        for (let i = 0; i < 90 * dt || R() < 90 * dt - i; i++) { if (i > 6) break; const b = R() * TAU, u = rr(0, 1.2), d = q.r * rr(0.7, 1.3), X = Math.cos(b) * Math.cos(u) * d, Y = Math.sin(u) * d, Z = Math.sin(b) * Math.cos(u) * d; r.emit(3, x + X, h + 1.4 + Y, z + Z, -X * 2.6, -Y * 2.6, -Z * 2.6, 0.38, 0.1, 0.06, c[0], c[1], c[2], 0, 0); }
        r.emit(2, x, h + 1.4, z, 0, 0, 0, 0.08, 0.6 + k * 3.4, 0.5 + k * 2.6, 0.6 + c[0] * k, 0.6 + c[1] * k, 0.7 + c[2] * k);
        if (R() < dt * 12) fx.lamp(x, h + 2, z, 4 + k * 8, c, 0.6 + k * 1.6, 0.14);
        break;
      }
      case 'mlha': {
        const k = Math.min(1, el / 1.2) * fade;
        r.disc(x, z, q.r, 2, 0.35, mine ? 1.1 : 0.7, 0.6, 0.6 * k, 0.08, 0.13);
        if (!fx.near(x, z, q.r)) break;
        const n = (far ? 16 : 34) * dt * k * (r.quality > 1 ? 1 : 0.6);
        for (let i = 0; i < n || R() < n - i; i++) { if (i > 4) break; const b = R() * TAU, d = Math.sqrt(R()) * q.r, X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d, g = rr(0.75, 1.1); r.emit(5, X, r.sample(X, Z) + rr(0.15, 0.9), Z, Math.sin(b) * 0.35, rr(0, 0.12), -Math.cos(b) * 0.35, rr(2, 3.4), 0.9, rr(1.9, 2.9), 0.3 * g, 0.42 * g, 0.36 * g, 0.3, 0, 0.12); }
        if (R() < dt * 9) { const b = R() * TAU, d = Math.sqrt(R()) * q.r; s.rust.motes(x + Math.cos(b) * d, h + 0.3, z + Math.sin(b) * d, 1, 0.3, 0.8, 0.8); }
        break;
      }
      case 'lod': {
        const v = 10.2 / TPS, X = x - Math.cos(q.a) * v * (1 - a), Z = z - Math.sin(q.a) * v * (1 - a), H = Math.max(r.sample(X, Z), 0) + 0.25 + Math.sin(el * 5) * 0.12, k = Math.min(1, el / 0.3);
        s.still('lodmrtvych', w.players[q.owner].color, X, H - (1 - k) * 1.4, Z, q.a, 0, 0, 1);
        r.disc(X, Z, 3.4, 1, 0.12, 0.9, 0.34, 1.1, 0, 0.07);
        if (!fx.near(X, Z, 6)) break;
        for (let i = 0; i < 2; i++) { const b = rr(-1.2, 1.2), d = rr(-3.4, -1.2), gx = X + Math.cos(q.a) * d - Math.sin(q.a) * b, gz = Z + Math.sin(q.a) * d + Math.cos(q.a) * b; r.emit(5, gx, H + rr(-0.3, 0.2), gz, rr(-0.5, 0.5), rr(0.1, 0.5), rr(-0.5, 0.5), rr(0.8, 1.6), 0.4, rr(0.9, 1.5), 0.08, 0.34, 0.17, 0.8, 0, 0); }
        s.rust.motes(X, H, Z, 3, 1.4, 1.6); r.splat(X, Z, 1.2, R() * 6, 0.06, 0, 0);
        if (R() < 0.3) fx.lamp(X, H + 1.6, Z, 7, GHOST, 1, 0.24);
        break;
      }
    }
  }

  /* ───────────── The commander himself ───────────── */

  /** He steps out, falls, or grows. */
  hero(e: Ev, seen: boolean): void {
    const { s } = this, { r, fx, w } = s, x = e.x, z = e.y, h = e.z, race = w.players[e.o].race, c = race === 2 ? s.hue(e.o) : OWN[race], tone = s.hue(e.o);
    if (!seen || !fx.near(x, z, 10)) return;
    if (e.a === 1) {
      // A pillar of light goes up where he fell.
      fx.bump(x, z, 0.6); fx.white = Math.max(fx.white, 0.16);
      fx.ray(x, h, z, x, h + 26, z, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55], 0.42, 1.6); fx.ray(x, h, z, x, h + 26, z, [1.3, 1.3, 1.3], 0.1, 0.8);
      for (let i = 0; i < 3; i++) this.wave(x, z, 4 + i * 2.2, c, 0.8 - i * 0.2, 0.6 + i * 0.2);
      this.bits(x, h + 0.4, z, 70, 1.3, c, 4.5, 1.6); fx.lamp(x, h + 2, z, 10, c, 1.5, 1.2);
      return;
    }
    if (e.a === 0) {
      if (w.tick < 30) return;
      fx.ray(x, h, z, x, h + 22, z, tone, 0.5, 0.9); this.wave(x, z, 4.4, tone, 0.8, 0.7, 4.8); fx.dust(x, z, 1.3, 10); this.bits(x, h, z, 40, 1.1, tone, 3); fx.lamp(x, h + 2, z, 9, tone, 1.8, 0.8);
      return;
    }
    const q = w.byId[e.id];
    if (q) s.look(q).heat = 0.5;
    fx.ray(x, h, z, x, h + 15, z, GOLD, 0.32, 1); this.wave(x, z, 3.4, GOLD, 0.8, 0.6); this.wave(x, z, 2.2, tone, 0.6, 0.45); this.bits(x, h + 0.3, z, 44, 0.9, GOLD, 3.2, 0.9); fx.lamp(x, h + 1.6, z, 8, GOLD, 1.8, 0.8);
  }

  /** Every frame around a living commander. */
  stay(e: Ent, x: number, h: number, z: number, dt: number, my: boolean, sel: boolean): void {
    const { s } = this, { r, fx, w } = s, p = w.players[e.owner], c = lin(COLORS[p.color].hex, 1.9), t = w.tick, k = e.fly > 0 ? 0.35 : 1;
    // Everybody sees at once who leads.
    r.disc(x, z, e.def.r * 1.5, 0, c[0], c[1], c[2], 0.9 * k, Math.max(0.09, fx.cam.dist * 0.0028), 0.07);
    r.disc(x, z, e.def.r * 2.4, 1, c[0], c[1], c[2], 0.5 * k, 0, 0.06);
    const S = SKILLS[p.hs[2]];
    if (S && my && sel) r.disc(x, z, S.r, 2, 0.95, 0.75, 0.35, 0.5, 0.06, 0.1);
    if (S && S.key === 'dech' && fx.near(x, z, S.r)) for (let i = 0; i < 9 * dt || R() < 9 * dt - i; i++) { if (i > 2) break; const b = R() * TAU, d = Math.sqrt(R()) * S.r, X = x + Math.cos(b) * d, Z = z + Math.sin(b) * d; r.emit(5, X, r.sample(X, Z) + 0.2, Z, Math.sin(b) * 0.6, 0.12, -Math.cos(b) * 0.6, rr(1.4, 2.4), 0.5, 1.3, 0.3, 0.13, 0.05, 0.4, 0, 0.1); }
    if (e.fly > 0 && fx.near(x, z)) { const q = fx.dustC; r.emit(5, x, h + 0.2, z, 0, -0.3, 0, 0.6, 0.4, 1, q[0], q[1], q[2], 1, 0, 0); }
    if (e.rage > t) { r.disc(x, z, 2.6, 1, 2.2, 0.2, 0.08, 0.7 + 0.3 * Math.sin(s.time * 14), 0, 0.07); if (fx.near(x, z)) this.bits(x, h + 0.5, z, R() < dt * 26 ? 1 : 0, 0.7, BLOOD, 2, 0.8); }
  }

  /** Whoever has something from a commander nearby shows it a little. */
  buff(e: Ent, x: number, h: number, z: number, dt: number): void {
    const t = this.s.w.tick, { r } = this.s, g = e.def.b ? e.def.w * 0.5 : e.def.r;
    if (e.firm > t) { r.disc(x, z, g * 1.9, 1, 1.6, 0.62, 0.12, 0.55, 0, 0.06); if (R() < dt * 5) r.emit(6, x + rr(-g, g), h + e.def.tall * rr(0.3, 0.9), z + rr(-g, g), 0, rr(0.5, 1.1), 0, rr(0.5, 0.9), 0.05, 0.02, 3, 1.1, 0.25, 0.4, 0, 0); }
    if (e.leech > t && t - e.hit < 60 && R() < dt * 4) r.emit(6, x + rr(-g, g), h + 0.3, z + rr(-g, g), 0, rr(0.6, 1.2), 0, 0.8, 0.05, 0.02, 2.4, 0.3, 0.16, 0.4, 0, 0);
    if (e.brisk > t && R() < dt * 2.2) r.emit(6, x + rr(-g, g), h + e.def.tall * 0.7, z + rr(-g, g), 0, rr(0.6, 1.1), 0, 0.6, 0.04, 0.02, 2.8, 1.7, 0.5, 0.4, 0, 0);
    if (e.fierce > t && R() < dt * 2.2) { const c = this.s.hue(e.owner); r.emit(6, x + rr(-g, g), h + e.def.tall * 0.7, z + rr(-g, g), 0, rr(0.6, 1.1), 0, 0.6, 0.04, 0.02, c[0], c[1], c[2], 0.4, 0, 0); }
  }
}
