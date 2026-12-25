// Three younger giants: the walking workshop, the drill and the floating airfield.
import { Mesh, M } from './mesh.js';
import { BUILD, PK } from './kit.js';

const pi = Math.PI;
const lamp = (m: Mesh, x: number, y: number, z: number, r: number): void => { m.mat(M.lamp).cyl(x, y, z, r, 0.05, { axis: 'x', seg: 10 }); };
const smoke = (m: Mesh, x: number, y: number, z: number, r: number, h: number): void => {
  m.mat(M.dark).cyl(x, y, z, r, h, { r2: r * 0.8, seg: 12 });
  m.mat(M.rust).cyl(x, y + h - 0.1, z, r * 1.02, 0.1, { seg: 12 });
  m.mat(M.hot).cyl(x, y + h + 0.005, z, r * 0.6, 0.02, { seg: 10 });
};
/** Tapering horn through a list of points. */
const horn = (m: Mesh, p: [number, number, number][], r0: number, r1: number): void => {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), q = (k: number): number => r0 + ((r1 - r0) * k) / (p.length - 1);
    m.push().move(a[0], a[1], a[2]).yaw(Math.atan2(d[2], d[0])).pitch(Math.asin(d[1] / l)).cyl(-0.03, 0, 0, q(i - 1), l + 0.06, { axis: 'x', seg: 10, r2: q(i), b: 0 }).pop();
  }
};
const gear = (m: Mesh, r: number, w: number, n: number): void => { m.cyl(0, 0, -w / 2, r, w, { axis: 'z', seg: 16 }); for (let i = 0; i < n; i++) m.push().pitch((i * pi * 2) / n).box(r + 0.03, -0.06, 0, 0.14, 0.12, w * 0.9, { tx: 0.7, b: 0.01 }).pop(); };

/* Baba Jaga: a workshop on hen's legs, roof askew, guns on the porch. */
BUILD.jaga = k => {
  k.body(m => {
    // Hips and floor
    m.mat(M.dark).cyl(0, 2.05, 0, 0.62, 0.34, { seg: 16, r2: 0.8 });
    m.mat(M.steel).box(0, 2.36, 0, 2.7, 0.24, 2.3, { b: 0.06 });
    m.mat(M.rust).both(s => m.box(0, 2.3, s * 0.98, 2.9, 0.2, 0.2, { b: 0.03 }));
    // House: slightly crooked on purpose
    m.push().move(-0.12, 2.58, 0).roll(0.03);
    m.mat(M.brick).box(-0.1, 0, 0, 2.2, 1.35, 1.9, { b: 0.04, tx: 1.04, tz: 1.03 });
    m.mat(M.paintDark).both(s => { for (const x of [-1.16, -0.1, 0.96]) m.box(x, 0, s * 0.96, 0.16, 1.4, 0.12, { b: 0.02 }); });
    m.mat(M.wood).both(s => m.push().move(-0.62, 0.68, s * 0.985).pitch(0.62).box(0, -0.06, 0, 1.3, 0.1, 0.06, { b: 0.01 }).pop());
    // Round window and door of the furnace
    m.mat(M.brass).cyl(1.04, 0.86, 0, 0.36, 0.1, { axis: 'x', seg: 18 }); m.mat(M.fire).cyl(1.125, 0.86, 0, 0.29, 0.03, { axis: 'x', seg: 16 }); m.mat(M.dark).box(1.15, 0.58, 0, 0.04, 0.56, 0.05, { b: 0.006 }).box(1.15, 0.835, 0, 0.04, 0.05, 0.56, { b: 0.006 });
    m.mat(M.window); for (const s of [1, -1]) for (const x of [-0.62, 0.42]) m.box(x, 0.62, s * 0.985, 0.42, 0.38, 0.04, { b: 0.01 });
    // Steep roof
    m.mat(M.paint).both(s => m.push().move(-0.08, 1.98, 0).roll(s * 0.86).box(0, -0.03, s * 0.76, 2.86, 0.12, 1.62, { b: 0.03, tx: 0.96 }).pop());
    m.mat(M.brass).box(-0.08, 2.0, 0, 2.95, 0.14, 0.18, { b: 0.03 });
    m.mat(M.brick).prism([[-1.16, 1.3], [-1.02, 1.3], [-1.02, 1.95], [-1.16, 1.95]], -0.5, 0.5, 0.02);
    m.pop();
    // Chimney that shoots
    m.push().move(-0.75, 3.9, 0.6).mat(M.brick).cyl(0, -0.2, 0, 0.3, 1.2, { seg: 12, r2: 0.25 }).mat(M.copper).cyl(0, 0.8, 0, 0.31, 0.1, { seg: 12 }).pop();
    // Workshop wheel on the flank, hatch with the brood
    m.push().move(-0.35, 3.0, -1.12).mat(M.copper); gear(m, 0.4, 0.12, 10); m.mat(M.dark).cyl(0, 0, -0.12, 0.12, 0.24, { axis: 'z', seg: 10 }).pop();
    m.mat(M.hazard).box(-1.36, 2.5, 0, 0.1, 0.1, 1.2, { b: 0.015 }); m.mat(M.fire).box(-1.31, 2.7, 0, 0.05, 0.6, 0.9, { b: 0.01 }); m.mat(M.dark).grille(-1.35, 2.72, 0, 0.05, 0.9, 6, 0.55, 'z');
    // Porch
    m.mat(M.steel).box(1.4, 2.5, 0, 0.62, 0.1, 2.3, { b: 0.02 }); m.mat(M.light).both(s => m.pipe([[1.68, 2.58, s * 1.1], [1.68, 2.9, s * 1.1], [1.68, 2.9, s * 0.3]], 0.03, 5));
    m.both(s => { lamp(m, 1.7, 2.36, s * 0.7, 0.09); smoke(m, -1.0, 4.1, s * 0.0 - 0.7, 0.12, 0.6 + s * 0.12); });
  });
  k.turret(0, m => { m.mat(M.gun).cyl(0, -0.5, 0, 0.24, 0.5, { seg: 12, r2: 0.29 }); m.mat(M.steel).cyl(0, -0.02, 0, 0.32, 0.12, { seg: 12 }); m.mat(M.fire).cyl(0, 0.09, 0, 0.21, 0.03, { seg: 12 }); });
  for (const i of [1, 2]) k.turret(i, m => { m.mat(M.dark).cyl(0, -0.72, 0, 0.16, 0.72, { seg: 11 }); m.mat(M.paintDark).box(-0.02, -0.02, 0, 0.36, 0.26, 0.34, { b: 0.05 }); m.mat(M.brass).cyl(-0.12, 0.1, -0.22, 0.13, 0.44, { axis: 'z', seg: 11 }); m.mat(M.gun).both(s => m.barrel(0.12, 0.12, s * 0.07, 0.62, 0.034, 1.6)); });
  for (const s of [1, -1]) k.leg({ hx: 0, hy: 2.1, hz: s * 0.62, fx: 0.18, fz: s * 0.86, l1: 1.35, l2: 1.55, ph: s > 0 ? 0 : 1 }, m => {
    // Feathered thigh
    m.mat(M.dark).cyl(0, 0, -0.24, 0.32, 0.48, { axis: 'z', seg: 14 });
    m.mat(M.paint).box(0.5, -0.3, 0, 1.0, 0.6, 0.5, { b: 0.1, tx: 0.7, tz: 0.7 });
    m.mat(M.light).both(q => m.cyl(0.1, -0.3, q * 0.18, 0.06, 1.1, { axis: 'x', seg: 7 }));
  }, m => {
    // Shank and three claws
    m.mat(M.dark).cyl(0, 0, -0.2, 0.22, 0.4, { axis: 'z', seg: 12 });
    m.mat(M.brass).cyl(0, 0, 0, 0.18, 1.5, { axis: 'x', seg: 10, r2: 0.14 }); m.mat(M.copper); for (let i = 0; i < 5; i++) m.cyl(0.25 + i * 0.24, 0, 0, 0.21 - i * 0.008, 0.09, { axis: 'x', seg: 10 });
    m.mat(M.brass).push().move(1.45, 0, 0); for (const a of [-0.55, 0, 0.55, pi]) { m.push().roll(a).mat(M.brass).box(-0.02, -0.06, 0, 0.2, a === pi ? 0.5 : 0.86, 0.24, { b: 0.04, tz: 0.6, tx: 0.8 }).mat(M.gun).box(0.02, a === pi ? 0.42 : 0.78, 0, 0.2, 0.34, 0.15, { b: 0.02, tz: 0.2, tx: 0.4, sx: 0.05 }).pop(); } m.pop();
  });
};

/* Veles: horned drill that eats mountains. */
BUILD.veles = k => {
  k.body(m => {
    m.both(s => { for (const x of [0.75, -1.35]) { m.push().move(x, 0, s * 1.5); m.tread(-0.98, 0.98, 0, 0.72, 0.9, 5); m.mat(M.paint).box(0, 0.66, s * 0.04, 1.7, 0.36, 0.82, { b: 0.07, tx: 0.88 }); m.mat(M.hazard).box(0, 0.76, s * 0.44, 1.4, 0.12, 0.04, { b: 0.01 }); m.pop(); } });
    m.mat(M.steel).box(-0.35, 0.6, 0, 3.9, 0.5, 2.1, { b: 0.08 });
    m.mat(M.paint).prism([[-2.35, 0.95], [1.5, 0.9], [1.66, 1.4], [0.9, 2.05], [-0.9, 2.3], [-2.2, 1.95]], -0.95, 0.95, 0.1, 0.86);
    // Collar of the drill
    m.mat(M.gun).cyl(1.3, 1.15, 0, 1.02, 0.42, { axis: 'x', seg: 22 }); m.mat(M.copper).cyl(1.62, 1.15, 0, 1.08, 0.16, { axis: 'x', seg: 22 });
    m.mat(M.light); for (let i = 0; i < 10; i++) m.push().move(1.5, 1.15, 0).roll((i * pi) / 5).box(0, 0.98, 0, 0.3, 0.12, 0.2, { b: 0.02 }).pop();
    // Horns of the god of the underworld
    m.both(s => { horn(m.mat(M.trim), [[0.7, 1.9, s * 0.72], [0.62, 2.35, s * 1.2], [0.86, 2.75, s * 1.62], [1.42, 2.98, s * 1.74], [2.02, 2.86, s * 1.5], [2.42, 2.6, s * 1.16]], 0.27, 0.03); m.mat(M.brass).cyl(0.72, 1.92, s * 0.72, 0.24, 0.16, { seg: 11 }); smoke(m, -1.9, 1.85, s * 0.6, 0.17, 0.85); lamp(m, 1.36, 1.86, s * 0.42, 0.09); m.mat(M.copper).pipe([[-1.6, 2.1, s * 0.4], [-0.8, 2.42, s * 0.55], [0.3, 2.2, s * 0.6]], 0.09, 8); });
    m.mat(M.window).box(1.06, 1.9, 0, 0.06, 0.18, 0.7, { rz: 0.7 });
    m.mat(M.dark).grille(-1.5, 2.1, 0, 0.7, 1.0, 8, 0.06);
    m.mat(M.fire).box(-2.33, 1.15, 0, 0.05, 0.4, 0.9, { b: 0.01 });
  });
  k.spin(PK.SpinX, 0, 1.78, 1.15, 0, 7, m => {
    m.mat(M.gun).cyl(0, 0, 0, 0.98, 1.75, { axis: 'x', seg: 18, r2: 0.12 });
    m.mat(M.light).cyl(1.7, 0, 0, 0.13, 0.36, { axis: 'x', seg: 8, r2: 0.01 });
    // Spiral of teeth
    for (let t = 0; t < 3; t++) for (let i = 0; i < 9; i++) { const f = i / 9, r = 0.98 - f * 0.84, a = (t * pi * 2) / 3 + f * 3.4; m.mat(i % 3 ? M.light : M.brass).push().roll(a).box(0.1 + f * 1.6, r - 0.06, 0, 0.22 - f * 0.08, 0.2 - f * 0.08, 0.26 - f * 0.12, { b: 0.025, rx: 0.4, tz: 0.6 }).pop(); }
  });
  k.turret(1, m => { m.mat(M.dark).cyl(0, -0.46, 0, 0.44, 0.4, { seg: 16 }); m.mat(M.paint).dome(0, -0.08, 0, 0.44, { sy: 0.8, seg: 16 }); m.mat(M.gun).cyl(0.26, 0.05, 0, 0.13, 0.56, { axis: 'x', seg: 12 }); m.mat(M.copper).cyl(0.72, 0.05, 0, 0.15, 0.24, { axis: 'x', seg: 12, r2: 0.2 }); m.mat(M.fire).cyl(0.95, 0.05, 0, 0.14, 0.02, { axis: 'x', seg: 11 }); });
  k.turret(2, m => { m.mat(M.dark).cyl(0, -0.3, 0, 0.2, 0.3, { seg: 12 }); m.mat(M.paintDark).box(0, -0.02, 0, 0.34, 0.24, 0.36, { b: 0.04 }); m.push().pitch(0.5).mat(M.gun).both(s => m.barrel(0.1, 0.12, s * 0.1, 0.62, 0.03, 1.6)).pop(); });
};

/* Stribog: hovercraft with a flight deck. */
BUILD.stribog = k => {
  k.body(m => {
    // Skirt, hull, deck
    m.mat(M.rubber).prism([[-2.7, 0.0], [2.3, 0.0], [2.75, 0.22], [2.4, 0.52], [-2.7, 0.52]], -1.65, 1.65, 0.12, 0.93);
    m.mat(M.paint).prism([[-2.62, 0.48], [2.3, 0.48], [2.72, 0.64], [2.3, 0.98], [-2.62, 0.98]], -1.56, 1.56, 0.08, 0.94);
    m.mat(M.dark).box(-0.1, 0.96, 0.15, 4.7, 0.06, 2.3, { b: 0.015 });
    m.mat(M.hazard).both(s => m.box(-0.1, 1.015, 0.15 + s * 1.1, 4.6, 0.02, 0.07, { b: 0.003 }));
    m.mat(M.trim); for (let i = 0; i < 7; i++) m.box(-1.9 + i * 0.6, 1.018, 0.15, 0.32, 0.012, 0.07, { b: 0 });
    m.mat(M.lamp); for (let i = 0; i < 9; i++) m.both(s => m.box(-2.2 + i * 0.52, 1.02, 0.15 + s * 1.0, 0.06, 0.03, 0.05, { b: 0 }));
    // Drones waiting on deck
    m.fine(() => { for (const [x, z] of [[-1.7, 0.75], [-1.05, 0.75], [-1.7, -0.35]]) { m.mat(M.paint).prism([[x - 0.2, 1.04], [x + 0.14, 1.04], [x + 0.26, 1.09], [x + 0.08, 1.17], [x - 0.18, 1.16]], z - 0.07, z + 0.07, 0.02, 0.7); m.mat(M.dark).both(s => m.cyl(x, 1.06, z + s * 0.24, 0.12, 0.04, { seg: 9 })); } });
    // Bridge
    m.mat(M.paint).box(0.15, 0.98, -1.18, 1.3, 0.7, 0.62, { b: 0.06, tx: 0.86, tz: 0.9 });
    m.mat(M.window).box(0.15, 1.42, -0.86, 1.0, 0.13, 0.04, { b: 0.006 }).box(0.78, 1.42, -1.18, 0.05, 0.14, 0.44, { b: 0.006 });
    m.mat(M.paint).box(0.05, 1.66, -1.2, 0.8, 0.5, 0.5, { b: 0.05, tx: 0.8, tz: 0.85 }); m.mat(M.window).box(0.4, 1.92, -1.2, 0.05, 0.14, 0.4, { rz: 0.16, b: 0.006 });
    m.mat(M.steel).mast(-0.1, 2.14, -1.2, 0.3, 0.14, 1.0, 4, 0.022); m.mat(M.red).dome(-0.1, 3.14, -1.2, 0.05, { full: true, seg: 6, rings: 3 });
    // Fans that push it
    m.both(s => { m.mat(M.steel).box(-2.25, 0.98, s * 0.82, 0.3, 0.5, 0.2, { b: 0.03 }); m.mat(M.paint).cyl(-2.5, 1.86, s * 0.82, 0.76, 0.46, { axis: 'x', seg: 22, open: true }); m.mat(M.brass).cyl(-2.1, 1.86, s * 0.82, 0.78, 0.07, { axis: 'x', seg: 22, open: true }); m.mat(M.dark).box(-2.6, 1.14, s * 0.82, 0.06, 1.44, 0.07).box(-2.6, 1.82, s * 0.82, 0.06, 0.07, 1.44); });
    for (const q of [0, 1]) smoke(m, -1.3 - q * 0.36, 0.98, -1.34, 0.12, 0.6);
    m.both(s => lamp(m, 2.56, 0.78, s * 0.7, 0.09));
  });
  k.turret(0, m => { m.mat(M.dark).cyl(0, -0.36, 0, 0.26, 0.34, { seg: 14 }); m.both(s => m.push().move(0, 0.06, s * 0.3).pitch(0.4).mat(M.paintDark).box(0, -0.16, 0, 0.6, 0.32, 0.3, { b: 0.035 }).fine(() => { for (const y of [-0.06, 0.07]) for (const z of [-0.07, 0.07]) { m.mat(M.dark).cyl(0.3, y, z, 0.05, 0.02, { axis: 'x', seg: 8 }); m.mat(M.hot).cyl(0.315, y, z, 0.03, 0.012, { axis: 'x', seg: 7 }); } }).pop()); });
  k.turret(1, m => { m.mat(M.dark).cyl(0, -0.36, 0, 0.2, 0.34, { seg: 12 }); m.mat(M.paintDark).box(0, 0, 0, 0.34, 0.24, 0.36, { b: 0.04 }); m.push().pitch(0.5).mat(M.gun).both(s => m.barrel(0.1, 0.12, s * 0.1, 0.62, 0.03, 1.6)).pop(); });
  k.turret(2, m => { m.mat(M.dark).cyl(0, -0.36, 0, 0.4, 0.3, { seg: 16 }); m.mat(M.paint).prism([[-0.42, -0.06], [0.3, -0.06], [0.42, 0.06], [0.24, 0.28], [-0.36, 0.28]], -0.34, 0.34, 0.05, 0.8); });
  k.gun(2, 0.2, m => { m.mat(M.gun).both(s => m.barrel(0.34, 0.1, s * 0.14, 0.84, 0.055, 1.6)); });
  k.spin(PK.SpinY, 0, 0.12, 2.18, -1.2, 1.6, m => { m.mat(M.light).box(0, 0.04, 0, 0.08, 0.2, 0.8, { rz: -0.15, b: 0.02 }); });
  for (const s of [1, -1]) k.spin(PK.SpinX, 0, -2.3, 1.86, s * 0.82, 20 * s, m => { m.mat(M.dark).dome(0, 0, 0, 0.14, { full: true, seg: 9, rings: 4 }); m.mat(M.light); for (let i = 0; i < 5; i++) m.push().roll((i * 2 * pi) / 5).box(0, 0.1, 0, 0.05, 0.6, 0.16, { rx: 0.4, b: 0.008 }).pop(); });
};
