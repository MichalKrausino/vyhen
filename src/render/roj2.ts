// Structures of the Swarm: hives, sacs and thorns that grow out of wax. +X faces the camera.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, Kit, PK } from './kit.js';

type V3 = [number, number, number];
const pi = Math.PI, sin = Math.sin, cos = Math.cos;

/** Mound of wax that the building stands in, a little uneven. */
const mound = (m: Mesh, r: number, h: number, mat: Mat = M.voskT): void => {
  m.mat(mat).push().pitch(pi / 2).loft([[-0.5, 0, r * 1.02, r * 1.02], [0.02, 0, r * 0.98, r * 0.98], [h * 0.5, 0, r * 0.84, r * 0.84], [h * 0.86, 0, r * 0.6, r * 0.6], [h, 0, r * 0.32, r * 0.32], [h * 1.02, 0, 0.01, 0.01]], { seg: 16, ridge: 0.03 }).pop();
};
/** Upright body of revolution: height and radius pairs. */
const urn = (m: Mesh, q: readonly (readonly [number, number])[], seg = 16, ridge = 0, band?: readonly [Mat, Mat]): void => { m.push().pitch(pi / 2).loft(q.map(([y, r]) => [y, 0, r, r] as const), { seg, ridge, band }).pop(); };
/** Curved rib standing out of the ground and leaning over the middle. */
const rib = (m: Mesh, a: number, r0: number, h: number, r1: number, w: number, mat: Mat = M.rohovina): void => {
  const c = cos(a), s = sin(a);
  m.mat(mat).limb([[c * r0, -0.1, s * r0], [c * r0 * 1.16, h * 0.42, s * r0 * 1.16], [c * (r0 * 0.75 + r1 * 0.25) * 1.05, h * 0.82, s * (r0 * 0.75 + r1 * 0.25) * 1.05], [c * r1, h, s * r1]], [w, w * 0.9, w * 0.62, w * 0.1], { seg: 7 });
};
/** Round openings of a comb with light inside, set into a wall that faces direction a. */
const cells = (m: Mesh, r: number, y: number, a0: number, a1: number, n: number, s: number): void => { m.fine(() => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1); m.push().yaw(a).move(r, y + (i % 2 ? s * 0.9 : 0), 0).pitch(-pi / 2); m.mat(M.vosk).tor(0, 0, 0, s, s * 0.3, { seg: 6 }); m.mat(M.jantar).cyl(0, 0.0, 0, s * 0.84, 0.03, { seg: 6, b: 0 }); m.pop(); } }); };
const root = (m: Mesh, a: number, r0: number, r1: number, w: number, h = 0.2): void => { const c = cos(a), s = sin(a), q = a + 0.3; m.mat(M.rohovina).limb([[c * r0, h, s * r0], [c * (r0 * 0.5 + r1 * 0.5), h * 0.75, s * (r0 * 0.5 + r1 * 0.5)], [cos(q) * r1, -0.04, sin(q) * r1]], [w, w * 0.8, w * 0.25], { seg: 6 }); };
/** Fingers of horn that hold a sac from outside. */
const grip = (m: Mesh, r: number, n = 5, mat: Mat = M.rohovina): void => { m.mat(mat); for (let i = 0; i < n; i++) { const a = (i / n) * pi * 2 + 0.3; m.limb([[cos(a) * r * 0.55, -r * 0.8, sin(a) * r * 0.55], [cos(a) * r * 1.02, -r * 0.32, sin(a) * r * 1.02], [cos(a) * r * 1.08, r * 0.3, sin(a) * r * 1.08], [cos(a) * r * 0.82, r * 0.82, sin(a) * r * 0.82]], [r * 0.17, r * 0.14, r * 0.1, r * 0.02], { seg: 5 }); } };
/** Egg in a wax cup. */
const egg = (m: Mesh, x: number, y: number, z: number, r: number): void => { m.mat(M.vosk).push().move(x, y - r * 0.2, z).pitch(pi / 2).loft([[-r * 0.8, 0, r * 0.7, r * 0.7], [0, 0, r * 1.02, r * 1.02], [r * 0.34, 0, r * 0.98, r * 0.98]], { seg: 9 }).pop(); m.mat(M.jantar).push().move(x, y, z).pitch(pi / 2).loft([[-r * 0.6, 0, r * 0.5, r * 0.5], [0, 0, r * 0.86, r * 0.86], [r * 0.7, 0, r * 0.66, r * 0.66], [r * 1.2, 0, r * 0.05, r * 0.05]], { seg: 9 }).pop(); };

/* ───────────── Heart and sources ───────────── */

BUILD.hnizdo = k => {
  k.body(m => {
    mound(m, 2.0, 0.7);
    for (let i = 0; i < 9; i++) root(m, i * 0.698 + 0.2, 1.4, 1.98, 0.17, 0.42);
    // The tower: comb wrapped in plates of horn
    urn(m, [[0.2, 1.42], [0.75, 1.36], [1.3, 1.12], [1.8, 0.86], [2.2, 0.62], [2.42, 0.44]], 18, 0.02);
    m.mat(M.vosk); urn(m, [[0.2, 1.42], [0.75, 1.38], [1.3, 1.14], [1.8, 0.88], [2.2, 0.62], [2.4, 0.4]], 18);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.52;
      m.push().yaw(a).move(1.02, 0.95, 0).pitch(pi / 2 - 0.42).mat(M.krunyr).loft([[-0.72, 0, 0.05, 0.12], [-0.44, 0.06, 0.16, 0.42], [0.04, 0.09, 0.17, 0.44], [0.5, 0.05, 0.12, 0.28], [0.86, 0, 0.03, 0.05]], { under: 0.3, seg: 12 }).pop();
      m.mat(M.slonovina).push().yaw(a).limb([[0.72, 1.72, 0], [0.98, 2.2, 0], [0.84, 2.66, 0]], [0.12, 0.08, 0.01], { seg: 7 }).pop();
    }
    cells(m, 1.32, 0.56, -1.0, 1.0, 5, 0.15); cells(m, 1.05, 1.32, -0.7, 0.7, 4, 0.12); cells(m, 1.34, 0.5, 2.0, 4.2, 5, 0.13);
    // Mouth of the hive
    m.push().move(1.44, 0.34, 0).pitch(-pi / 2 + 0.22).mat(M.rohovina).tor(0, 0, 0, 0.36, 0.1, { seg: 16 }).mat(M.jantar).cyl(0, -0.06, 0, 0.32, 0.05, { seg: 14, b: 0 }).pop();
  });
  for (const [x, z, r] of [[-1.35, 1.2, 0.42], [-1.45, -1.05, 0.36], [1.05, -1.45, 0.34], [0.95, 1.5, 0.3]]) k.pulse(x, 0.42, z, 0.06, m => { m.mat(M.jantar).blob(0, r * 0.2, 0, r * 0.86, r, r * 0.86, 12); grip(m, r); });
  k.turret(0, m => {
    m.mat(M.maso).blob(0, -0.2, 0, 0.34, 0.2, 0.34, 12);
    m.mat(M.krunyr).loft([[-0.42, 0.0, 0.06, 0.1], [-0.24, 0.05, 0.24, 0.3], [0.1, 0.06, 0.25, 0.3], [0.38, 0.0, 0.15, 0.19]], { under: 0.8, seg: 14 });
    m.mat(M.oko).both(s => m.blob(0.18, 0.16, s * 0.21, 0.08, 0.06, 0.06, 8));
    m.mat(M.jed).blob(0.02, -0.16, 0, 0.24, 0.13, 0.18, 10);
  });
  k.gun(0, 0.12, m => { m.mat(M.rohovina).limb([[0.26, 0, 0], [0.46, 0, 0], [0.62, 0.01, 0]], [0.13, 0.1, 0.12], { seg: 9 }); m.mat(M.jed).cyl(0.6, 0.01, 0, 0.09, 0.025, { axis: 'x', seg: 9 }); });
};

const sucker = (lvl: number) => (k: Kit): void => {
  const H = [1.05, 1.36, 1.74][lvl], R = [0.52, 0.6, 0.68][lvl];
  k.body(m => {
    mound(m, 0.95, 0.24);
    m.mat(M.oreDark).rock(0, 0.0, 0, 0.42, 0.24, 7, 8);
    m.fine(() => m.mat(M.ore).rock(0.12, 0.05, 0.1, 0.18, 0.22, 11).rock(-0.14, 0.05, -0.08, 0.14, 0.2, 4));
    // Clawed legs hold on to the vein
    for (let i = 0; i < 5 + lvl; i++) { const a = (i / (5 + lvl)) * pi * 2 + 0.3, c = cos(a), s = sin(a); m.mat(M.krunyr).limb([[c * R * 0.5, H * 0.8, s * R * 0.5], [c * 0.86, H * 0.86, s * 0.86], [c * 0.98, H * 0.34, s * 0.98]], [0.12, 0.1, 0.075], { seg: 7 }); m.mat(M.rohovina).limb([[c * 0.98, H * 0.34, s * 0.98], [c * 0.94, 0.12, s * 0.94], [c * 0.72, -0.02, s * 0.72]], [0.08, 0.055, 0.015], { seg: 6 }); }
  });
  // Sac that fills with metal
  k.pulse(0, H, 0, 0.055, m => {
    urn(m, [[-0.34, 0.12], [-0.2, R * 0.8], [0.08, R], [0.34, R * 0.8], [0.52, R * 0.36], [0.58, 0.04]], 14, 0, [M.bricho, M.krunyr]);
    m.fine(() => { m.mat(M.jantar); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.blob(cos(a) * R * 0.94, 0.02, sin(a) * R * 0.94, 0.09, 0.12, 0.09, 7); } });
    if (lvl > 0) for (let i = 0; i < 3 + lvl; i++) { const a = (i / (3 + lvl)) * pi * 2; m.mat(M.slonovina).limb([[cos(a) * R * 0.5, 0.4, sin(a) * R * 0.5], [cos(a) * R * 0.8, 0.74, sin(a) * R * 0.8], [cos(a) * R * 0.6, 1.0 + lvl * 0.1, sin(a) * R * 0.6]], [0.08, 0.055, 0.008], { seg: 6 }); }
  });
  if (lvl > 1) for (const s of [1, -1]) k.pulse(-0.62, 0.62, s * 0.66, 0.08, m => { m.mat(M.jantar).blob(0, 0, 0, 0.2, 0.26, 0.2, 10); });
  k.pump(0, 0.72, 0, 0.14 + lvl * 0.03, m => { m.mat(M.maso).limb([[0, 0.12, 0], [0, -0.2, 0], [0, -0.52, 0]], [0.17 + lvl * 0.02, 0.12, 0.08], { seg: 9, caps: true }); m.fine(() => { m.mat(M.rohovina); for (let i = 0; i < 3; i++) m.tor(0, -0.05 - i * 0.17, 0, 0.155 - i * 0.025, 0.026, { seg: 12 }); }); m.mat(M.slonovina).cyl(0, -0.66, 0, 0.02, 0.18, { r2: 0.085, seg: 8 }); });
};
BUILD.sosak = sucker(0);
BUILD.sosak2 = sucker(1);
BUILD.sosak3 = sucker(2);

BUILD.voskovka = k => {
  k.body(m => {
    mound(m, 0.49, 0.2, M.vosk);
    // Twisted comb
    const q: V3[] = [[0, 0, 0], [0.07, 0.3, 0.04], [-0.04, 0.6, 0.08], [-0.06, 0.86, -0.04], [0.04, 1.08, -0.05]];
    m.limb(q, [0.3, 0.24, 0.2, 0.15, 0.06], { band: [M.vosk, M.voskT], seg: 7 });
    m.fine(() => { m.mat(M.jantar); for (const [a, y, r] of [[0.2, 0.36, 0.24], [1.6, 0.5, 0.2], [2.9, 0.34, 0.2], [4.4, 0.62, 0.2], [5.4, 0.46, 0.22], [0.9, 0.78, 0.13]]) m.blob(cos(a) * r, y, sin(a) * r, 0.055, 0.065, 0.055, 7); });
    for (let i = 0; i < 3; i++) root(m, i * 2.09 + 0.4, 0.24, 0.56, 0.06, 0.14);
  });
  k.pulse(0.05, 1.16, -0.05, 0.14, m => { m.mat(M.jantar).blob(0, 0, 0, 0.12, 0.13, 0.12, 10); });
};

/* ───────────── Hatcheries ───────────── */

const hatch = (lvl: number) => (k: Kit): void => {
  const H = [1.5, 1.95, 2.4][lvl];
  k.body(m => {
    mound(m, 1.98, 0.42);
    // Vault of comb, open to the front
    m.mat(M.vosk).loft([[-1.72, 0.3, 0.1, 0.4], [-1.4, 0.35, H * 0.55, 1.15], [-0.75, 0.35, H * 0.82, 1.55], [0.1, 0.35, H * 0.86, 1.6], [0.8, 0.3, H * 0.66, 1.32], [1.12, 0.26, H * 0.5, 1.02]], { under: 0.2, seg: 18, ridge: 0.012 });
    m.mat(M.voskT).loft([[1.1, 0.26, H * 0.5, 1.02], [1.2, 0.26, H * 0.44, 0.86], [1.02, 0.26, H * 0.4, 0.78]], { under: 0.2, seg: 18 });
    m.mat(M.jantar).loft([[0.98, 0.24, H * 0.4, 0.78], [1.0, 0.24, H * 0.2, 0.4], [1.0, 0.24, 0.01, 0.01]], { under: 0.2, seg: 14 });
    // Shell plates over the roof
    for (const [x, w, y] of [[-0.95, 1.18, 0.98], [-0.3, 1.36, 1.0], [0.36, 1.3, 0.94]]) m.mat(M.krunyr).push().move(x, 0.42, 0).pitch(0.1).loft([[-0.4, 0, H * 0.7 * y, w * 0.74], [-0.16, 0.02, H * 0.86 * y, w * 0.84], [0.22, 0, H * 0.84 * y, w * 0.82], [0.4, -0.04, H * 0.62 * y, w * 0.62]], { under: 0.02, seg: 16 }).pop();
    for (const s of [1, -1]) { rib(m, s * 0.62, 1.62, H * 1.02, 0.94, 0.15); rib(m, s * 1.25, 1.7, H * 0.84, 1.18, 0.12); if (lvl > 0) rib(m, s * 1.9, 1.7, H * 1.1, 1.0, 0.13); if (lvl > 1) rib(m, s * 2.5, 1.7, H * 1.25, 0.7, 0.14); }
    for (let i = 0; i < 4 + lvl; i++) root(m, 2.2 + i * 0.42, 1.4, 1.97, 0.12, 0.3);
    // Rows of eggs along the walls
    for (const s of [1, -1]) for (let i = 0; i < 3 + lvl; i++) egg(m, 0.62 - i * 0.44, 0.34 + (i % 2) * 0.05, s * (1.58 + (i % 2) * 0.12), 0.17 + lvl * 0.015);
    cells(m, 1.42, 0.92, 2.5, 3.8, 4 + lvl, 0.13);
  });
  for (let i = 0; i < 2 + lvl; i++) k.pulse(-1.25 + i * 0.62, 0.42 + H * (i % 2 ? 0.88 : 0.78), i % 2 ? 0.34 : -0.34, 0.07, m => { const r = 0.24 + lvl * 0.03; m.mat(M.jantar).blob(0, 0, 0, r, r * 1.1, r, 11); grip(m, r, 5); });
};
BUILD.lihen = hatch(0);
BUILD.lihen2 = hatch(1);
BUILD.lihen3 = hatch(2);

const flight = (lvl: number) => (k: Kit): void => {
  const H = lvl ? 2.6 : 2.0;
  k.body(m => {
    mound(m, 1.96, 0.36);
    // Organ of wax pipes, the flyers leave through the tops
    const P: [number, number, number, number][] = [[-0.7, 0, 1, 0.52], [-0.25, 0.92, 0.8, 0.44], [-0.25, -0.92, 0.84, 0.44], [0.42, 0.5, 0.58, 0.38], [0.42, -0.5, 0.62, 0.38], [-1.15, 0.78, 0.66, 0.36], [-1.15, -0.78, 0.6, 0.36]];
    for (const [x, z, f, r] of P) { m.push().move(x, 0.1, z); m.mat(M.vosk); urn(m, [[0, r * 1.12], [H * f * 0.4, r * 0.86], [H * f * 0.8, r * 0.8], [H * f, r * 0.98]], 10, 0.03, [M.vosk, M.voskT]); m.mat(M.rohovina).tor(0, H * f, 0, r * 0.94, 0.07, { seg: 14 }); m.mat(M.jantar).cyl(0, H * f - 0.1, 0, r * 0.8, 0.04, { seg: 10, b: 0 }); m.pop(); }
    m.both(s => { m.mat(M.krunyr).push().move(-0.2, 0.5, s * 1.42).roll(s * 0.5).loft([[-0.9, 0, 0.06, 0.12], [-0.5, 0.1, 0.4, 0.3], [0.1, 0.12, 0.46, 0.34], [0.6, 0.04, 0.24, 0.2], [0.82, 0, 0.04, 0.06]], { under: 0.4, seg: 12 }).pop(); });
    // Landing leaf
    m.mat(M.krunyr).sheet([[1.92, 0.0], [1.7, 0.62], [1.1, 0.86], [0.62, 0.6], [0.5, 0], [0.62, -0.6], [1.1, -0.86], [1.7, -0.62]], 0.36, 0.12, 0.06);
    m.mat(M.jantar); m.fine(() => m.both(s => { for (let i = 0; i < 4; i++) m.blob(0.82 + i * 0.26, 0.45, s * (0.62 - Math.abs(i - 1.2) * 0.09), 0.05, 0.04, 0.05, 6); }));
    for (let i = 0; i < 5; i++) root(m, 2.1 + i * 0.5, 1.4, 1.95, 0.11, 0.26);
    if (lvl) for (const s of [1, -1]) { rib(m, s * 0.95, 1.55, H * 0.95, 0.9, 0.13); rib(m, s * 2.2, 1.62, H * 1.2, 0.6, 0.14); }
  });
  for (const s of [1, -1]) k.flap(-0.7, H + 0.16, s * 0.3, s * 0.28, 3.2, m => { m.mat(M.blana).sheet([[0.1, 0], [0.24, s * 0.4], [0.1, s * 0.86], [-0.3, s * 0.94], [-0.42, s * 0.5], [-0.2, 0]], 0, 0.16, 0.02); });
};
BUILD.kridelna = flight(0);
BUILD.kridelna2 = flight(1);

BUILD.komnata = k => {
  k.body(m => {
    mound(m, 1.46, 0.36);
    m.mat(M.vosk); urn(m, [[0.1, 1.12], [0.4, 1.1], [0.62, 0.92], [0.7, 0.8]], 16, 0.02);
    for (let i = 0; i < 6; i++) { rib(m, i * 1.047 + 0.2, 1.12, 2.15, 0.3, 0.12, i % 2 ? M.rohovina : M.krunyr); root(m, i * 1.047 + 0.72, 1.0, 1.48, 0.1, 0.26); }
    m.mat(M.slonovina).tor(0, 2.12, 0, 0.28, 0.07, { seg: 14 });
    cells(m, 1.12, 0.32, -0.8, 0.8, 5, 0.11);
  });
  // The heart of the mother
  k.pulse(0, 1.2, 0, 0.09, m => { m.mat(M.jantar); urn(m, [[-0.62, 0.1], [-0.42, 0.46], [0.0, 0.62], [0.36, 0.48], [0.62, 0.2], [0.72, 0.03]], 16); m.mat(M.maso); for (let i = 0; i < 5; i++) { const a = i * 1.257; m.limb([[cos(a) * 0.3, -0.62, sin(a) * 0.3], [cos(a + 0.3) * 0.62, -0.2, sin(a + 0.3) * 0.62], [cos(a + 0.7) * 0.58, 0.24, sin(a + 0.7) * 0.58], [cos(a + 1.1) * 0.3, 0.58, sin(a + 1.1) * 0.3]], [0.075, 0.065, 0.045, 0.015], { seg: 6 }); } });
};

BUILD.kolebka = k => {
  k.body(m => {
    mound(m, 2.95, 0.6);
    // Claws of horn hold the cocoon
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; rib(m, a, 2.35, 4.7, 0.62, 0.27, i % 2 ? M.krunyr : M.rohovina); root(m, a + 0.4, 2.1, 2.92, 0.2, 0.44); m.fine(() => { m.mat(M.slonovina).push().yaw(a); for (const [r, y] of [[2.74, 1.7], [2.6, 2.7]]) m.limb([[r, y, 0], [r + 0.44, y + 0.24, 0]], [0.12, 0.012], { seg: 6 }); m.pop(); }); }
    m.mat(M.vosk); urn(m, [[0.2, 1.7], [0.7, 1.56], [1.1, 1.1], [1.2, 0.8]], 18, 0.02);
    m.mat(M.slonovina).tor(0, 4.55, 0, 0.6, 0.13, { seg: 18 });
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) egg(m, 2.0 - i * 0.55, 0.42, s * (1.6 + i * 0.36), 0.26);
    m.push().move(1.75, 0.62, 0).pitch(-pi / 2 + 0.3).mat(M.rohovina).tor(0, 0, 0, 0.62, 0.15, { seg: 18 }).mat(M.jantar).cyl(0, -0.08, 0, 0.56, 0.06, { seg: 16, b: 0 }).pop();
  });
  k.pulse(0, 2.7, 0, 0.035, m => {
    urn(m, [[-1.7, 0.2], [-1.35, 0.85], [-0.8, 1.32], [-0.1, 1.5], [0.6, 1.36], [1.15, 0.95], [1.55, 0.45], [1.75, 0.06]], 20, 0, [M.bricho, M.krunyr]);
    m.mat(M.jantar); for (let i = 0; i < 7; i++) { const a = i * 0.9; m.push().yaw(a).limb([[1.0, -1.1, 0], [1.5, -0.1, 0.16], [1.22, 0.8, -0.05], [0.7, 1.35, 0.05]], [0.03, 0.085, 0.07, 0.02], { seg: 6 }).pop(); }
  });
};

/* ───────────── Defence ───────────── */

const stalk = (m: Mesh, h: number, r: number, base = 0.46): void => { mound(m, base, 0.16); m.mat(M.krunyr).limb([[0, 0, 0], [0.03, h * 0.4, 0.03], [-0.02, h * 0.75, -0.02], [0, h, 0]], [r * 1.5, r, r * 0.86, r * 1.15], { seg: 9 }); m.fine(() => { m.mat(M.chitin); for (let i = 1; i < 4; i++) m.tor(0, (h * i) / 4, 0, r * 1.08, r * 0.2, { seg: 12 }); }); for (let i = 0; i < 4; i++) root(m, i * 1.57 + 0.5, r * 1.2, base * 1.08, r * 0.55, h * 0.24); };

const sting = (lvl: number) => (k: Kit): void => {
  const h = lvl ? 1.3 : 0.95;
  k.body(m => { stalk(m, h - 0.12, lvl ? 0.13 : 0.11); if (lvl) m.mat(M.jantar).both(s => m.blob(0.02, h * 0.55, s * 0.17, 0.09, 0.13, 0.08, 8)); });
  k.turret(0, m => {
    m.mat(M.krunyr).loft([[-0.3, 0, 0.03, 0.04], [-0.2, 0.02, 0.13, 0.14], [0.02, 0.03, 0.16, 0.17], [0.18, 0.01, 0.1, 0.11]], { under: 0.8, seg: 12 });
    m.mat(M.oko).both(s => m.blob(0.1, 0.08, s * 0.12, 0.045, 0.035, 0.03, 7));
    m.mat(M.jantar).blob(-0.12, -0.07, 0, 0.1, 0.07, 0.1, 8);
  });
  k.gun(0, 0.09, m => { m.mat(M.slonovina); const z = lvl ? [-0.1, 0, 0.1] : [-0.055, 0.055]; for (const q of z) m.limb([[0.06, lvl && q === 0 ? 0.08 : 0, q], [0.3, lvl && q === 0 ? 0.09 : 0.01, q], [0.52 + lvl * 0.1, lvl && q === 0 ? 0.08 : 0, q]], [0.05, 0.034, 0.006], { seg: 6 }); });
};
BUILD.zihadlo = sting(0);
BUILD.zihadlo2 = sting(1);

const spitter = (lvl: number) => (k: Kit): void => {
  const h = lvl ? 1.6 : 1.15;
  k.body(m => {
    mound(m, 0.98, 0.3);
    m.mat(M.krunyr).limb([[-0.1, 0, 0], [-0.22, h * 0.36, 0.04], [-0.14, h * 0.72, -0.03], [0, h - 0.06, 0]], [0.46, 0.33, 0.27, 0.3], { seg: 12 });
    m.fine(() => { m.mat(M.chitin); for (const [y, r, x] of [[0.3, 0.4, -0.18], [0.55, 0.34, -0.2], [0.8, 0.3, -0.13]]) m.push().move(x, y * h, 0).tor(0, 0, 0, r, 0.05, { seg: 14 }).pop(); });
    // Bladders with acid around the foot
    for (let i = 0; i < 4 + lvl * 2; i++) { const a = (i / (4 + lvl * 2)) * pi * 2 + 0.4, r = 0.62; m.mat(M.jed).blob(cos(a) * r, 0.3, sin(a) * r, 0.17, 0.22, 0.17, 9); root(m, a + 0.5, 0.5, 0.98, 0.09, 0.26); }
    if (lvl) m.both(s => { rib(m, s * 2.3, 0.76, 1.7, 0.4, 0.1, M.slonovina); });
  });
  k.turret(0, m => {
    const heads = lvl ? [-0.3, 0.3] : [0];
    m.mat(M.maso).blob(-0.06, -0.1, 0, 0.26, 0.2, lvl ? 0.4 : 0.26, 11);
    for (const z of heads) {
      m.push().move(0, 0.03, z).yaw(-z * 0.2);
      m.mat(M.krunyr).loft([[-0.36, 0.03, 0.05, 0.07], [-0.18, 0.06, 0.2, 0.23], [0.12, 0.05, 0.22, 0.25], [0.36, 0.01, 0.15, 0.18]], { under: 0.4, seg: 13 });
      m.mat(M.jed).blob(0.06, -0.09, 0, 0.25, 0.14, 0.19, 10);
      m.mat(M.oko).both(s => m.blob(0.16, 0.17, s * 0.16, 0.06, 0.045, 0.045, 7));
      m.fine(() => m.mat(M.slonovina).both(s => m.limb([[-0.1, 0.22, s * 0.13], [-0.3, 0.42, s * 0.2]], [0.055, 0.006], { seg: 5 })));
      m.pop();
    }
  });
  k.gun(0, 0.14, m => { for (const z of lvl ? [-0.3, 0.3] : [0]) { m.mat(M.rohovina).limb([[0.26, 0.02, z], [0.46, 0.02, z * 1.03], [0.62, 0.03, z * 1.05]], [0.13, 0.095, 0.125], { seg: 9 }); m.mat(M.jed).cyl(0.605, 0.03, z * 1.05, 0.092, 0.024, { axis: 'x', seg: 9 }); } });
};
BUILD.plivnik = spitter(0);
BUILD.plivnik2 = spitter(1);

const urchin = (lvl: number) => (k: Kit): void => {
  const h = lvl ? 1.3 : 1.1, R = lvl ? 0.46 : 0.38;
  k.body(m => {
    mound(m, 0.98, 0.28);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; m.mat(M.krunyr).limb([[cos(a) * 0.72, 0, sin(a) * 0.72], [cos(a) * 0.66, h * 0.44, sin(a) * 0.66], [cos(a) * 0.28, h * 0.68, sin(a) * 0.28]], [0.13, 0.11, 0.09], { seg: 7 }); root(m, a + 0.6, 0.5, 0.96, 0.08, 0.2); }
    m.mat(M.jantar).blob(0, h * 0.4, 0, 0.3, 0.3, 0.3, 11);
  });
  k.turret(0, m => {
    m.mat(M.krunyr).blob(-0.04, 0.02, 0, R, R * 0.82, R, 14);
    m.fine(() => { m.mat(M.rohovina); for (let i = 0; i < 20; i++) { const y = -0.2 + (i / 20) * 1.1, a = i * 2.399, c = Math.sqrt(Math.max(0, 1 - y * y)); m.limb([[-0.04 + cos(a) * c * R * 0.9, 0.02 + y * R * 0.76, sin(a) * c * R * 0.9], [-0.04 + cos(a) * c * R * 1.38, 0.02 + y * R * 1.2, sin(a) * c * R * 1.38]], [0.04, 0.005], { seg: 4 }); } });
  });
  k.gun(0, 0.1, m => { m.push().pitch(0.55).mat(M.slonovina); const q: [number, number][] = lvl ? [[-0.2, 0], [0.2, 0], [-0.1, 0.14], [0.1, 0.14], [0, -0.1]] : [[-0.14, 0], [0.14, 0], [0, 0.12]]; for (const [z, y] of q) m.limb([[R * 0.5, y, z], [R * 1.3, y * 1.1, z * 1.1], [R * 2.1, y * 1.1, z * 1.15]], [0.07, 0.05, 0.007], { seg: 6 }); m.pop(); });
};
BUILD.bodlak = urchin(0);
BUILD.bodlak2 = urchin(1);

BUILD.trni = k => k.body(m => {
  const q = (x: number, z: number, a: number, h: number, w: number, mat: Mat): void => { m.mat(mat).limb([[x, -0.1, z], [x + cos(a) * 0.12, h * 0.42, z + sin(a) * 0.12], [x + cos(a) * 0.3, h * 0.76, z + sin(a) * 0.3], [x + cos(a) * 0.34, h, z + sin(a) * 0.34]], [w, w * 0.86, w * 0.5, w * 0.06], { seg: 6 }); };
  m.mat(M.voskT).box(0, -0.3, 0, 0.98, 0.42, 0.98, { tx: 0.8, tz: 0.8, b: 0.06 });
  q(-0.22, -0.2, 0.7, 0.98, 0.14, M.krunyr); q(0.22, 0.2, 3.9, 0.9, 0.13, M.krunyr); q(0.2, -0.24, 2.2, 0.78, 0.12, M.rohovina); q(-0.24, 0.24, 5.4, 0.84, 0.12, M.rohovina); q(0.0, 0.0, 1.4, 1.06, 0.1, M.chitin);
  m.fine(() => { m.mat(M.slonovina); for (const [x, y, z, a, b] of [[-0.1, 0.5, -0.06, 2.6, 0.4], [0.12, 0.44, 0.08, 5.6, 0.3], [0.06, 0.62, -0.14, 0.3, 0.6], [-0.12, 0.56, 0.12, 3.6, 0.5], [0.3, 0.26, 0.3, 0.8, 0.2], [-0.3, 0.28, -0.3, 3.9, 0.2], [0.32, 0.24, -0.3, 5.4, 0.2], [-0.32, 0.26, 0.3, 2.3, 0.2]]) m.limb([[x, y, z], [x + cos(a) * 0.26, y + b * 0.4, z + sin(a) * 0.26]], [0.045, 0.005], { seg: 5 }); });
});

BUILD.sirna = k => {
  k.body(m => {
    mound(m, 1.46, 0.5);
    // A bubbling pool inside a crater of wax
    m.mat(M.vosk); urn(m, [[0.0, 1.38], [0.5, 1.2], [0.82, 1.06], [0.86, 0.94], [0.7, 0.84]], 18, 0.03);
    m.mat(M.jed).cyl(0, 0.68, 0, 0.88, 0.05, { seg: 18, b: 0 });
    for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.2; rib(m, a, 1.22, 1.5, 0.98, 0.12, i % 2 ? M.krunyr : M.rohovina); root(m, a + 0.4, 1.1, 1.48, 0.1, 0.3); }
  });
  for (const [x, z, r] of [[0.3, 0.42, 0.13], [-0.4, -0.3, 0.16], [-0.1, 0.5, 0.1]]) k.pulse(x, 0.74, z, 0.4, m => { m.mat(M.jed).blob(0, 0, 0, r, r, r, 9); });
  k.turret(0, m => { m.mat(M.maso).blob(0, -0.26, 0, 0.42, 0.34, 0.52, 13); m.mat(M.krunyr).push().move(-0.1, -0.1, 0).loft([[-0.36, 0, 0.06, 0.16], [-0.16, 0.05, 0.24, 0.5], [0.12, 0.04, 0.22, 0.48], [0.26, -0.02, 0.06, 0.2]], { under: 0.3, seg: 14 }).pop(); });
  k.gun(0, 0.22, m => { m.push().pitch(0.72); for (const z of [-0.34, 0.34]) { m.mat(M.krunyr).limb([[-0.1, 0, z], [0.3, 0, z], [0.72, 0, z]], [0.24, 0.2, 0.17], { seg: 11 }); m.mat(M.rohovina).push().move(0.74, 0, z).pitch(-pi / 2).tor(0, 0, 0, 0.17, 0.055, { seg: 12 }).pop(); m.mat(M.jed).cyl(0.7, 0, z, 0.14, 0.03, { axis: 'x', seg: 10 }); } m.pop(); });
};

BUILD.pavucinec = k => {
  k.body(m => {
    mound(m, 0.98, 0.26);
    const P: V3[] = [];
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; P.push([cos(a) * 0.34, 1.86, sin(a) * 0.34]); m.mat(M.rohovina).limb([[cos(a) * 0.86, -0.05, sin(a) * 0.86], [cos(a) * 0.98, 0.7, sin(a) * 0.98], [cos(a) * 0.72, 1.5, sin(a) * 0.72], P[i]], [0.12, 0.1, 0.07, 0.02], { seg: 7 }); root(m, a + 0.5, 0.6, 0.98, 0.07, 0.2); }
    // Webs between the poles
    m.mat(M.slonovina); m.fine(() => { for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, b = a + 1.257; for (const [r, y] of [[0.94, 0.42], [0.95, 0.78], [0.84, 1.16], [0.62, 1.56]]) m.limb([[cos(a) * r, y, sin(a) * r], [cos((a + b) / 2) * r * 0.72, y - 0.08, sin((a + b) / 2) * r * 0.72], [cos(b) * r, y, sin(b) * r]], [0.013, 0.01, 0.013], { seg: 4 }); m.limb([[cos((a + b) / 2) * 0.68, 0.32, sin((a + b) / 2) * 0.68], [0, 1.2, 0], [cos(a) * 0.5, 1.74, sin(a) * 0.5]], [0.012, 0.014, 0.01], { seg: 4 }); } });
    m.mat(M.chitin).blob(0.5, 0.34, 0.1, 0.2, 0.13, 0.17, 9); m.mat(M.oko).both(s => m.blob(0.67, 0.38, 0.1 + s * 0.06, 0.03, 0.03, 0.03, 6));
  });
  k.pulse(0, 1.2, 0, 0.06, m => { m.mat(M.slonovina).blob(0, 0, 0, 0.3, 0.36, 0.3, 12); m.mat(M.jantar).fine(() => { for (let i = 0; i < 6; i++) m.blob(cos(i * 1.05) * 0.26, -0.05 + (i % 2) * 0.16, sin(i * 1.05) * 0.26, 0.06, 0.06, 0.05, 6); }); });
};

BUILD.rojnice = k => {
  k.body(m => {
    mound(m, 1.96, 0.5);
    m.mat(M.vosk); urn(m, [[0.1, 1.55], [0.7, 1.42], [1.5, 1.05], [2.3, 0.86], [2.9, 1.02], [3.1, 1.2]], 18, 0.02);
    m.mat(M.voskT); urn(m, [[3.1, 1.2], [3.16, 1.06], [2.9, 0.9], [2.7, 0.7]], 18);
    m.mat(M.jantar).cyl(0, 2.68, 0, 0.8, 0.05, { seg: 16, b: 0 });
    for (let i = 0; i < 7; i++) { const a = i * 0.898; rib(m, a, 1.62, 3.6, 1.3, 0.16, i % 2 ? M.krunyr : M.rohovina); root(m, a + 0.44, 1.4, 1.96, 0.13, 0.34); }
    cells(m, 1.44, 0.72, -1.4, 1.4, 7, 0.15); cells(m, 1.12, 1.44, -1.2, 1.2, 6, 0.12); cells(m, 1.44, 0.72, 2.0, 4.2, 6, 0.15); cells(m, 0.92, 2.1, -1, 5, 9, 0.1);
  });
  // The cloud inside waits
  k.spin(PK.SpinY, 0, 0, 3.1, 0, 2.6, m => { m.mat(M.chitin); for (let i = 0; i < 26; i++) { const a = i * 2.399, r = 0.25 + (i % 7) * 0.13, y = (i % 5) * 0.16 - 0.2; m.blob(cos(a) * r, y, sin(a) * r, 0.05, 0.03, 0.03, 4); } });
};
