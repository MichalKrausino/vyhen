// Structures of the Crystals: hewn basalt, gold and light. Stones grow wherever the light falls. +X faces the camera.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, Kit, PK } from './kit.js';
import { band, dart, hoop, quartz, tuft } from './krystaly.js';

const pi = Math.PI, sin = Math.sin, cos = Math.cos;

/** Low platform with a step, n corners. */
const base = (m: Mesh, r: number, h: number, n = 6, turn = 0.5, gold = true): void => {
  m.mat(M.cedic).cut([[-0.12, r], [h * 0.62, r * 0.985], [h * 0.68, r * 0.9], [h, r * 0.87]], n, { turn });
  if (gold) m.fine(() => band(m, h * 0.68, r * 0.9, h * 0.2, n, { turn }));
};
/** Pool of light let into a platform. */
const pool = (m: Mesh, y: number, r: number, n = 6, turn = 0.5): void => { m.mat(M.zlato).cut([[y - 0.02, r * 1.1], [y + 0.07, r * 1.08], [y + 0.07, r * 0.96], [y, r * 0.94]], n, { turn, open: true }); m.mat(M.jadro).cut([[y - 0.03, r * 0.98], [y + 0.02, r * 0.96]], n, { turn }); };
/** Hewn column that leans towards the middle, with a stone on its top. */
const claw = (m: Mesh, a: number, r0: number, y: number, w: number, h: number, lean: number, tip = 0.5, mat: Mat = M.cedic): void => {
  m.push().yaw(a).move(r0, y, 0).pitch(lean);
  m.mat(mat).cut([[-0.2, w * 1.1], [h * 0.12, w], [h * 0.8, w * 0.72], [h * 0.86, w * 0.5]], 5);
  m.fine(() => band(m, h * 0.55, w * 0.8, h * 0.05, 5));
  m.mat(M.kamen).gem(0, h * 0.8, 0, w * 0.52, h * tip, { n: 5, tip: 0.7 });
  m.pop();
};
/** Hexagonal columns of a rock face. */
const columns = (m: Mesh, q: readonly (readonly [number, number, number, number])[], y = -0.12): void => { q.forEach(([x, z, r, h], i) => { m.mat(i % 3 === 1 ? M.cedicS : M.cedic).cut([[y, r], [h - 0.05, r], [h, r * 0.86]], 6, { x, z, turn: 0.5 }); }); };

/* ───────────── Heart and sources ───────────── */

BUILD.zridlo = k => {
  k.body(m => {
    base(m, 2.06, 0.34, 8);
    m.mat(M.cedicS).cut([[0.3, 1.62], [0.62, 1.58], [0.68, 1.44], [0.9, 1.38]], 8, { turn: 0.5 });
    // Rock face behind and at the sides, the front stays open
    columns(m, [[-1.5, 0.5, 0.26, 1.5], [-1.5, 0, 0.27, 1.9], [-1.5, -0.5, 0.26, 1.35], [-1.1, 1.02, 0.25, 1.2], [-1.1, -1.02, 0.25, 1.55], [-0.62, 1.38, 0.24, 0.95], [-0.62, -1.38, 0.24, 1.1]]);
    pool(m, 0.92, 1.12, 8);
    // The spring itself: a bundle of stones as tall as a house
    quartz(m.mat(M.kamen), -0.1, 0.8, 0, 0.46, 2.5, 0.0, 0, { tip: 0.28 });
    for (const [a, r, h, l] of [[0.5, 0.26, 1.35, 0.36], [1.55, 0.3, 1.75, 0.26], [2.6, 0.27, 1.5, 0.34], [3.6, 0.3, 1.9, 0.24], [4.65, 0.27, 1.45, 0.34], [5.7, 0.24, 1.25, 0.4]]) quartz(m.mat(r > 0.28 ? M.kamenS : M.kamen), cos(a) * 0.46 - 0.1, 0.84, sin(a) * 0.46, r, h, l, a);
    m.fine(() => { for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(a) * 1.72, 0.3, sin(a) * 1.72, 0.1, 0.4 + 0.16 * sin(i * 4.1), 0.45, a); } });
    // Steps in front
    m.mat(M.cedicS); for (let i = 0; i < 3; i++) m.box(1.94 - i * 0.18, 0.0, 0, 0.3, 0.2 + i * 0.16, 0.9 - i * 0.1, { b: 0.03 });
  });
  k.spin(PK.SpinY, -1, -0.1, 2.35, 0, 0.35, m => { m.mat(M.zlato).tor(0, 0, 0, 1.24, 0.055, { seg: 40, flat: 2 }); m.ring(8, i => { m.mat(i % 2 ? M.kamen : M.cedicS).gem(1.24, -0.2, 0, 0.1, 0.42, { n: 4, root: 0.45, tip: 0.45 }); }); });
  k.turret(0, m => { m.mat(M.kamen).cut([[-0.32, 0], [0.04, 0.32, 0.5], [0.2, 0.34], [0.4, 0.22, 0.5], [0.72, 0]], 8); m.push().move(0.2, 0.1, 0).pitch(-pi / 2).mat(M.jadro).cut([[0, 0.14], [0.24, 0]], 6).pop(); });
};

BUILD.geoda = k => {
  k.body(m => {
    // Broken shell with a dark crust outside and a lining of tiny stones
    m.mat(M.cedic).cut([[-0.12, 0.66], [0.16, 0.92, 0.5], [0.46, 0.96], [0.74, 0.8, 0.5], [0.72, 0.7, 0.5], [0.42, 0.72], [0.16, 0.5, 0.5]], 9);
    m.mat(M.jadro).cut([[0.14, 0.55], [0.2, 0.5]], 9);
    m.fine(() => {
      m.ring(9, i => { m.push().move(0.74, 0.52 + (i % 2) * 0.12, 0).pitch(1.9); m.mat(i % 3 ? M.kamenS : M.kamen).gem(0, 0, 0, 0.09, 0.22, { n: 4, tip: 0.6 }); m.pop(); });
      m.mat(M.ore).rock(0.9, 0, 0.42, 0.16, 0.24, 3, 6).rock(-0.62, 0, 0.78, 0.18, 0.26, 7, 6).rock(0.3, 0, -0.98, 0.15, 0.2, 5, 6);
    });
    m.mat(M.zlato); m.ring(3, () => m.push().yaw(0.4).box(0.9, 0.2, 0, 0.1, 0.4, 0.16, { rz: -0.2, b: 0.02 }).pop());
  });
  // What grows inside
  k.grow(0, 0.16, 0, 0.42, m => tuft(m, 0, 0, 0, 0.24, 1.5, 9, 2.3, 0.6));
};

BUILD.obelisk = k => {
  k.body(m => {
    m.mat(M.cedicS).cut([[-0.12, 0.62], [0.12, 0.6], [0.16, 0.48], [0.3, 0.44]], 4, { turn: 0.5 });
    m.mat(M.cedic).cut([[0.28, 0.33], [1.78, 0.22], [1.86, 0.14]], 4, { turn: 0.5 });
    band(m, 0.4, 0.325, 0.09, 4, { turn: 0.5 }); band(m, 1.62, 0.232, 0.08, 4, { turn: 0.5 });
    m.fine(() => m.ring(4, () => m.mat(M.jadro).box(0.203, 0.62, 0, 0.02, 0.86, 0.07, { b: 0, tz: 0.7, sx: -0.036 })));
    m.ring(4, i => m.push().yaw(pi / 4).mat(M.kamen).gem(0.5, 0.06, 0, 0.07, 0.3 + (i % 2) * 0.12, { n: 4 }).pop());
  });
  k.bob(0, 2.12, 0, 0.055, 1.5, m => { m.mat(M.kamen).cut([[-0.18, 0], [0.04, 0.22], [0.12, 0.22], [0.66, 0]], 4, { turn: 0.5 }); m.fine(() => m.mat(M.zlato).cut([[0.02, 0.225], [0.05, 0.24], [0.11, 0.24], [0.14, 0.225]], 4, { turn: 0.5 })); });
  k.spin(PK.SpinY, -1, 0, 1.96, 0, 1.1, m => { m.mat(M.jadro).tor(0, 0, 0, 0.36, 0.018, { seg: 22 }); m.both(s => m.mat(M.kamen).gem(0, -0.12, s * 0.36, 0.05, 0.24, { n: 4, root: 0.45, tip: 0.45 })); });
};

/* ───────────── Works ───────────── */

const grower = (big: boolean) => (k: Kit): void => {
  const H = big ? 2.3 : 1.72, n = 6;
  k.body(m => {
    base(m, 2.06, 0.3, 6, 0);
    m.mat(M.cedicS).cut([[0.26, 1.5], [0.44, 1.46], [0.48, 1.32]], 6);
    pool(m, 0.51, 1.02, 6, 0);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) * (pi / 3); claw(m, a, 1.62, 0.24, big ? 0.3 : 0.27, H * (i === 0 || i === 5 ? 0.86 : 1), 0.34); }
    m.fine(() => { for (let i = 0; i < 6; i++) { const a = i * (pi / 3); quartz(m.mat(i % 2 ? M.kamenS : M.kamen), cos(a) * 1.6, 0.28, sin(a) * 1.6, 0.12, 0.5, 0.35, a); if (big) quartz(m.mat(M.kamen), cos(a + 0.22) * 1.66, 0.28, sin(a + 0.22) * 1.66, 0.09, 0.36, 0.5, a); } });
    if (big) for (let i = 0; i < 6; i++) { const a = (i + 0.5) * (pi / 3); m.push().yaw(a).move(1.98, 0, 0); m.mat(M.cedic).cut([[-0.12, 0.2], [0.7, 0.17], [0.76, 0.1]], 5); m.mat(M.kamen).gem(0, 0.7, 0, 0.09, 0.34, { n: 5, tip: 0.6 }); m.pop(); }
  });
  // The stone from which a machine will be cut
  k.pulse(0, 0.52, 0, 0.05, m => { quartz(m.mat(M.kamen), 0, 0, 0, 0.32, H * 0.72, 0, 0, { tip: 0.3 }); for (let i = 0; i < 5; i++) quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(i * 1.257) * 0.3, 0, sin(i * 1.257) * 0.3, 0.16, H * (0.34 + 0.08 * (i % 3)), 0.36, i * 1.257); });
  k.spin(PK.SpinY, -1, 0, H * 0.86, 0, 0.8, m => { m.mat(M.zlato).tor(0, 0, 0, 0.82, 0.05, { seg: 32, flat: 1.8 }); m.ring(3, () => m.mat(M.jadro).gem(0.82, -0.14, 0, 0.09, 0.3, { n: 4, root: 0.45, tip: 0.45 })); });
  if (big) k.spin(PK.SpinY, -1, 0, H * 1.12, 0, -0.6, m => { m.mat(M.zlato).tor(0, 0, 0, 0.6, 0.04, { seg: 28, flat: 1.8 }); m.ring(4, () => m.mat(M.kamen).gem(0.6, -0.12, 0, 0.07, 0.26, { n: 4, root: 0.45, tip: 0.45 })); });
};
BUILD.krystalizator = grower(false);
BUILD.krystalizator2 = grower(true);

const tower = (big: boolean) => (k: Kit): void => {
  const y = big ? 2.95 : 2.35, R = big ? 1.12 : 0.96;
  k.body(m => {
    base(m, 2.06, 0.3, 8);
    for (const a of [pi / 4, (3 * pi) / 4, (5 * pi) / 4, (7 * pi) / 4]) { // Four legs that meet below the sky
      m.push().yaw(a); m.mat(M.cedic).limb([[1.62, 0.1, 0], [1.06, 0.72, 0], [0.42, 1.2, 0], [0.26, y - 0.72, 0]], [0.34, 0.26, 0.2, 0.16], { seg: 5 }); m.mat(M.kamen).gem(1.66, 0.16, 0, 0.16, 0.66, { n: 5, tip: 0.6 }); m.pop();
    }
    m.mat(M.cedicS).cut([[0.28, 0.72], [0.5, 0.6], [y - 0.9, 0.22], [y - 0.66, 0.36], [y - 0.56, 0.3]], 8, { turn: 0.5 });
    band(m, y - 0.68, 0.37, 0.09, 8, { turn: 0.5 }); m.fine(() => band(m, 1.0, 0.47, 0.08, 8, { turn: 0.5 }));
    pool(m, 0.32, 1.3, 8);
    if (big) for (let i = 0; i < 8; i++) { const a = i * (pi / 4); quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(a) * 1.78, 0.24, sin(a) * 1.78, 0.13, 0.7 + (i % 2) * 0.3, 0.2, a); }
  });
  // Star in its spheres
  k.bob(0, y, 0, 0.05, 1.2, m => { m.mat(M.kamen).cut([[-0.42, 0], [-0.06, 0.28], [0.06, 0.28], [0.42, 0]], 4); m.push().yaw(pi / 4); m.mat(M.jadro).cut([[-0.2, 0], [0, 0.4], [0.2, 0]], 4); m.pop(); });
  k.spin(PK.SpinY, -1, 0, y, 0, 0.7, m => { m.push().pitch(0.4); m.mat(M.zlato).tor(0, 0, 0, R, 0.045, { seg: 36, flat: 1.6 }); m.ring(3, i => { m.push().move(R, 0, 0).yaw(pi / 2); dart(m.mat(i ? M.kamen : M.kamenS), 0.2, 0, 0, 0.075, 0.44); m.pop(); }); m.pop(); });
  k.spin(PK.SpinX, -1, 0, y, 0, 0.9, m => { m.mat(M.zlato).tor(0, 0, 0, R * 0.8, 0.034, { seg: 32 }); m.mat(M.jadro).gem(R * 0.8, -0.1, 0, 0.07, 0.2, { n: 4, root: 0.5, tip: 0.5 }); });
  if (big) k.spin(PK.SpinZ, -1, 0, y, 0, -0.8, m => m.push().roll(pi / 2).mat(M.kamenS).tor(0, 0, 0, R * 0.62, 0.03, { seg: 28 }).pop());
};
BUILD.zenit = tower(false);
BUILD.zenit2 = tower(true);

BUILD.rezonator = k => {
  k.body(m => {
    base(m, 1.54, 0.28, 8);
    // Tuning fork as tall as a house
    m.both(s => {
      m.mat(M.cedic).push().move(-0.05, 0.26, s * 0.76).cut([[0, 0.52], [0.4, 0.44], [2.1, 0.3], [2.24, 0.2]], 4, { turn: 0.5 }).pop();
      band(m, 1.16, 0.405, 0.11, 4, { turn: 0.5, x: -0.05, z: s * 0.76 }); band(m, 2.16, 0.33, 0.09, 4, { turn: 0.5, x: -0.05, z: s * 0.76 });
      m.mat(M.kamen).gem(-0.05, 2.46, s * 0.76, 0.18, 0.6, { n: 4, tip: 0.7, turn: 0.5 });
      m.fine(() => m.mat(M.jadro).box(-0.05, 0.86, s * 0.475, 0.12, 1.2, 0.03, { b: 0 }));
    });
    m.mat(M.cedicS).box(-0.05, 0.24, 0, 0.72, 0.34, 1.3, { b: 0.05, tx: 0.86 });
    m.fine(() => { for (let i = 0; i < 6; i++) { const a = i * 1.047; quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(a) * 1.26, 0.22, sin(a) * 1.26, 0.1, 0.42 + 0.14 * sin(i * 3), 0.4, a); } });
  });
  // Sound made visible
  for (let i = 0; i < 3; i++) k.pulse(-0.05, 0.98 + i * 0.46, 0, 0.16, m => { m.mat(i === 1 ? M.kamenS : M.jadro).tor(0, 0, 0, 0.36 - i * 0.03, 0.034, { seg: 24 }); });
  k.bob(-0.05, 1.44, 0, 0.12, 2.1, m => m.mat(M.kamen).cut([[-0.28, 0], [0, 0.17], [0.28, 0]], 6));
};

BUILD.kruh = k => {
  k.body(m => {
    base(m, 3.06, 0.26, 10);
    m.mat(M.cedicS).cut([[0.2, 1.86], [0.34, 1.82], [0.38, 1.66]], 10, { turn: 0.5 });
    pool(m, 0.41, 1.46, 10);
    // Standing stones, every second pair carries a lintel; the front is open
    for (let i = 0; i < 9; i++) {
      const a = 0.42 + i * ((2 * pi - 0.84) / 8), h = 2.9 + 0.35 * sin(i * 2.7);
      m.push().yaw(a).move(2.42, 0.1, 0).pitch(0.05);
      m.mat(M.cedic).cut([[-0.2, 0.56], [0.2, 0.52], [h - 0.12, 0.42], [h, 0.32]], 4, { turn: 0.5, thin: 1.36 });
      m.fine(() => { m.mat(M.jadro).box(-0.36, 0.7, 0, 0.02, 0.9, 0.09, { b: 0, sx: 0.03 }).box(-0.33, 1.86, 0, 0.02, 0.34, 0.24, { b: 0, sx: 0.02 }); });
      if (i % 3 !== 1) m.mat(M.kamen).gem(0, h - 0.04, 0, 0.2, 0.66, { n: 4, tip: 0.7, turn: 0.5 });
      m.pop();
      if (i % 3 === 0 && i < 8) { const b = a + (2 * pi - 0.84) / 16; m.push().yaw(b).move(2.36, 3.02 + 0.2 * sin(i), 0); m.mat(M.cedicS).box(0, 0, 0, 0.56, 0.42, 2.1, { b: 0.05, tx: 0.86, tz: 0.94 }); m.fine(() => m.mat(M.zlato).box(0, 0.12, 0, 0.6, 0.1, 1.5, { b: 0.02 })); m.pop(); }
    }
    m.fine(() => { for (let i = 0; i < 9; i++) { const a = 0.24 + i * 0.7; quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(a) * 2.86, 0.16, sin(a) * 2.86, 0.12, 0.5 + 0.2 * sin(i * 5), 0.35, a); } });
  });
  // What shall become a giant
  k.pulse(0, 0.9, 0, 0.05, m => { quartz(m.mat(M.kamen), 0, 0, 0, 0.44, 2.3, 0, 0, { root: 0.22, tip: 0.3 }); for (let i = 0; i < 6; i++) quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(i * 1.047) * 0.34, 0.2, sin(i * 1.047) * 0.34, 0.2, 1.1 + 0.3 * sin(i * 2.2), 0.32, i * 1.047); });
  k.spin(PK.SpinY, -1, 0, 2.1, 0, 0.4, m => { m.mat(M.zlato).tor(0, 0, 0, 1.36, 0.07, { seg: 44, flat: 2 }); m.ring(6, i => m.mat(i % 2 ? M.cedicS : M.kamen).gem(1.36, -0.32, 0, 0.17, 0.66, { n: 5, root: 0.45, tip: 0.45 })); });
};

/* ───────────── Defence ───────────── */

const splinter = (big: boolean) => (k: Kit): void => {
  k.body(m => {
    m.mat(M.cedicS).cut([[-0.12, 0.5], [0.14, 0.48], [0.18, 0.38]], 6);
    m.mat(M.cedic).cut([[0.14, 0.3], [0.7, 0.2], [big ? 1.12 : 0.82, 0.26], [big ? 1.2 : 0.9, 0.18]], 6);
    band(m, big ? 1.06 : 0.76, 0.262, 0.07);
    if (big) m.ring(3, () => m.push().yaw(0.5).mat(M.kamen).gem(0.36, 0.08, 0, 0.08, 0.46, { n: 4 }).pop());
  });
  k.turret(0, m => {
    m.push().pitch(-pi / 2 + 0.34); m.mat(M.kamen).gem(0, -0.3, 0, big ? 0.16 : 0.14, big ? 1.0 : 0.84, { n: 5, tip: 0.5, root: 0.16 }); m.fine(() => m.mat(M.jadro).gem(0, 0.3, 0, 0.055, 0.36, { n: 4 })); m.pop();
    m.fine(() => m.mat(M.zlato).push().roll(pi / 2).cyl(0, -0.14, 0, 0.08, 0.28, { seg: 8 }).pop());
  });
  k.gun(0, 0.1, m => m.both(s => { dart(m.mat(M.kamenS), 0.44, 0.06, s * 0.15, 0.06, 0.52, 0.3, s * 0.04); if (big) dart(m.mat(M.kamen), 0.34, -0.06, s * 0.27, 0.055, 0.5, 0.26, s * 0.1); }));
};
BUILD.strep = splinter(false);
BUILD.strep2 = splinter(true);

const prismTower = (big: boolean) => (k: Kit): void => {
  const r = big ? 0.5 : 0.42, y = big ? 2.2 : 1.6;
  k.body(m => {
    base(m, 1.04, 0.24, 6, 0);
    m.mat(M.cedic).cut([[0.2, 0.66], [0.5, 0.52], [y - 0.72, 0.4], [y - 0.62, 0.48], [y - 0.54, 0.36]], 6);
    band(m, y - 0.68, 0.485, 0.1); m.fine(() => band(m, 0.52, 0.525, 0.07));
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * (pi / 3); if (big || i % 2) quartz(m.mat(i % 2 ? M.kamen : M.kamenS), cos(a) * 0.76, 0.18, sin(a) * 0.76, 0.12, big ? 0.72 : 0.5, 0.3, a); }
  });
  k.turret(0, m => {
    // Three-sided prism between two gold plates
    m.mat(M.kamen).cut([[-0.42, r], [0.42, r]], 3); m.mat(M.jadro).cut([[-0.36, r * 0.3], [0.36, r * 0.3]], 3, { x: r * 0.62 });
    m.mat(M.zlato).cut([[-0.5, r * 0.8], [-0.48, r * 1.08], [-0.42, r * 1.08], [-0.4, r * 0.9]], 3).cut([[0.4, r * 0.9], [0.42, r * 1.08], [0.48, r * 1.08], [0.5, r * 0.8]], 3);
    if (big) { m.mat(M.kamen).gem(0, 0.48, 0, 0.12, 0.5, { n: 3, tip: 0.8 }); m.both(s => dart(m.mat(M.kamenS), 0.5, 0, s * 0.34, 0.07, 0.6)); }
  });
};
BUILD.hranol = prismTower(false);
BUILD.hranol2 = prismTower(true);

const flash = (big: boolean) => (k: Kit): void => {
  k.body(m => {
    base(m, 1.04, 0.24, 8);
    m.mat(M.cedic).cut([[0.2, 0.52], [0.86, 0.34], [1.0, 0.42], [1.08, 0.3]], 8, { turn: 0.5 }); band(m, 0.94, 0.425, 0.08, 8, { turn: 0.5 });
    m.ring(4, i => { m.push().yaw(pi / 4); quartz(m.mat(i % 2 ? M.kamen : M.kamenS), 0.72, 0.18, 0, 0.11, big ? 0.7 : 0.46, 0.35, 0); m.pop(); });
    if (big) m.fine(() => m.ring(4, () => m.mat(M.cedicS).box(0.62, 0.2, 0, 0.3, 0.62, 0.16, { tx: 0.4, sx: -0.12 })));
  });
  k.turret(0, m => {
    const n = big ? 4 : 3;
    for (let j = 0; j < 2; j++) for (let i = -n; i <= n; i++) { if (j && i % 2) continue; const q = Math.abs(i); m.push().roll(i * (0.9 / n)).pitch(-0.75 + j * 0.42); m.mat((i + j) % 2 ? M.kamenS : M.kamen).gem(0, -0.3, 0, 0.07, (big ? 1.18 : 0.96) - q * 0.07 - j * 0.16, { n: 4, tip: 0.6, root: 0.1 }); m.pop(); }
    m.mat(M.zlato).push().roll(pi / 2).cyl(0, -0.24, 0, 0.12, 0.48, { seg: 10 }).pop(); m.mat(M.jadro).dome(0.08, 0, 0, 0.12, { full: true, seg: 8, rings: 4 });
  });
  if (big) k.spin(PK.SpinY, -1, 0, 1.42, 0, 1.3, m => m.ring(4, () => { m.push().move(0.74, 0, 0).yaw(pi / 2); dart(m.mat(M.kamen), 0.24, 0, 0, 0.06, 0.48); m.pop(); }));
};
BUILD.zablesk = flash(false);
BUILD.zablesk2 = flash(true);

BUILD.cedic = k => {
  k.body(m => {
    // A piece of a giant's causeway: columns side by side
    columns(m, [[0, 0, 0.2, 1.5], [0.34, 0.02, 0.19, 1.24], [-0.34, -0.02, 0.19, 1.36], [0.17, 0.3, 0.19, 1.34], [-0.17, 0.3, 0.19, 1.12], [0.17, -0.3, 0.19, 1.16], [-0.17, -0.3, 0.19, 1.42]]);
    m.fine(() => m.mat(M.kamen).gem(0.2, 1.1, 0.16, 0.06, 0.46, { n: 4 }));
  });
};

BUILD.achat = k => {
  k.body(m => {
    base(m, 1.04, 0.2, 8);
    // Bowl cut from an agate: band after band
    const P: [Mat, number][] = [[M.cedicS, 0.9], [M.zlato, 0.82], [M.kamen, 0.76], [M.kamenS, 0.62], [M.kamen, 0.5], [M.zlato, 0.36], [M.jadro, 0.31]];
    P.forEach(([q, r], i) => m.mat(q).cut([[0.16, r * 1.06], [0.34 + i * 0.05, r * 1.02], [0.38 + i * 0.05, r * 0.95]], 12));
    m.ring(4, () => m.push().yaw(pi / 4).mat(M.cedicS).cut([[-0.05, 0.13], [0.7, 0.1], [0.78, 0.05]], 4, { x: 0.9 }).mat(M.kamen).gem(0.9, 0.74, 0, 0.07, 0.3, { n: 4, tip: 0.7 }).pop());
  });
  for (let i = 0; i < 2; i++) k.pulse(0, 0.86 + i * 0.24, 0, 0.14, m => m.mat(i ? M.kamenS : M.jadro).tor(0, 0, 0, 0.44 - i * 0.14, 0.03, { seg: 24 }));
  k.bob(0, 1.24, 0, 0.09, 1.6, m => { m.mat(M.kamen).cut([[-0.3, 0], [-0.08, 0.2, 0.5], [0.06, 0.2], [0.34, 0]], 8); });
};

BUILD.cocka = k => {
  k.body(m => {
    base(m, 1.54, 0.28, 8);
    m.mat(M.cedic).cut([[0.24, 1.0], [0.52, 0.92], [0.6, 0.72], [1.0, 0.62], [1.06, 0.5]], 8, { turn: 0.5 }); band(m, 0.94, 0.63, 0.09, 8, { turn: 0.5 });
    for (let i = 0; i < 4; i++) { const a = pi / 4 + i * (pi / 2); claw(m, a, 1.2, 0.2, 0.17, 1.05, -0.12, 0.44); }
  });
  k.turret(0, m => {
    // Fork, ring and the lens that gathers light
    m.mat(M.cedicS).box(-0.05, -1.06, 0, 0.5, 0.26, 1.1, { b: 0.04 }).both(s => m.box(-0.05, -0.95, s * 0.86, 0.3, 1.06, 0.2, { b: 0.04, tx: 0.7 }));
    hoop(m, 0, 0, 0, 0.78, 0.075, M.zlato, 34);
    m.push().pitch(-pi / 2); m.mat(M.kamen).cut([[-0.22, 0], [-0.12, 0.44, 0.5], [0, 0.72], [0.12, 0.44, 0.5], [0.22, 0]], 12); m.pop();
    m.fine(() => { m.push(); for (let i = 0; i < 4; i++) { m.push().roll(pi / 4 + (i * pi) / 2); m.mat(M.kamenS).gem(0, 0.74, 0, 0.09, 0.4, { n: 4, tip: 0.7 }); m.pop(); } m.pop(); });
    hoop(m, 0.62, 0, 0, 0.36, 0.035); m.fine(() => m.both(s => m.mat(M.zlato).push().move(0, 0, s * 0.72).yaw(s * -0.55).box(0.34, -0.02, 0, 0.7, 0.04, 0.05, { b: 0.005 }).pop()));
    m.mat(M.jadro).push().move(-0.62, 0, 0).pitch(-pi / 2).cut([[-0.2, 0], [0, 0.16], [0.3, 0]], 6).pop(); m.mat(M.cedicS).box(-0.62, -0.95, 0, 0.16, 0.8, 0.14, { b: 0.02 });
  });
};

BUILD.zatmeni = k => {
  k.body(m => {
    base(m, 2.06, 0.32, 8);
    m.mat(M.cedicS).cut([[0.28, 1.5], [0.5, 1.44], [0.56, 1.24]], 8, { turn: 0.5 });
    pool(m, 0.59, 0.98, 8);
    // Four hands of basalt raise the sun
    for (let i = 0; i < 4; i++) { m.push().yaw(pi / 4 + (i * pi) / 2); m.mat(M.cedic).limb([[1.52, 0.2, 0], [1.72, 1.0, 0], [1.5, 1.9, 0], [1.06, 2.5, 0]], [0.34, 0.28, 0.2, 0.05], { seg: 5 }); m.mat(M.kamen).gem(1.68, 0.3, 0, 0.17, 0.72, { n: 5, tip: 0.6 }); m.fine(() => { m.mat(M.zlato).push().move(1.7, 1.0, 0).pitch(-0.1).cut([[-0.05, 0.29], [0.0, 0.33], [0.1, 0.33], [0.15, 0.28]], 5).pop(); }); m.pop(); }
  });
  // The black disc rises as it gathers strength
  k.pump(0, 2.5, 0, -1.15, m => {
    m.mat(M.onyx).dome(0, 0, 0, 0.74, { full: true, seg: 22, rings: 12 });
    m.push().pitch(-0.72); m.mat(M.jadro).tor(0, 0, 0, 0.98, 0.05, { seg: 44, flat: 0.5 }); m.mat(M.kamen).tor(0, 0, 0, 1.12, 0.035, { seg: 44, flat: 0.5 });
    m.ring(12, i => dart(m.mat(i % 2 ? M.kamenS : M.kamen), 1.3 + (i % 3) * 0.14, 0, 0, 0.055, 0.36 + (i % 3) * 0.12, 0, 0, { tip: 0.7 })); m.pop();
  });
};
