// All sound effects are computed from scratch: noise, filters and ringing steel. No recordings.
const SR = 32000;
type Buf = Float32Array;
const len = (s: number): Buf => new Float32Array(Math.ceil(s * SR));
let seed = 1;
const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
const nz = (): number => rnd() * 2 - 1;

/** Fill by a function of time in seconds. */
const gen = (s: number, f: (t: number, i: number) => number): Buf => { const b = len(s); for (let i = 0; i < b.length; i++) b[i] = f(i / SR, i); return b; };
const mix = (a: Buf, b: Buf, k = 1, at = 0): Buf => { const o = Math.floor(at * SR), n = Math.max(a.length, b.length + o), r = new Float32Array(n); r.set(a); for (let i = 0; i < b.length; i++) r[i + o] += b[i] * k; return r; };
/** State variable filter with a moving cutoff. Returns low, band or high output. */
function filt(b: Buf, kind: 'lp' | 'bp' | 'hp', f: number | ((t: number) => number), q = 0.7): Buf {
  let lo = 0, bd = 0;
  const o = new Float32Array(b.length), k = 1 / q;
  for (let i = 0; i < b.length; i++) {
    const c = Math.min(SR * 0.2, typeof f === 'number' ? f : f(i / SR)), g = Math.tan((Math.PI * c) / SR), a = 1 / (1 + g * (g + k));
    const v = b[i] - lo, x = a * (bd + g * v), l = lo + g * x;
    bd = 2 * x - bd; lo = 2 * l - lo;
    o[i] = kind === 'lp' ? l : kind === 'bp' ? x * k : b[i] - k * x - l;
  }
  return o;
}
const env = (b: Buf, f: (t: number) => number): Buf => { for (let i = 0; i < b.length; i++) b[i] *= f(i / SR); return b; };
const ex = (d: number, a = 0.002) => (t: number): number => (t < a ? t / a : Math.exp(-(t - a) / d));
const noise = (s: number): Buf => gen(s, nz);
/** Sine that slides from f0 to f1. */
const slide = (s: number, f0: number, f1: number, d: number): Buf => { let p = 0; return gen(s, t => { p += (f1 + (f0 - f1) * Math.exp(-t / d)) / SR; return Math.sin(p * 6.2832); }); };
/** Struck metal: inharmonic partials, the high ones die first. */
const bell = (s: number, f: number, parts: readonly number[], d: number): Buf => { const ph = parts.map(() => rnd() * 6.28); return gen(s, t => { let v = 0; for (let i = 0; i < parts.length; i++) v += Math.sin(6.2832 * f * parts[i] * t + ph[i]) * Math.exp((-t / d) * (1 + i * 0.8)) / (1 + i * 0.55); return v * Math.min(1, t * 900); }); };
const STEEL = [1, 1.51, 2.63, 3.47, 4.92, 6.31];
/** Partials of a wine glass: far apart, and they ring long. */
const GLASS = [1, 2.32, 4.25, 6.63];
/** Breaking glass: a crash and a shower of small ringing pieces. */
function shards(s: number, n: number, f: number, spread: number): Buf {
  let b = env(filt(noise(s), 'hp', 2600), ex(0.03, 0.0005));
  b = mix(b, env(filt(noise(s), 'bp', f * 0.9, 1.4), ex(0.05, 0.0005)), 0.7);
  for (let i = 0; i < n; i++) { const t = i < 3 ? rnd() * 0.01 : spread * rnd() ** 1.7; b = mix(b, bell(Math.min(s - t, 0.3), f * (0.7 + rnd() * 1.7), [1, 2.71, 4.9], 0.02 + rnd() * 0.05), (0.32 + rnd() * 0.4) * Math.exp(-t / (spread * 0.6)), t); }
  return b;
}
const drive = (b: Buf, k: number): Buf => { for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k); return b; };
/** Level to a peak and fade the ends. */
function done(b: Buf, peak = 0.9): Buf {
  let m = 1e-6;
  for (const v of b) m = Math.max(m, Math.abs(v));
  const n = Math.min(b.length >> 1, 400);
  for (let i = 0; i < b.length; i++) b[i] *= (peak / m) * Math.min(1, (b.length - i) / n);
  return b;
}
/** Sparse crackle of falling debris. */
const debris = (s: number, rate: number): Buf => { const b = noise(s); let g = 0; for (let i = 0; i < b.length; i++) { if (rnd() < ((rate / SR) * (1 - i / b.length)) * 1.4) g = (0.3 + rnd() * 0.7) * Math.exp((-3 * i) / b.length); b[i] *= g; g *= 0.9965; } return filt(b, 'bp', 1800, 0.8); };

function boom(s: number, low: number, bright: number, tail: number): Buf {
  const body = env(filt(noise(s), 'lp', t => 90 + bright * Math.exp(-t / (tail * 0.28)), 0.6), ex(tail * 0.42, 0.003));
  const sub = env(slide(s, low * 2.6, low, 0.06), ex(tail * 0.36, 0.004));
  const crack = env(filt(noise(s), 'hp', 1400), ex(0.018, 0.0005));
  return drive(mix(mix(mix(body, sub, 1.25), crack, 0.5), debris(s, 26), 0.22, 0.08), 1.7);
}

/** Name, how many variations, how to make one, loudness. */
export const RECIPES: Readonly<Record<string, { n: number; make: (v: number) => Buf; vol: number }>> = {
  kulomet: { n: 3, vol: 0.34, make: v => done(mix(env(filt(noise(0.12), 'bp', 1900 + v * 300, 0.9), ex(0.018)), env(slide(0.12, 330, 120, 0.012), ex(0.022)), 0.9)) },
  delo: { n: 3, vol: 0.62, make: v => done(drive(mix(env(filt(noise(0.7), 'lp', t => 240 + (3600 - v * 300) * Math.exp(-t / 0.045), 0.8), ex(0.1)), env(slide(0.7, 210 - v * 12, 52, 0.035), ex(0.14)), 1.3), 1.9)) },
  delo2: { n: 2, vol: 0.8, make: v => done(drive(mix(env(filt(noise(1.1), 'lp', t => 180 + 3000 * Math.exp(-t / 0.07), 0.8), ex(0.17)), env(slide(1.1, 160 - v * 10, 38, 0.05), ex(0.24)), 1.5), 2.1)) },
  arty: { n: 2, vol: 0.85, make: v => done(drive(mix(env(filt(noise(1.7), 'lp', t => 130 + 2100 * Math.exp(-t / 0.09), 0.7), ex(0.3)), env(slide(1.7, 120 - v * 8, 33, 0.07), ex(0.4)), 1.5), 2)) },
  raketa: { n: 2, vol: 0.44, make: v => done(env(filt(noise(0.85), 'bp', t => 500 + 2600 * Math.sin(Math.min(1, t / 0.5) * 2.4) + v * 150, 1.1), t => Math.min(1, t * 40) * Math.exp(-t / 0.26))) },
  flak: { n: 3, vol: 0.34, make: v => done(mix(env(filt(noise(0.3), 'bp', 900 + v * 160, 0.9), ex(0.03)), env(filt(noise(0.3), 'bp', 2600, 1), ex(0.05)), 0.5, 0.07)) },
  paprsek: { n: 2, vol: 0.32, make: v => { let p = 0; return done(env(filt(gen(0.16, t => { p += (118 + v * 11) / SR; return ((p % 1) * 2 - 1) * (0.6 + 0.4 * Math.sin(t * 900)); }), 'bp', 1500, 0.8), t => Math.min(1, t * 80) * Math.min(1, (0.16 - t) * 30))); } },
  blesk: { n: 3, vol: 0.5, make: v => { let g = 1; const b = filt(noise(0.42), 'hp', 900 + v * 250); return done(mix(env(b, t => { if (rnd() < 0.004) g = rnd() < 0.5 ? 0.12 : 1; return g * Math.exp(-t / 0.1); }), env(slide(0.42, 1900, 90, 0.03), ex(0.05)), 0.7)); } },
  prurazna: { n: 2, vol: 0.72, make: v => done(mix(mix(env(filt(noise(1.1), 'hp', 700), ex(0.03)), env(slide(1.1, 1500 - v * 120, 70, 0.05), ex(0.13)), 1.2), bell(1.1, 410 + v * 30, STEEL, 0.28), 0.4)) },
  plamen: { n: 2, vol: 0.3, make: () => { const b = filt(noise(0.7), 'lp', 900, 0.7); let m = 0; return done(env(b, t => { m += (rnd() - m) * 0.012; return (0.35 + m * 1.2) * Math.min(1, t * 14) * Math.min(1, (0.7 - t) * 7); })); } },
  vybuch1: { n: 3, vol: 0.56, make: v => done(boom(0.9, 62 - v * 5, 2600, 0.42)) },
  vybuch2: { n: 3, vol: 0.8, make: v => done(boom(1.7, 46 - v * 4, 2200, 0.85)) },
  vybuch3: { n: 2, vol: 1, make: v => done(boom(3.2, 34 - v * 3, 1900, 1.7)) },
  bomba: { n: 1, vol: 1.25, make: () => done(drive(mix(mix(boom(7, 24, 1500, 4.2), env(filt(noise(7), 'lp', t => 70 + 260 * Math.exp(-t / 1.6), 0.7), t => Math.min(1, t / 0.5) * Math.exp(-t / 2.2)), 1.5), env(slide(7, 60, 21, 0.8), ex(2.3, 0.02)), 1.1), 1.5)) },
  stit: { n: 3, vol: 0.26, make: v => done(mix(bell(0.5, 760 + v * 90, [1, 2.41, 3.9], 0.12), env(filt(noise(0.5), 'bp', 3200, 2), ex(0.05)), 0.4)) },
  stitdolu: { n: 1, vol: 0.7, make: () => done(mix(env(slide(1.5, 900, 60, 0.32), ex(0.5)), env(filt(noise(1.5), 'bp', t => 2600 * Math.exp(-t / 0.4) + 200, 1.4), ex(0.4)), 0.8)) },
  svar: { n: 3, vol: 0.13, make: () => { let g = 0; const b = filt(noise(0.26), 'bp', 3600, 0.9); return done(env(b, t => { if (rnd() < 0.006) g = rnd(); g *= 0.996; return g * Math.min(1, (0.26 - t) * 20); })); } },
  zdrc: { n: 2, vol: 0.46, make: v => done(mix(env(filt(noise(0.5), 'lp', 1500), ex(0.08)), bell(0.5, 170 + v * 40, STEEL, 0.1), 0.9)) },
  krok: { n: 2, vol: 0.6, make: v => done(mix(env(slide(0.9, 88 - v * 6, 30, 0.05), ex(0.17)), mix(env(filt(noise(0.9), 'lp', 420), ex(0.12)), bell(0.9, 96, STEEL, 0.14), 0.3, 0.05), 0.7)) },
  zem: { n: 1, vol: 1.1, make: () => { let m = 0; return done(drive(env(filt(noise(4.4), 'lp', 130, 0.9), t => { m += (rnd() - m) * 0.003; return (0.4 + m * 1.3) * Math.min(1, t / 0.9) * Math.min(1, (4.4 - t) / 1.1); }), 2)); } },
  start: { n: 1, vol: 1, make: () => done(drive(env(filt(noise(5), 'lp', t => 300 + 900 * Math.min(1, t / 1.4), 0.7), t => Math.min(1, t / 0.5) * Math.min(1, (5 - t) / 2.6)), 1.8)) },
  slunce: { n: 1, vol: 0.55, make: () => { const a = noise(2), b = filt(a, 'bp', 520, 0.6); return done(gen(2, (t, i) => b[i] * 0.8 + Math.sin(6.2832 * 55 * t) * 0.5 + Math.sin(6.2832 * 110.5 * t) * 0.3), 0.8); } },
  sirena: { n: 1, vol: 0.5, make: () => { let p = 0; return done(filt(gen(3, t => { p += (330 + 150 * Math.sin(t * 2.1 - 1.57)) / SR; const q = p % 1; return (q < 0.5 ? 1 : -1) * Math.min(1, t * 6) * Math.min(1, (3 - t) * 3); }), 'lp', 900, 0.8)); } },
  poplach: { n: 1, vol: 0.42, make: () => { let p = 0; return done(filt(gen(0.62, t => { p += (t < 0.28 ? 392 : 311) / SR; const q = p % 1, g = t < 0.28 ? t : t - 0.3; return g < 0 ? 0 : ((q * 2 - 1) * 0.7 + (q < 0.5 ? 0.3 : -0.3)) * Math.min(1, g * 60) * Math.exp(-g / 0.2); }), 'lp', 1500, 0.9)); } },
  /* The Swarm: shells that crack, jaws, acid and wings */
  kous: { n: 4, vol: 0.4, make: v => { let g = 0; const b = filt(noise(0.2), 'bp', t => 2300 - v * 260 - 4200 * t, 1.6); return done(mix(mix(env(b, t => { if (rnd() < 0.011) g = 0.4 + rnd() * 0.6; g *= 0.9925; return g * Math.exp(-t / 0.055); }), env(slide(0.2, 260 - v * 22, 92, 0.014), ex(0.028)), 0.85), env(filt(noise(0.2), 'bp', 900, 2.2), ex(0.012)), 0.6, 0.045)); } },
  bodec: { n: 3, vol: 0.34, make: v => done(mix(env(filt(noise(0.26), 'bp', t => 900 + 3300 * Math.exp(-t / 0.03) + v * 180, 1.5), t => Math.min(1, t * 260) * Math.exp(-t / 0.045)), env(slide(0.26, 640 + v * 60, 210, 0.02), ex(0.018)), 0.55)) },
  plivnuti: { n: 3, vol: 0.46, make: v => { let p = 0, m = 0; return done(mix(env(filt(noise(0.42), 'bp', t => 420 + 1500 * Math.exp(-t / 0.05) + 160 * Math.sin(t * 95), 2.6), t => Math.min(1, t * 90) * Math.exp(-t / 0.075)), env(gen(0.42, t => { m += (rnd() - 0.5 - m) * 0.02; p += (150 - v * 12 + 330 * Math.exp(-t / 0.05) + m * 260) / SR; return Math.sin(p * 6.2832); }), t => Math.min(1, t * 60) * Math.exp(-t / 0.08)), 0.9)); } },
  rozprsk: { n: 3, vol: 0.4, make: v => { let g = 0; const b = filt(noise(0.7), 'bp', t => 1500 - v * 150 + 900 * Math.exp(-t / 0.06), 1.2), z = filt(noise(0.7), 'hp', 3800); return done(mix(env(b, t => { if (rnd() < 0.0035) g = rnd(); g *= 0.9985; return Math.exp(-t / 0.05) * 0.9 + g * Math.exp(-t / 0.16) * 0.7; }), env(z, t => Math.min(1, t * 20) * Math.exp(-t / 0.22)), 0.26)); } },
  sit: { n: 2, vol: 0.34, make: v => done(mix(env(filt(noise(0.5), 'bp', t => 2600 + 1900 * t + v * 300, 1.1), t => Math.min(1, t * 16) * Math.exp(-t / 0.09)), env(slide(0.5, 170, 420 + v * 40, 0.12), t => Math.min(1, t * 24) * Math.exp(-t / 0.07)), 0.45, 0.04)) },
  krunyr: { n: 4, vol: 0.5, make: v => { let g = 0; const b = filt(noise(0.6), 'bp', t => 1700 - v * 170 - 1100 * t, 1.9), w = filt(noise(0.6), 'lp', 620); return done(mix(mix(env(b, t => { if (rnd() < 0.006 * Math.exp(-t / 0.2) + 0.0004) g = 0.5 + rnd() * 0.5; g *= 0.9935; return g; }), env(w, t => Math.min(1, t * 80) * Math.exp(-t / 0.09)), 1.5), env(slide(0.6, 190 - v * 14, 58, 0.03), ex(0.06)), 0.9)); } },
  vylihnuti: { n: 3, vol: 0.3, make: v => { let p = 0; return done(mix(env(filt(noise(0.5), 'bp', t => 380 + 1300 * t, 3), t => Math.min(1, t * 30) * Math.exp(-t / 0.07)), env(gen(0.5, t => { p += (900 + v * 170 + 700 * Math.sin(t * 46)) / SR; return Math.sin(p * 6.2832); }), t => (t < 0.09 ? 0 : Math.exp(-(t - 0.09) / 0.05) * (0.5 + 0.5 * Math.sin(t * 210)))), 0.35)); } },
  bzukot: { n: 2, vol: 0.32, make: v => { let p = 0, q = 0; return done(env(filt(gen(1.5, t => { const k = 1 + 0.05 * Math.sin(t * 23) + 0.04 * Math.sin(t * 9.1); p += ((172 + v * 26) * k) / SR; q += ((231 + v * 21) * k * k) / SR; return ((p % 1) * 2 - 1) * 0.6 + ((q % 1) * 2 - 1) * 0.5; }), 'bp', 780, 0.7), t => Math.min(1, t * 4) * Math.min(1, (1.5 - t) * 2.4) * (0.75 + 0.25 * Math.sin(t * 61)))); } },
  rev: { n: 2, vol: 1, make: v => { let p = 0, m = 0; return done(drive(mix(env(filt(gen(2.6, t => { m += (rnd() - 0.5 - m) * 0.004; p += (74 - v * 9 + 46 * Math.sin(Math.min(1, t / 1.5) * 3.1) + m * 90) / SR; const q = p % 1; return (q * 2 - 1) + (((p * 1.007) % 1) * 2 - 1) * 0.6; }), 'bp', t => 420 + 520 * Math.sin(Math.min(1, t / 1.8) * 3.1), 0.8), t => Math.min(1, t * 7) * Math.min(1, (2.6 - t) * 1.1)), env(filt(noise(2.6), 'bp', 1300, 0.8), t => Math.min(1, t * 6) * Math.min(1, (2.6 - t) * 1.2) * 0.4), 0.8), 1.9)); } },
  /* The Crystals: chimes, singing glass, splinters and stone */
  cink: { n: 3, vol: 0.42, make: v => done(mix(mix(bell(0.4, 1240 + v * 190, GLASS, 0.075), env(slide(0.4, 3400, 900 + v * 90, 0.018), ex(0.022, 0.0006)), 0.75), env(filt(noise(0.4), 'hp', 5200), ex(0.012, 0.0004)), 0.4)) },
  strepeni: { n: 4, vol: 0.6, make: v => done(shards(0.95, 20, 2300 - v * 190, 0.42)) },
  prasknuti: { n: 3, vol: 0.32, make: v => done(mix(mix(bell(0.5, 860 + v * 120, GLASS, 0.1), env(slide(0.5, 2100, 330, 0.05), ex(0.06)), 0.7), shards(0.5, 5, 3100, 0.14), 0.5)) },
  zpev: { n: 3, vol: 0.2, make: v => { const f = [392, 440, 523.3][v]; let p = 0; return done(env(gen(0.24, t => { p += (f * (1 + 0.006 * Math.sin(t * 70))) / SR; const q = p * 6.2832; return Math.sin(q) + 0.55 * Math.sin(q * 2.0) + 0.4 * Math.sin(q * 3.01) + 0.28 * Math.sin(q * 5.98) * (0.6 + 0.4 * Math.sin(t * 310)); }), t => Math.min(1, t * 34) * Math.min(1, (0.24 - t) * 13))); } },
  kopi: { n: 2, vol: 0.66, make: v => done(mix(mix(mix(env(slide(1.4, 260, 3000 - v * 300, 0.05), t => (t < 0.09 ? t / 0.09 : Math.exp(-(t - 0.09) / 0.02)) * 0.7), bell(1.3, 494 + v * 60, GLASS, 0.42), 1, 0.085), env(slide(1.3, 240, 46, 0.045), ex(0.14)), 1.3, 0.085), env(filt(noise(1.3), 'hp', 1800), ex(0.045)), 0.8, 0.085)) },
  cepel: { n: 3, vol: 0.46, make: v => done(mix(env(filt(noise(0.42), 'bp', t => 2400 + 5200 * Math.min(1, t / 0.09) + v * 260, 1.7), t => Math.min(1, t * 60) * Math.exp(-t / 0.05)), bell(0.42, 1870 + v * 230, GLASS, 0.085), 0.5, 0.03)) },
  zjeveni: { n: 3, vol: 0.5, make: v => { let b = env(filt(noise(0.95), 'bp', t => 700 + 3600 * (t / 0.42) ** 2, 1.6), t => (t < 0.42 ? (t / 0.42) ** 2 * 0.55 : 0.55 * Math.exp(-(t - 0.42) / 0.05))); [1, 1.5, 2, 3].forEach((k, i) => { b = mix(b, env(slide(0.6, 261.6 * k * [1, 1.12, 1.26][v] * 0.92, 261.6 * k * [1, 1.12, 1.26][v], 0.08), t => Math.min(1, t * 9) * Math.exp(-t / 0.17)), 0.42 / (1 + i * 0.3), 0.14 + i * 0.07); }); return done(b); } },
  skok: { n: 2, vol: 0.36, make: v => done(mix(env(filt(noise(0.46), 'bp', t => 500 + 5200 * Math.sin(Math.min(1, t / 0.24) * 3.1416) + v * 200, 2.2), t => Math.min(1, t * 24) * Math.exp(-t / 0.13)), bell(0.4, 1480 + v * 180, GLASS, 0.07), 0.55, 0.13)) },
  temno: { n: 2, vol: 0.7, make: v => done(drive(mix(env(filt(noise(1.3), 'lp', t => 120 + 1500 * (Math.min(t, 0.4) / 0.4) ** 3 * (t < 0.4 ? 1 : Math.exp(-(t - 0.4) / 0.06)), 1.1), t => (t < 0.4 ? (t / 0.4) ** 2 : Math.exp(-(t - 0.4) / 0.16))), env(slide(1.3, 34, 92 - v * 8, 0.25), t => Math.min(1, t * 3.4) * (t < 0.44 ? 1 : Math.exp(-(t - 0.44) / 0.24))), 1.4), 1.7)) },
  kamen: { n: 3, vol: 0.72, make: v => done(drive(mix(mix(env(filt(noise(1.1), 'lp', t => 210 + 1500 * Math.exp(-t / 0.035), 0.8), ex(0.13)), env(slide(1.1, 150 - v * 12, 40, 0.04), ex(0.16)), 1.3), debris(1.1, 60), 0.6, 0.05), 1.8)) },
  zatmeni: { n: 1, vol: 0.8, make: () => { let b = len(4.2); [220, 277.2, 329.6, 440, 554.4].forEach((f, i) => { b = mix(b, env(slide(4, f, f * 0.5, 1.1), t => Math.min(1, t * 2.2) * Math.exp(-t / 1.15)), 0.5 / (1 + i * 0.25), i * 0.05); }); return done(mix(mix(b, env(slide(4.2, 70, 31, 0.7), t => Math.min(1, t * 2) * Math.exp(-t / 1.2)), 1.2), env(filt(noise(4.2), 'bp', t => 3200 * Math.exp(-t / 0.7) + 160, 1.5), t => Math.min(1, t * 1.6) * Math.exp(-t / 0.8)), 0.6)); } },
  /* The Rust: nails, sheets, chains, creaking hinges, a bell and whatever answers it */
  hreby: { n: 4, vol: 0.36, make: v => done(mix(mix(mix(env(filt(noise(0.16), 'bp', 1500 + v * 190, 1.3), ex(0.014, 0.0004)), bell(0.16, 1180 + v * 150, [1, 1.51, 2.63], 0.02), 0.6), env(slide(0.16, 420, 130, 0.01), ex(0.016)), 0.7), env(filt(noise(0.16), 'bp', 2900, 1.4), t => (t < 0.02 ? 0 : 0.5 * Math.exp(-(t - 0.02) / 0.03))), 0.5)) },
  retez: { n: 3, vol: 0.4, make: v => { let b = env(filt(noise(0.8), 'bp', 3100, 0.8), t => 0.1 * Math.exp(-t / 0.3)); for (let i = 0; i < 15; i++) b = mix(b, bell(0.2, 1250 + rnd() * 1500 - v * 120, STEEL, 0.022), (0.35 + rnd() * 0.65) * (1 - i / 19), i * 0.034 + rnd() * 0.02); return done(b); } },
  rez: { n: 3, vol: 0.26, make: () => { let g = 0, m = 0; const b = filt(filt(noise(0.6), 'bp', t => 1900 + 500 * Math.sin(t * 31), 0.9), 'lp', 3600), c = filt(noise(0.6), 'bp', 900, 1.6); return done(mix(env(b, t => { m += (rnd() - m) * 0.02; return (0.4 + m) * Math.min(1, t * 16) * Math.min(1, (0.6 - t) * 7); }), env(c, t => { if (rnd() < 0.004) g = rnd(); g *= 0.994; return g * Math.min(1, (0.6 - t) * 8); }), 1.1)); } },
  plech: { n: 4, vol: 0.62, make: v => { let b = mix(boom(1.25, 60 - v * 4, 1700, 0.42), bell(1.2, 118 + v * 17, [1, 1.37, 1.93, 2.71, 3.62, 5.13, 7.4], 0.22), 1.1); for (let i = 0; i < 7; i++) b = mix(b, bell(0.4, 260 + rnd() * 700, STEEL, 0.045 + rnd() * 0.05), 0.24 + rnd() * 0.24, 0.05 + rnd() * 0.5); return done(drive(b, 1.5)); } },
  skripot: { n: 3, vol: 0.32, make: v => { let p = 0, k = 0; const b = gen(0.95, t => { p += (34 + v * 9 + 190 * Math.sin(Math.min(1, t / 0.8) * 3.1) ** 2 + 24 * Math.sin(t * 27)) / SR; if (p >= 1) { p -= 1; k = 0.6 + rnd() * 0.4; } k *= 0.982; return k * (rnd() * 0.6 + 0.4); }); return done(mix(mix(filt(b, 'bp', t => 980 + v * 140 + 620 * Math.sin(t * 3.4), 5), filt(b, 'bp', 2350, 4), 0.5), bell(0.3, 210 + v * 30, STEEL, 0.06), 0.7, 0.7)); } },
  vstan: { n: 3, vol: 0.5, make: v => { let p = 0, q = 0; const b = gen(1.35, t => { const f = 62 + v * 7 + 74 * (t / 1.35) ** 2 + 3 * Math.sin(t * 33); p += f / SR; q += (f * 1.51) / SR; return ((p % 1) * 2 - 1) + ((q % 1) * 2 - 1) * 0.5 + nz() * 0.25; }); return done(mix(mix(env(filt(b, 'bp', t => 320 + 900 * (t / 1.1) ** 2, 1.8), t => Math.min(1, (t / 0.75) ** 2) * (t < 1 ? 1 : Math.exp(-(t - 1) / 0.08))), env(filt(noise(1.35), 'bp', t => 700 + 2900 * t, 1.5), t => (t < 0.9 ? (t / 0.9) ** 3 * 0.7 : 0.7 * Math.exp(-(t - 0.9) / 0.03))), 0.7), bell(0.42, 172 + v * 22, STEEL, 0.1), 1, 0.92)); } },
  zvon: { n: 1, vol: 1.05, make: () => { const f = 174.6; let b = len(4.6); [[0.5, 1.8, 0.5], [1, 1.25, 0.8], [1.19, 1.05, 0.75], [1.5, 0.7, 0.4], [2, 0.9, 0.9], [2.51, 0.42, 0.35], [2.66, 0.38, 0.3], [3.01, 0.32, 0.4], [4.17, 0.2, 0.3], [5.43, 0.12, 0.25]].forEach(([k, d, v]) => { b = mix(b, gen(4.5, t => Math.sin(6.2832 * f * k * t * (1 + 0.0004 * Math.sin(t * 5))) * Math.exp(-t / d) * (1 + 0.16 * Math.sin(t * 6.1 * k)) * Math.min(1, t * 500)), v); }); return done(mix(b, env(filt(noise(4.6), 'bp', 1900, 0.8), ex(0.02, 0.0006)), 0.9)); } },
  duch: { n: 3, vol: 0.34, make: v => { let p = 0; return done(mix(env(gen(0.42, t => { p += ((620 + v * 90) * (0.55 + 0.75 * Math.exp(-t / 0.07)) * (1 + 0.03 * Math.sin(t * 62))) / SR; return Math.sin(p * 6.2832) + 0.35 * Math.sin(p * 12.566 + 1); }), t => Math.min(1, t * 70) * Math.exp(-t / 0.09)), env(filt(noise(0.42), 'bp', t => 1500 - 1900 * t + v * 160, 3.2), t => Math.min(1, t * 40) * Math.exp(-t / 0.1)), 1.3)); } },
  duse: { n: 2, vol: 0.34, make: v => { let p = 0; return done(mix(env(gen(1.2, t => { p += ((430 + v * 60) * (1 + 1.15 * (t / 1.2) ** 0.7) * (1 + 0.024 * Math.sin(t * 39))) / SR; return Math.sin(p * 6.2832) + 0.24 * Math.sin(p * 18.85); }), t => Math.min(1, t * 5) * Math.exp(-t / 0.36)), env(filt(noise(1.2), 'bp', t => 900 + 2600 * t, 3), t => Math.min(1, t * 5) * Math.exp(-t / 0.3)), 0.9)); } },
  rozpad: { n: 3, vol: 0.36, make: v => { let b = mix(env(filt(noise(0.9), 'lp', t => 300 + 900 * Math.exp(-t / 0.08), 0.8), ex(0.13)), debris(0.9, 90), 1.3); for (let i = 0; i < 6; i++) b = mix(b, bell(0.24, 480 + rnd() * 900 - v * 60, STEEL, 0.03), 0.25 + rnd() * 0.2, 0.03 + rnd() * 0.4); return done(b); } },
  skladani: { n: 2, vol: 0.5, make: v => { let b = env(filt(noise(1.3), 'bp', t => 2300 - 900 * t, 0.9), t => 0.24 * Math.min(1, t * 9) * Math.min(1, (1.3 - t) * 2)); for (const [t, f, g] of [[0.02, 190, 1], [0.21, 262, 0.6], [0.36, 224, 0.8], [0.62, 310, 0.5], [0.86, 150, 1.1]]) b = mix(b, mix(bell(0.42, f * (1 + v * 0.13), STEEL, 0.085), env(slide(0.42, 150, 62, 0.02), ex(0.05)), 0.9), g, t); return done(b); } },
  soud: { n: 1, vol: 1, make: () => { let p = 0, q = 0, m = 0; const b = gen(4.8, t => { const f = 55 * (1 + 0.5 * Math.min(1, Math.max(0, t - 2.4) / 1)); p += f / SR; q += (f * 1.006) / SR; return ((p % 1) * 2 - 1) + ((q % 1) * 2 - 1) + (((p * 1.5) % 1) * 2 - 1) * 0.5; }), r = noise(4.8); return done(drive(mix(env(filt(b, 'lp', t => 180 + 900 * Math.min(1, t / 2.6), 1.2), t => Math.min(1, t * 2.2) * Math.min(1, (4.8 - t) * 0.9)), env(filt(r, 'lp', 150, 0.9), t => { m += (rnd() - m) * 0.004; return (0.6 + m * 1.6) * Math.min(1, t / 1.2) * Math.min(1, (4.8 - t) * 0.9); }), 1.3), 1.6)); } },
  /* Interface: relays, hammers and bars */
  klik: { n: 2, vol: 0.3, make: v => done(mix(env(filt(noise(0.05), 'bp', 2400 + v * 400, 1.6), ex(0.005, 0.0004)), env(slide(0.05, 420, 180, 0.004), ex(0.008)), 0.8)) },
  vyber: { n: 2, vol: 0.24, make: v => done(mix(env(filt(noise(0.09), 'bp', 1500, 2), ex(0.008, 0.0005)), bell(0.09, 880 + v * 60, [1, 2.7], 0.025), 0.6)) },
  rozkaz: { n: 2, vol: 0.28, make: v => done(mix(env(slide(0.14, 620 + v * 40, 560, 0.05), t => ex(0.02)(t)), env(slide(0.14, 830 + v * 40, 780, 0.05), t => (t < 0 ? 0 : ex(0.025)(t))), 0.9, 0.055)) },
  utok: { n: 2, vol: 0.36, make: v => done(drive(mix(env(slide(0.18, 300 - v * 20, 210, 0.06), ex(0.03)), env(slide(0.18, 230, 150, 0.06), ex(0.04)), 1, 0.06), 2.4)) },
  stavba: { n: 3, vol: 0.4, make: v => done(mix(bell(0.45, 330 + v * 45, STEEL, 0.09), env(slide(0.45, 190, 70, 0.02), ex(0.05)), 1.1)) },
  chyba: { n: 1, vol: 0.34, make: () => { let p = 0; return done(filt(gen(0.24, t => { p += 104 / SR; return ((p % 1) * 2 - 1) * (t < 0.1 || t > 0.13 ? 1 : 0) * Math.min(1, (0.24 - t) * 20); }), 'lp', 900)); } },
  hotovo: { n: 1, vol: 0.4, make: () => done(mix(mix(bell(1.2, 587.3, [1, 2.76, 5.4], 0.28), bell(1.2, 880, [1, 2.76, 5.4], 0.32), 0.9, 0.11), env(slide(1.2, 160, 60, 0.02), ex(0.05)), 0.7)) },
  stroj: { n: 2, vol: 0.3, make: v => { let p = 0; return done(mix(env(filt(gen(0.6, t => { p += (46 + v * 6 + 40 * t) / SR; return ((p % 1) * 2 - 1) + nz() * 0.3; }), 'lp', 520, 1.1), t => Math.min(1, t * 9) * Math.exp(-t / 0.2)), bell(0.6, 260, STEEL, 0.05), 0.4)); } },
  povyseni: { n: 1, vol: 0.55, make: () => { let b = len(2.4); [440, 587.3, 698.5, 880].forEach((f, i) => { b = mix(b, bell(1.6, f, [1, 2.01, 2.99, 4.1], 0.42), 0.8, i * 0.13); }); return done(mix(b, env(slide(2.4, 200, 55, 0.05), ex(0.2)), 0.8)); } },
  vlna: { n: 1, vol: 0.6, make: () => { let p = 0, q = 0; return done(filt(gen(2.2, t => { p += 73.4 / SR; q += 110.3 / SR; return (((p % 1) * 2 - 1) + ((q % 1) * 2 - 1)) * Math.min(1, t * 5) * Math.exp(-Math.max(0, t - 0.9) / 0.4); }), 'lp', t => 260 + 900 * Math.min(1, t / 0.5) * Math.exp(-t / 1.1), 1.2)); } },
  hrom: { n: 3, vol: 0.95, make: v => { let m = 0; return done(drive(mix(env(filt(noise(5), 'lp', t => 70 + 900 * Math.exp(-t / (0.12 + v * 0.1)) + 60 * Math.exp(-t / 1.6), 0.7), t => { m += (rnd() - m) * 0.0022; return Math.min(1, t * (v ? 9 : 60)) * (0.25 + m * 1.5) * Math.exp(-t / 1.5); }), env(filt(noise(5), 'bp', 1500 - v * 300, 0.6), t => (v ? 0 : Math.exp(-t / 0.06)) + 0.12 * Math.exp(-t / 0.4)), 0.5), 2.2)); } },
  svist: { n: 2, vol: 0.5, make: v => { let p = 0; return done(mix(env(gen(1.4, t => { p += (1500 - v * 200 - 820 * (t / 1.4) ** 1.5) / SR; return Math.sin(p * 6.2832) + 0.3 * Math.sin(p * 12.566); }), t => Math.min(1, t * 1.6) * 0.5), env(filt(noise(1.4), 'bp', t => 2600 - 1500 * (t / 1.4), 1.2), t => (t / 1.4) ** 2), 1.2)); } },
  radio: { n: 1, vol: 0.4, make: () => { let p = 0; const b = gen(0.95, t => { const on = t < 0.12 || (t > 0.2 && t < 0.32) || (t > 0.4 && t < 0.72); p += (t > 0.4 ? 1180 : 885) / SR; return on ? Math.sin(p * 6.2832) * 0.8 : 0; }); return done(mix(filt(b, 'bp', 1200, 0.9), env(filt(noise(0.95), 'bp', 2100, 1.2), t => (t < 0.8 ? 0.35 : Math.exp(-(t - 0.8) / 0.03) * 0.35)), 0.6)); } },
  jadro: { n: 1, vol: 0.5, make: () => { let b = len(2.6); [220, 330, 440, 660, 990].forEach((f, i) => { b = mix(b, env(slide(2.2, f * 0.5, f, 0.16), t => Math.min(1, t * 7) * Math.exp(-t / 0.75)), 0.5 / (1 + i * 0.35), i * 0.07); }); return done(b); } },
  vitr: { n: 1, vol: 0.55, make: () => { const L = 6, F = 1, a = filt(noise(L + F), 'bp', t => 420 + 190 * Math.sin((t / L) * 12.566) + 90 * Math.sin((t / L) * 31.4), 0.9), b = len(L), n = L * SR, f = F * SR; for (let i = 0; i < n; i++) { const t = i / SR, k = i < f ? i / f : 1; b[i] = (a[i] * k + (i < f ? a[n + i] * (1 - k) : 0)) * (0.65 + 0.35 * Math.sin((t / L) * 6.2832 * 3)); } let m = 1e-6; for (const q of b) m = Math.max(m, Math.abs(q)); for (let i = 0; i < n; i++) b[i] *= 0.9 / m; return b; } },
  /* Drums and steel for the music */
  kopak: { n: 1, vol: 0.9, make: () => done(drive(mix(env(slide(0.5, 170, 44, 0.03), ex(0.16)), env(filt(noise(0.5), 'lp', 2200), ex(0.008, 0.0005)), 0.4), 1.6)) },
  tom: { n: 1, vol: 0.7, make: () => done(mix(env(slide(0.7, 150, 74, 0.05), ex(0.2)), env(filt(noise(0.7), 'lp', 700), ex(0.05)), 0.5)) },
  rana: { n: 1, vol: 0.6, make: () => done(mix(env(filt(noise(0.4), 'bp', 1700, 0.6), ex(0.075)), env(slide(0.4, 260, 150, 0.02), ex(0.05)), 0.8)) },
  sykot: { n: 1, vol: 0.3, make: () => done(env(filt(noise(0.09), 'hp', 6200), ex(0.016, 0.0006))) },
  kovadlina: { n: 2, vol: 0.5, make: v => done(mix(bell(1.7, v ? 587.3 : 440, STEEL, 0.36), env(filt(noise(1.7), 'hp', 2400), ex(0.008, 0.0004)), 0.6)) },
};
export const RATE = SR;
