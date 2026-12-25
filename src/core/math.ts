// Deterministic math. The simulation may only use + - * / Math.sqrt Math.floor
// and the functions below, so every JavaScript engine produces identical bits
// (iPhone Safari and Chrome on a Mac must agree for the two-player mode).

export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;
export const HPI = 1.5707963267948966;

export function wrap(a: number): number {
  return a - TAU * Math.floor((a + PI) / TAU);
}

export function sin(x: number): number {
  x = x - TAU * Math.floor((x + PI) / TAU);
  if (x > HPI) x = PI - x;
  else if (x < -HPI) x = -PI - x;
  const s = x * x;
  return x * (0.9999999995 + s * (-0.16666665668 + s * (0.00833302513 + s * (-0.00019807414 + s * 0.0000026019))));
}

export function cos(x: number): number {
  return sin(x + HPI);
}

export function atan2(y: number, x: number): number {
  if (x === 0 && y === 0) return 0;
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const inv = ay > ax;
  const z = inv ? ax / ay : ay / ax;
  const s = z * z;
  let r = z * (0.999866 + s * (-0.3302995 + s * (0.180141 + s * (-0.085133 + s * 0.0208351))));
  if (inv) r = HPI - r;
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}

/** Signed shortest turn from angle a to angle b. */
export function angDiff(a: number, b: number): number {
  return wrap(b - a);
}

/** Turn angle a towards b by at most step. */
export function turnTo(a: number, b: number, step: number): number {
  const d = wrap(b - a);
  if (d > step) return wrap(a + step);
  if (d < -step) return wrap(a - step);
  return b;
}

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
export function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

/** Small seeded generator (mulberry32). State is one integer, so it saves and hashes easily. */
export class Rng {
  s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number): number {
    return Math.floor(this.next() * n);
  }
  range(a: number, b: number): number {
    return a + (b - a) * this.next();
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
}

export function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Value noise in 0..1. */
export function vnoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal noise in roughly 0..1. */
export function fbm(x: number, y: number, seed: number, oct: number): number {
  let a = 0.5, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x, y, seed + i * 101);
    n += a;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    a *= 0.5;
  }
  return s / n;
}
