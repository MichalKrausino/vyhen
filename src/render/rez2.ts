// Giants and structures of the Rust. +X of a building faces the camera.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, Kit, PK } from './kit.js';
import { chain, drum, eyes, patch, pipeOut, rag, skull, spike, tyre } from './rez.js';

const pi = Math.PI, sin = Math.sin, cos = Math.cos;

/** Carcass of a car, nose along X. */
const car = (m: Mesh, x: number, y: number, z: number, ry: number, s = 1, mat: Mat = M.plechS, rx = 0, rz = 0): void => {
  m.push().move(x, y, z).yaw(ry).pitch(rz).roll(rx).scale(s);
  m.mat(mat).prism([[-0.66, 0.06], [0.68, 0.06], [0.66, 0.26], [0.3, 0.32], [0.12, 0.52], [-0.34, 0.52], [-0.48, 0.32], [-0.66, 0.29]], -0.28, 0.28, 0.02);
  m.mat(M.char).box(-0.11, 0.35, 0, 0.42, 0.13, 0.575, { tx: 0.7, b: 0 });
  m.fine(() => { m.mat(M.rubber); for (const [a, b] of [[0.42, 0.27], [-0.42, 0.27], [0.42, -0.27], [-0.42, -0.27]]) m.cyl(a, 0.08, b - 0.03, 0.11, 0.06, { axis: 'z', seg: 9, b: 0 }); });
  m.pop();
};
/** Heap of dirt and scrap a building stands in. */
const heap = (m: Mesh, r: number, seed = 1, n = 9): void => {
  m.mat(M.zelezo);
  for (let i = 0; i < n; i++) { const a = seed + (i / n) * pi * 2, q = 0.5 + 0.5 * sin(seed * 5 + i * 4.1); m.box(cos(a) * r * (0.86 + q * 0.1), -0.06, sin(a) * r * (0.86 + q * 0.1), 0.34 + q * 0.3, 0.12 + q * 0.16, 0.26 + q * 0.2, { ry: a * 2.3, rz: 0.2 - q * 0.4, b: 0 }); }
  m.fine(() => { m.mat(M.plechS); for (let i = 0; i < n; i++) { const a = seed * 2 + (i / n) * pi * 2 + 0.3; m.box(cos(a) * r * 0.96, 0, sin(a) * r * 0.96, 0.3, 0.03, 0.2, { ry: a * 3, rz: 0.4, b: 0 }); } });
};
/** Lamp of cold light on a crooked pole. */
const post = (m: Mesh, x: number, z: number, h: number, y = 0): void => { m.mat(M.retez).pipe([[x, y, z], [x + 0.02, y + h, z], [x + 0.14, y + h + 0.12, z], [x + 0.26, y + h + 0.06, z]], 0.026, 5); m.mat(M.duch).cyl(x + 0.26, y + h - 0.1, z, 0.055, 0.12, { seg: 7 }); m.fine(() => m.mat(M.zelezo).cyl(x + 0.26, y + h + 0.02, z, 0.08, 0.04, { r2: 0.02, seg: 7 })); };
/** Wall of corrugated sheets between two points in the ground plan. */
const fence = (m: Mesh, x0: number, z0: number, x1: number, z1: number, h: number, n: number, seed = 1): void => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = Math.atan2(dz, dx); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, q = sin(seed * 3 + i * 2.7); m.mat(i % 3 === 1 ? M.plechS : i % 3 ? M.zelezo : M.plech).box(x0 + dx * f, -0.04, z0 + dz * f, (l / n) * 1.06, h * (0.9 + q * 0.14), 0.05, { ry: a + q * 0.03, rz: q * 0.03, b: 0.01 }); } };

/* ───────────── Giants ───────────── */

BUILD.kostej = k => {
  k.body(m => {
    // Hips and a spine thick as a chimney
    m.mat(M.zelezo).box(0, 2.0, 0, 0.8, 0.46, 1.5, { b: 0.08 }); m.mat(M.kost).box(0.1, 2.06, 0, 0.66, 0.3, 1.0, { b: 0.08, tx: 0.7 });
    m.mat(M.kost); for (let i = 0; i < 6; i++) m.cyl(-0.3 + i * 0.05, 2.44 + i * 0.3, 0, 0.24 - i * 0.012, 0.22, { seg: 9 });
    // Heart in a cage of ribs
    m.mat(M.duch).blob(0.1, 3.4, 0, 0.36, 0.52, 0.4, 12);
    m.both(s => { m.mat(M.kost); for (let i = 0; i < 5; i++) { const y = 2.86 + i * 0.32, w = 0.66 + 0.24 * sin(0.5 + i * 0.55); m.limb([[-0.22, y + 0.12, s * 0.16], [-0.1, y + 0.16, s * w], [0.42, y - 0.02, s * w * 0.96], [0.66, y - 0.12, s * 0.2]], [0.11, 0.1, 0.085, 0.05], { seg: 7 }); } });
    m.mat(M.kost).limb([[0.62, 2.8, 0], [0.7, 3.4, 0], [0.58, 4.1, 0]], [0.07, 0.09, 0.09], { seg: 7 });
    // Shoulders with a cloak of rags
    m.mat(M.plech).both(s => m.box(-0.02, 4.3, s * 0.98, 0.86, 0.26, 0.86, { rx: s * -0.3, b: 0.05 })); m.mat(M.zelezo).box(-0.02, 4.24, 0, 0.6, 0.24, 1.5, { b: 0.05 });
    m.fine(() => m.both(s => { for (let i = 0; i < 3; i++) spike(m, -0.2 + i * 0.22, 4.52, s * 1.1, 0.4, 0.05, s * pi / 2, 0.9); }));
    rag(m, -0.5, 4.36, 0, 1.7, 2.5, 3, 0.12); rag(m, -0.62, 4.3, 0.2, 1.1, 1.9, 8, 0.18);
    // Left arm holds a lantern
    m.mat(M.kost).limb([[0, 4.2, -1.24], [0.1, 3.4, -1.62], [0.5, 2.7, -1.5]], [0.16, 0.12, 0.11], { seg: 8, caps: true }); m.mat(M.zelezo).cyl(0.52, 2.2, -1.5, 0.16, 0.08, { seg: 9 }).cyl(0.52, 2.62, -1.5, 0.2, 0.12, { r2: 0.05, seg: 9 }); m.mat(M.duch).cyl(0.52, 2.27, -1.5, 0.13, 0.34, { seg: 9 });
    chain(m, [0.7, 2.3, 0.4], [0.7, 2.3, -0.4], 0.24, 0.12, 8); chain(m, [-0.1, 4.3, 0.7], [0.4, 2.5, 0.6], 0.2, 0.1, 12);
  });
  // Scythe: he reaches out and pulls it through the ranks
  k.claw(0.35, 0.06, 4.0, 1.24, m => {
    m.mat(M.kost).limb([[0, 0.1, 0], [0.42, -0.6, 0.3], [0.96, -1.1, 0.06]], [0.17, 0.13, 0.12], { seg: 8, caps: true });
    m.mat(M.zelezo).pipe([[0.5, -2.7, 0.18], [0.98, -1.1, 0.05], [1.5, 0.9, -0.1]], 0.075, 7);
    m.mat(M.light).push().move(1.5, 0.86, -0.1).yaw(0.5).prism([[-0.12, -0.12], [0.5, -0.06], [1.1, -0.36], [1.6, -0.95], [1.02, -0.62], [0.4, -0.38], [-0.12, -0.34]].reverse() as [number, number][], -0.04, 0.04, 0.012).pop();
    m.mat(M.kost).cyl(1.46, 0.72, -0.1, 0.13, 0.3, { seg: 8 });
  });
  k.turret(1, m => {
    skull(m, 0.05, 0.46, 0, 1.0, 0.24, -0.06);
    // Crown of exhausts
    for (let i = 0; i < 7; i++) { const a = -pi * 0.5 + (i / 6) * pi + pi; m.mat(M.brass).push().move(-0.12 + cos(a) * 0.36, 0.78, sin(a) * 0.38).yaw(a).pitch(pi / 2 - 0.24).cyl(0, 0, 0, 0.06, 0.42 + (i % 2) * 0.16, { axis: 'x', r2: 0.075, seg: 7, b: 0 }).pop(); }
    m.mat(M.kost).cyl(-0.08, -0.02, 0, 0.17, 0.3, { seg: 9 });
  });
  k.turret(2, m => { m.mat(M.plechS).box(-0.06, -0.14, 0, 0.4, 0.3, 0.3, { b: 0.03 }); m.mat(M.zelezo); for (const [y, z] of [[0.05, 0.07], [0.05, -0.07], [-0.07, 0]]) m.cyl(0.1, y, z, 0.035, 0.56, { axis: 'x', seg: 6, b: 0 }); });
  for (const s of [1, -1]) k.leg({ hx: 0, hy: 2.05, hz: s * 0.56, fx: 0.05, fz: s * 0.74, l1: 1.16, l2: 1.16, ph: s > 0 ? 0 : 1 },
    m => { m.mat(M.kost).limb([[0, 0, 0], [0.3, 0.02, 0], [0.86, 0.01, 0], [1.16, 0, 0]], [0.22, 0.13, 0.12, 0.19], { seg: 9, caps: true }); m.mat(M.zelezo).cyl(1.16, 0, -0.2, 0.18, 0.4, { axis: 'z', seg: 11 }); m.mat(M.plech).box(0.56, 0.1, 0, 0.62, 0.1, 0.32, { b: 0.03 }); },
    m => { m.mat(M.kost).limb([[0, 0, 0], [0.34, -0.03, 0], [0.8, 0, 0], [1.08, 0, 0]], [0.18, 0.13, 0.1, 0.14], { seg: 9, caps: true }); m.mat(M.zelezo).box(1.08, -0.14, 0.04, 0.14, 0.62, 0.5, { b: 0.03 }); m.fine(() => { for (const z of [-0.16, 0.04, 0.24]) spike(m, 1.06, 0.36, z - 0.02, 0.3, 0.06, 0, pi / 2 - 0.2); }); });
};

BUILD.moloch = k => {
  k.body(m => {
    m.both(s => { m.tread(-2.3, 1.9, s * 1.42, 0.7, 0.96, 8); m.mat(M.plechS).box(-0.2, 0.86, s * 1.5, 3.6, 0.14, 0.86, { b: 0.03, rx: s * -0.05 }); });
    // Hull like a slag heap on tracks
    m.mat(M.plech).prism([[-2.2, 0.62], [1.7, 0.56], [2.0, 1.5], [1.2, 2.5], [-0.6, 2.9], [-2.0, 2.36]], -1.2, 1.2, 0.08);
    m.mat(M.zelezo).prism([[-2.3, 0.7], [-1.5, 0.7], [-1.3, 3.0], [-1.9, 3.1], [-2.3, 2.4]], -0.9, 0.9, 0.06);
    // Gullet: a round furnace door with teeth
    m.push().move(1.92, 1.16, 0).pitch(0.16).mat(M.zelezo).push().pitch(-pi / 2).tor(0, 0, 0, 0.94, 0.2, { seg: 22 }).pop(); m.mat(M.char).cyl(-0.3, 0, 0, 0.9, 0.24, { axis: 'x', seg: 18, b: 0 }); m.mat(M.duch).cyl(-0.05, 0, 0, 0.66, 0.05, { axis: 'x', seg: 16, b: 0 });
    m.mat(M.kost); for (let i = 0; i < 14; i++) { const a = (i / 14) * pi * 2; m.push().roll(a).move(0.12, 0.92, 0).pitch(-1.2).cyl(0, 0, 0, 0.1, 0.44 + (i % 2) * 0.14, { axis: 'x', r2: 0.01, seg: 6, b: 0 }).pop(); }
    m.pop();
    m.both(s => m.mat(M.duch).cyl(1.62, 2.18, s * 0.66, 0.15, 0.1, { axis: 'x', seg: 10, b: 0 })); m.mat(M.kost).box(1.5, 2.36, 0, 0.3, 0.2, 2.0, { rz: -0.4, b: 0.05 });
    // What it has swallowed sticks out of its sides
    car(m, -0.9, 1.7, 1.24, 0.3, 1.1, M.plechS, 0.6); car(m, 0.5, 1.6, -1.28, 2.6, 1.1, M.plech, -0.7, 0.2); car(m, -1.3, 2.76, -0.5, 1.9, 1.0, M.plech, 0.1, 0.24);
    drum(m, 0.1, 2.74, 0.8, 0.26, 0.6, M.hazard); tyre(m, -0.4, 2.8, 0.7, 0.4, 0.24); tyre(m, -0.42, 3.02, 0.66, 0.36, 0.22);
    m.fine(() => { patch(m, 0.7, 2.62, 0.3, 0.9, 0.7, M.plechS, 0.3, -0.4); m.both(s => m.mat(M.copper).pipe([[-1.8, 1.4, s * 1.2], [-0.6, 1.24, s * 1.36], [0.9, 1.4, s * 1.24]], 0.11, 7)); chain(m, [1.7, 1.9, 1.0], [-1.4, 2.2, 1.24], 0.4, 0.14, 16); chain(m, [1.7, 1.9, -1.0], [-1.4, 2.2, -1.24], 0.4, 0.14, 16); });
    for (const [x, z, h] of [[-1.7, 0.62, 1.5], [-1.7, -0.62, 1.2], [-1.2, 0.2, 1.0]]) { m.mat(M.zelezo).cyl(x, 2.7, z, 0.22, h, { r2: 0.28, seg: 12 }); m.mat(M.kost).cyl(x, 2.7 + h, z, 0.32, 0.1, { seg: 12 }); m.fine(() => m.mat(M.duchS).cyl(x, 2.8 + h, z, 0.22, 0.02, { seg: 10, b: 0 })); }
  });
  for (const [y, v] of [[1.5, 4], [0.72, -4]] as const) k.spin(PK.SpinZ, -1, 1.9, y, 0, v, m => { m.mat(M.zelezo).cyl(0, 0, -0.6, 0.2, 1.2, { axis: 'z', seg: 10 }); m.mat(M.kost); for (let i = 0; i < 12; i++) { m.push().move(0, 0, -0.44 + (i % 4) * 0.29).pitch(i * 1.05).cyl(0.16, 0, 0, 0.07, 0.24, { axis: 'x', r2: 0.01, seg: 5, b: 0 }).pop(); } });
  k.turret(1, m => { m.mat(M.retez).cyl(0, -0.34, 0, 0.74, 0.26, { seg: 18 }); m.mat(M.plech).prism([[-0.9, -0.12], [0.6, -0.12], [0.76, 0.16], [0.3, 0.6], [-0.8, 0.56]], -0.66, 0.66, 0.07); m.mat(M.plechS).box(-0.2, 0.58, 0.1, 0.8, 0.07, 0.8, { ry: 0.24, b: 0.02 }); m.mat(M.kost).box(0.66, -0.06, 0, 0.2, 0.36, 0.9, { b: 0.04 }); });
  k.gun(1, 0.4, m => { for (const z of [-0.3, 0, 0.3]) { m.mat(M.zelezo).cyl(0.66, 0.08, z, 0.1, 0.9, { axis: 'x', seg: 10 }); m.mat(z ? M.kost : M.brass).cyl(1.36, 0.08, z, 0.14, 0.2, { axis: 'x', seg: 10 }); } });
  k.turret(2, m => { m.mat(M.plechS).box(0, -0.2, 0, 0.5, 0.36, 0.5, { b: 0.04 }); m.push().pitch(0.4); m.mat(M.zelezo); for (const z of [-0.14, 0.14]) m.cyl(0.1, 0.12, z, 0.05, 0.8, { axis: 'x', seg: 7 }); m.pop(); });
};

BUILD.holandan = k => {
  k.body(m => {
    // Hull of a galleon with ribs showing where planks are gone
    m.mat(M.plechS).loft([[-2.5, -0.1, 0.5, 0.5], [-2.2, -0.3, 0.74, 0.78], [-1.2, -0.46, 0.7, 0.92], [0.2, -0.5, 0.66, 0.9], [1.4, -0.36, 0.56, 0.64], [2.2, -0.1, 0.36, 0.26], [2.6, 0.06, 0.1, 0.05]], { seg: 14, band: [M.plechS, M.zelezo] });
    m.mat(M.zelezo).prism([[-2.6, -0.12], [2.2, 0.0], [2.5, 0.22], [-1.0, 0.16], [-1.2, 0.72], [-2.7, 0.84]], -0.72, 0.72, 0.05);
    m.mat(M.plech).prism([[-2.7, 0.8], [-1.4, 0.7], [-1.5, 1.2], [-2.66, 1.34]], -0.62, 0.62, 0.05);
    m.mat(M.duch).box(-2.72, 0.36, 0, 0.03, 0.34, 0.9, { b: 0 }); m.fine(() => { m.mat(M.zelezo); for (const z of [-0.3, 0, 0.3]) m.box(-2.74, 0.34, z, 0.04, 0.4, 0.06, { b: 0 }); });
    m.both(s => { m.mat(M.kost); for (let i = 0; i < 6; i++) m.limb([[-1.7 + i * 0.6, -1.0, s * 0.2], [-1.7 + i * 0.6, -0.66, s * 0.86], [-1.7 + i * 0.6, 0.02, s * 0.9]], [0.06, 0.065, 0.045], { seg: 6 }); m.mat(M.duch); for (let i = 0; i < 5; i++) m.box(-1.4 + i * 0.6, -0.36, s * 0.86, 0.2, 0.14, 0.05, { b: 0 }); m.mat(M.brass); m.fine(() => { for (let i = 0; i < 5; i++) m.cyl(-1.4 + i * 0.6, -0.29, s * 0.86 - (s < 0 ? 0.22 : 0), 0.055, 0.22, { axis: 'z', seg: 7 }); }); });
    // Bowsprit and figurehead
    m.mat(M.zelezo).pipe([[2.2, 0.16, 0], [3.5, 0.7, 0]], 0.075, 7); skull(m, 2.56, 0.02, 0, 0.5, 0.36, 0.2);
    // Masts, yards, torn sails in the colour of the owner
    for (const [x, h, w] of [[1.1, 2.7, 1.9], [-0.35, 3.3, 2.3], [-1.75, 2.3, 1.5]]) {
      m.mat(M.zelezo).cyl(x, 0, 0, 0.09, h, { r2: 0.05, seg: 8 });
      for (const [f, q] of [[0.94, 0.72], [0.56, 1]]) { m.mat(M.zelezo).cyl(x + 0.08, h * f, -w * q * 0.5, 0.045, w * q, { axis: 'z', seg: 6 }); rag(m, x + 0.12, h * f - 0.02, 0, w * q * 0.92, h * 0.36, x * 3 + f * 7, -0.1); }
      m.fine(() => { m.mat(M.duch).cyl(x, h, 0, 0.05, 0.12, { seg: 7 }); });
    }
    m.fine(() => { m.mat(M.retez); m.both(s => { m.pipe([[1.1, 2.5, 0], [0.3, 0.2, s * 0.7]], 0.016, 4).pipe([[-0.35, 3.1, 0], [-1.0, 0.7, s * 0.7]], 0.016, 4); }); m.pipe([[3.4, 0.68, 0], [1.1, 2.6, 0], [-0.35, 3.2, 0], [-1.75, 2.2, 0]], 0.014, 4); });
    // Lanterns at the stern
    m.both(s => { m.mat(M.brass).pipe([[-2.6, 1.3, s * 0.4], [-2.84, 1.62, s * 0.4]], 0.03, 5); m.mat(M.duch).cyl(-2.84, 1.6, s * 0.4, 0.09, 0.2, { seg: 8 }); m.fine(() => m.mat(M.zelezo).cyl(-2.84, 1.8, s * 0.4, 0.12, 0.08, { r2: 0.03, seg: 8 })); });
    chain(m, [1.9, -0.2, 0.3], [1.7, -1.7, 0.36], -0.05, 0.12, 10); m.mat(M.zelezo).box(1.7, -2.02, 0.36, 0.1, 0.4, 0.1, { b: 0.02 }).box(1.7, -2.04, 0.36, 0.1, 0.1, 0.6, { b: 0.02 });
  });
  k.turret(2, m => { m.mat(M.plech).box(-0.04, -0.2, 0, 0.34, 0.26, 0.3, { b: 0.03 }); m.mat(M.brass).both(s => m.cyl(0.06, 0, s * 0.07, 0.04, 0.42, { axis: 'x', seg: 7 })); });
};

/* ───────────── Heart and sources ───────────── */

BUILD.vrakoviste = k => {
  k.body(m => {
    heap(m, 1.86, 1, 14);
    // Fence of doors and roofs around the yard, open to the front
    fence(m, -1.9, -1.9, 1.7, -1.94, 0.8, 7, 1); fence(m, -1.9, 1.92, 1.7, 1.94, 0.8, 7, 3); fence(m, -1.94, -1.8, -1.94, 1.8, 0.94, 7, 5); fence(m, 1.86, -1.9, 1.88, -0.8, 0.7, 2, 7); fence(m, 1.88, 0.8, 1.86, 1.9, 0.7, 2, 9);
    for (const [x, z] of [[-1.92, -1.92], [-1.92, 1.92], [1.84, -1.9], [1.84, 1.9]]) { m.mat(M.zelezo).box(x, -0.05, z, 0.16, 1.3, 0.16, { b: 0.02 }); m.fine(() => { for (let i = 0; i < 3; i++) spike(m, x, 1.2, z, 0.3, 0.03, i * 2.1, 0.7); }); }
    // Tower of cars piled crosswise
    const T: [number, number, Mat][] = [[0.3, 0.1, M.plech], [-1.2, -0.1, M.plechS], [0.5, 0.06, M.plechS], [1.9, -0.08, M.plech], [-0.3, 0.05, M.plechS]];
    m.mat(M.char).box(-0.2, 0, 0, 1.3, 2.5, 1.2, { tx: 0.62, tz: 0.6, b: 0.03 });
    T.forEach(([a, rz, mat], i) => { const y = 0.02 + i * 0.52, s = 1.36 - i * 0.1; car(m, -0.2 + sin(i * 2.1) * 0.12, y, 0.36 - (i % 2) * 0.1, a, s, mat, 0.03 * (i % 2 ? 1 : -1), rz); car(m, -0.24 - sin(i * 1.7) * 0.12, y + 0.04, -0.44 + (i % 2) * 0.12, a + 0.3, s * 0.96, i % 2 ? M.plech : M.plechS, -0.04, -rz); });
    // Gate with the light of the furnace in it
    m.mat(M.zelezo).box(0.86, 0, 0.5, 0.24, 1.1, 0.2, { b: 0.03 }).box(0.86, 0, -0.5, 0.24, 1.1, 0.2, { b: 0.03 }).box(0.86, 1.02, 0, 0.3, 0.24, 1.3, { b: 0.03 }); m.mat(M.duch).box(0.72, 0.04, 0, 0.04, 0.92, 0.8, { b: 0 }); m.fine(() => { m.mat(M.zelezo); for (let i = -2; i <= 2; i++) m.box(0.78, 0, i * 0.17, 0.04, 1.0, 0.04, { b: 0 }); });
    skull(m, 1.0, 1.42, 0, 0.6, 0.2, -0.12);
    m.mat(M.zelezo).mast(-0.24, 2.4, 0, 0.7, 0.5, 0.5, 1, 0.06); m.mat(M.plechS).box(-0.1, 2.84, 0, 1.0, 0.1, 1.0, { b: 0.03, ry: 0.4 });
    tyre(m, 1.3, 0, -1.36, 0.32, 0.18); tyre(m, 1.28, 0.18, -1.34, 0.3, 0.17); tyre(m, 1.32, 0.34, -1.38, 0.28, 0.16); drum(m, 1.36, 0, 1.3, 0.2, 0.5, M.hazard); drum(m, 1.0, 0, 1.5, 0.19, 0.46, M.plechS);
    post(m, 1.62, -0.76, 1.1); post(m, 1.62, 0.74, 1.1); pipeOut(m, -1.3, 0.4, 0.9, 1.9, 0.12); pipeOut(m, -1.3, 0.4, -0.8, 1.5, 0.1);
  });
  // Crane with a magnet
  k.spin(PK.SpinY, -1, -1.2, 0, -1.2, 0.16, m => {
    m.mat(M.zelezo).mast(0, 0, 0, 0.42, 0.32, 2.5, 5, 0.035); m.mat(M.plech).box(0, 2.46, 0, 0.5, 0.36, 0.44, { b: 0.03 }); m.mat(M.duchS).box(0.255, 2.56, 0, 0.02, 0.16, 0.3, { b: 0 });
    m.mat(M.zelezo).pipe([[0.1, 2.8, 0.12], [1.9, 3.3, 0]], 0.04, 5).pipe([[0.1, 2.8, -0.12], [1.9, 3.3, 0]], 0.04, 5).pipe([[-0.1, 2.8, 0], [-0.76, 2.9, 0]], 0.05, 5); m.mat(M.concreteDark).box(-0.8, 2.66, 0, 0.32, 0.36, 0.36, { b: 0.03 });
    chain(m, [1.86, 3.26, 0], [1.86, 2.1, 0], 0, 0.06, 12); m.mat(M.retez).cyl(1.86, 1.94, 0, 0.26, 0.14, { seg: 12 }); m.fine(() => car(m, 1.86, 1.42, 0, 0.5, 0.7, M.plechS, 0.2, 0.3));
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.12, 0, 0.42, 0.16, { seg: 14 }); drum(m, -0.42, 0.16, 0, 0.27, 0.8, M.plech, 'x'); m.mat(M.kost).box(0.36, 0.02, 0, 0.14, 0.28, 0.34, { b: 0.03 }); m.fine(() => { m.both(s => spike(m, -0.2, 0.38, s * 0.12, 0.3, 0.03, pi, 1.0)); }); });
  k.gun(0, 0.2, m => { m.mat(M.zelezo).cyl(0.36, 0.16, 0, 0.1, 0.62, { axis: 'x', seg: 10 }); m.mat(M.brass).cyl(0.86, 0.16, 0, 0.14, 0.18, { axis: 'x', seg: 10 }); });
};

const grinder = (lvl: number) => (k: Kit): void => {
  const H = lvl ? 1.6 : 1.12;
  k.body(m => {
    heap(m, 0.9, 2 + lvl, 9);
    m.mat(M.oreDark).rock(0, 0, 0, 0.44, 0.3, 7, 8); m.fine(() => m.mat(M.ore).rock(0.14, 0.1, 0.1, 0.18, 0.26, 11));
    // Frame of beams with a hopper of doors on top
    m.both(s => { for (const x of [-0.62, 0.62]) m.mat(M.zelezo).pipe([[x * 1.16, -0.05, s * 0.82], [x * 0.9, H, s * 0.62]], 0.07, 6); m.mat(M.zelezo).box(0, H - 0.06, s * 0.64, 1.36, 0.14, 0.12, { b: 0.02 }); m.mat(s > 0 ? M.plech : M.plechS).box(0, H + 0.06, s * 0.66, 1.3, 0.42, 0.05, { rx: s * 0.36, b: 0.015 }); });
    for (const x of [-1, 1]) m.mat(x > 0 ? M.plech : M.plechS).box(x * 0.72, H + 0.06, 0, 0.05, 0.42, 1.16, { rz: x * -0.36, b: 0.015 });
    m.mat(M.duchS).box(0, H - 0.16, 0, 1.0, 0.04, 0.86, { b: 0 });
    // Chute at the front with what came out
    m.mat(M.plechS).box(0.78, 0.2, 0, 0.6, 0.05, 0.46, { rz: -0.5, b: 0.01 }); m.mat(M.ore).rock(0.94, 0, 0.06, 0.2, 0.2, 14, 7);
    drum(m, -0.8, 0, 0.62, 0.14, 0.4, M.hazard); pipeOut(m, -0.7, H * 0.6, -0.6, 0.8 + lvl * 0.3, 0.06);
    if (lvl) { m.both(s => { m.mat(M.zelezo).cyl(-0.4, 0.5, s * 0.86, 0.3, 0.1, { axis: 'z', seg: 14 }); m.fine(() => m.mat(M.kost).cyl(-0.4, 0.5, s * 0.9, 0.12, 0.1, { axis: 'z', seg: 9 })); }); skull(m, 0.84, H + 0.02, 0, 0.4, 0.2, -0.1); post(m, -0.7, 0.7, 1.9); }
  });
  const drums = (y: number, r: number, v: number): void => { for (const s of [1, -1]) k.spin(PK.SpinZ, -1, s * (r + 0.05), y, 0, s * v, m => { m.mat(M.zelezo).cyl(0, 0, -0.52, r, 1.04, { axis: 'z', seg: 12 }); m.mat(M.kost); for (let i = 0; i < 18; i++) m.push().move(0, 0, -0.42 + (i % 6) * 0.168).pitch(i * 1.09).cyl(r * 0.9, 0, 0, 0.045, 0.14, { axis: 'x', r2: 0.012, seg: 5, b: 0 }).pop(); }); };
  drums(H - 0.02, 0.27, -2.2);
  if (lvl) drums(H - 0.62, 0.23, -3.4);
};
BUILD.drtic = grinder(0);
BUILD.drtic2 = grinder(1);

/* ───────────── Works ───────────── */

const garage = (lvl: number) => (k: Kit): void => {
  const H = lvl ? 1.9 : 1.5;
  k.body(m => {
    heap(m, 1.9, 4, 12);
    // Hall of roofing sheets, the gate faces the front
    m.mat(M.char).box(-0.2, 0, 0, 2.7, H * 0.9, 2.9, { b: 0.02 });
    const n = 9; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const q = sin(i * 2.9 + s); m.mat((i + (s > 0 ? 0 : 1)) % 3 === 0 ? M.plechS : i % 4 === 1 ? M.zelezo : M.plech).box(-1.56 + i * 0.35, 0, s * 1.5, 0.37, H * (0.98 + q * 0.04), 0.06, { rx: s * -0.02, b: 0.01 }); }
    for (let i = 0; i < 8; i++) { const q = sin(i * 3.7); m.mat(i % 3 ? M.plechS : M.plech).box(-1.62, 0, -1.32 + i * 0.38, 0.06, H * (0.98 + q * 0.05), 0.4, { b: 0.01 }); }
    // Sagging roof of three pieces
    m.both(s => { for (let i = 0; i < 6; i++) { const q = sin(i * 2.3 + s * 2); m.mat((i + (s > 0 ? 1 : 0)) % 3 ? M.plech : M.plechS).box(-1.34 + i * 0.5, H + 0.18 + q * 0.012, s * 0.78, 0.54, 0.06, 1.72, { rx: s * -0.27, b: 0.012 }); } });
    m.mat(M.zelezo).box(-0.1, H + 0.42, 0, 3.0, 0.1, 0.22, { b: 0.02 });
    // Gate: light, a beam with hooks, a door off its hinges
    m.mat(M.duch).box(1.16, 0.02, 0, 0.03, H * 0.72, 1.7, { b: 0 }); m.fine(() => { m.mat(M.char); for (const [x, y, z, w, h] of [[1.19, 0.02, -0.4, 0.5, 0.5], [1.19, 0.02, 0.46, 0.36, 0.78]]) m.box(x, y, z, 0.03, h, w, { b: 0 }); });
    m.both(s => m.mat(M.zelezo).box(1.22, 0, s * 1.02, 0.22, H, 0.24, { b: 0.03 })); m.mat(M.zelezo).box(1.24, H * 0.76, 0, 0.26, 0.26, 2.3, { b: 0.03 }); m.mat(M.hazard).box(1.38, H * 0.8, 0, 0.03, 0.12, 2.0, { b: 0 });
    m.mat(M.plechS).box(1.5, 0, 1.36, 0.06, 1.0, 0.8, { ry: 0.5, rz: 0.1, b: 0.015 });
    chain(m, [1.4, H * 0.76, -0.5], [1.4, 0.7, -0.5], 0, 0.06, 6); chain(m, [1.4, H * 0.76, 0.3], [1.4, 0.86, 0.3], 0, 0.06, 5);
    tyre(m, 1.6, 0, -1.4, 0.3, 0.17); tyre(m, 1.62, 0.17, -1.38, 0.28, 0.16); drum(m, 1.66, 0, 0.9, 0.17, 0.42, M.hazard); car(m, -0.5, H + 0.42, 0.2, 0.5, 0.86, M.plechS, 0.05, 0.05);
    pipeOut(m, -1.2, H, -0.9, 0.9, 0.12); pipeOut(m, -0.8, H, -0.9, 0.7, 0.1); post(m, 1.5, -1.0, 1.2);
    if (lvl) {
      // Second storey with its own windows
      m.mat(M.zelezo).box(-0.9, H + 0.2, 0, 1.5, 0.8, 1.9, { b: 0.03 }); for (let i = 0; i < 6; i++) m.both(s => m.mat(i % 2 ? M.plech : M.plechS).box(-1.5 + i * 0.25, H + 0.2, s * 0.97, 0.27, 0.86, 0.05, { b: 0.01 })); m.mat(M.duch).box(-0.13, H + 0.5, 0, 0.03, 0.26, 1.3, { b: 0 }); m.mat(M.plech).box(-0.9, H + 1.02, 0, 1.8, 0.08, 2.2, { rx: 0.05, b: 0.02 }); skull(m, 1.44, H + 0.12, 0, 0.62, 0.2, -0.1); pipeOut(m, -1.4, H + 1.0, 0.6, 0.8, 0.13);
    }
  });
  if (lvl) k.spin(PK.SpinY, -1, 0.7, H + 0.3, -1.1, 0.3, m => { m.mat(M.zelezo).mast(0, 0, 0, 0.3, 0.24, 1.1, 2, 0.03).pipe([[-0.5, 1.12, 0], [1.3, 1.3, 0]], 0.05, 6); m.mat(M.concreteDark).box(-0.56, 0.96, 0, 0.26, 0.26, 0.26, { b: 0.02 }); chain(m, [1.26, 1.28, 0], [1.26, 0.6, 0], 0, 0.05, 7); m.mat(M.kost).tor(1.26, 0.52, 0, 0.07, 0.022, { seg: 10 }); });
};
BUILD.garaz = garage(0);
BUILD.garaz2 = garage(1);

const crypt = (lvl: number) => (k: Kit): void => {
  const H = lvl ? 3.3 : 2.4;
  k.body(m => {
    heap(m, 1.9, 6, 12);
    // Nave of ribs, a spire over the crossing
    m.mat(M.zelezo).box(-0.3, 0, 0, 2.6, 1.2, 1.7, { tz: 0.9, b: 0.04 }); m.mat(M.plech).both(s => m.box(-0.3, 1.24, s * 0.48, 2.7, 0.08, 1.2, { rx: s * -0.62, b: 0.02 })); m.mat(M.kost).box(-0.3, 1.52, 0, 2.8, 0.1, 0.14, { b: 0.02 });
    m.both(s => { for (let i = 0; i < 4; i++) { const x = -1.4 + i * 0.72; m.mat(M.kost).limb([[x, -0.05, s * 1.36], [x, 0.7, s * 1.14], [x, 1.16, s * 0.9]], [0.12, 0.09, 0.06], { seg: 6 }); m.mat(M.duch).box(x + 0.36, 0.3, s * 0.862, 0.2, 0.56, 0.03, { tx: 0.3, b: 0 }); } });
    // Spire
    m.push().move(0.1, 0, 0); m.mat(M.zelezo).box(0, 0, 0, 1.1, H * 0.66, 1.1, { tx: 0.86, tz: 0.86, b: 0.04 }); m.mat(M.plech).yaw(pi / 4).cyl(0, H * 0.66, 0, 0.8, 0.12, { seg: 4, b: 0.02 }).cyl(0, H * 0.7, 0, 0.7, H * 0.62, { r2: 0.03, seg: 4, b: 0 }).yaw(-pi / 4);
    m.ring(4, () => { m.mat(M.duch).box(0.5, H * 0.4, 0, 0.05, H * 0.17, 0.32, { tz: 0.3, b: 0 }); }); m.fine(() => { m.ring(4, () => spike(m, 0.44, H * 0.66, 0.44, 0.44, 0.05, -pi / 4, pi / 2 - 0.2)); }); m.pop();
    // Door like a gorge
    m.mat(M.kost).push().move(1.06, 0, 0); m.both(s => m.limb([[0, -0.05, s * 0.46], [0.02, 0.6, s * 0.42], [0, 1.06, s * 0.05]], [0.12, 0.1, 0.07], { seg: 7 })); m.mat(M.duch).box(-0.06, 0, 0, 0.04, 0.86, 0.66, { tz: 0.2, b: 0 }); m.pop();
    skull(m, 1.12, 1.24, 0, 0.44, 0.24, -0.1);
    post(m, 1.6, -1.2, 1.0); post(m, 1.6, 1.2, 1.0); for (const [x, z, a] of [[1.4, -1.5, 0.1], [0.9, -1.62, -0.1], [1.3, 1.6, -0.14], [0.7, 1.64, 0.08]]) m.mat(M.plechS).box(x, -0.05, z, 0.06, 0.56, 0.34, { rz: a, tz: 0.8, b: 0.01 });
    if (lvl) for (const s of [1, -1]) { m.mat(M.zelezo).box(-1.3, 0, s * 1.1, 0.6, 1.9, 0.6, { tx: 0.86, tz: 0.86, b: 0.03 }); m.mat(M.plech).push().move(-1.3, 1.9, s * 1.1).yaw(pi / 4).cyl(0, 0, 0, 0.44, 1.0, { r2: 0.02, seg: 4, b: 0 }).pop(); m.mat(M.duch).box(-0.99, 1.2, s * 1.1, 0.03, 0.4, 0.2, { tz: 0.3, b: 0 }); }
  });
  // Lights that go in and out of the spire
  for (let i = 0; i < (lvl ? 4 : 3); i++) k.spin(PK.SpinY, -1, 0.1, H * 0.5 + i * 0.36, 0, (i % 2 ? -1 : 1) * (0.7 + i * 0.13), m => { const r = 0.94 + (i % 2) * 0.24; m.mat(M.duch).push().move(r, 0, 0).yaw(pi / 2 * (i % 2 ? -1 : 1)).loft([[-0.42, 0, 0.01, 0.01], [-0.2, 0, 0.035, 0.035], [0, 0, 0.09, 0.09], [0.1, 0, 0.05, 0.05], [0.13, 0, 0.01, 0.01]], { seg: 7 }).pop(); });
};
BUILD.krypta = crypt(0);
BUILD.krypta2 = crypt(1);

BUILD.pitevna = k => {
  k.body(m => {
    heap(m, 1.4, 3, 10);
    m.mat(M.concreteDark).box(0, -0.05, 0, 2.5, 0.2, 2.5, { b: 0.03 });
    fence(m, -1.24, -1.2, -1.24, 1.2, 1.5, 6, 2); fence(m, -1.2, -1.24, 0.3, -1.24, 1.3, 4, 4); fence(m, -1.2, 1.24, 0.3, 1.24, 1.3, 4, 6);
    m.mat(M.plech).box(-0.8, 1.5, 0, 1.2, 0.08, 2.7, { rz: 0.12, b: 0.02 }); m.mat(M.plechS).box(-0.5, 1.6, 0.5, 0.7, 0.05, 1.0, { rz: 0.12, ry: 0.1, b: 0.01 });
    // Table with a machine cut open
    m.mat(M.light).box(0.3, 0.15, 0, 0.9, 0.44, 1.7, { tx: 0.8, tz: 0.94, b: 0.03 }); m.mat(M.plechS).prism([[-0.06, 0.6], [0.66, 0.6], [0.62, 0.74], [0.0, 0.78]], -0.6, 0.62, 0.02); m.mat(M.duch).box(0.3, 0.76, 0, 0.34, 0.05, 0.7, { b: 0 });
    m.fine(() => { m.mat(M.kost); for (let i = 0; i < 4; i++) m.both(s => m.limb([[0.3 + s * 0.16, 0.74, -0.3 + i * 0.2], [0.3 + s * 0.3, 0.98, -0.3 + i * 0.2], [0.3 + s * 0.14, 1.12, -0.3 + i * 0.2]], [0.03, 0.025, 0.008], { seg: 5 })); m.mat(M.copper).rock(0.3, 0.76, -0.44, 0.12, 0.16, 5); });
    // Jars with something in them
    for (let i = 0; i < 4; i++) { const z = -0.9 + i * 0.6, h = 0.44 + (i % 2) * 0.16; m.mat(M.zelezo).cyl(-0.9, 0.14, z, 0.2, 0.1, { seg: 10 }).cyl(-0.9, 0.24 + h, z, 0.2, 0.07, { seg: 10 }); m.mat(M.duchS).cyl(-0.9, 0.24, z, 0.165, h, { seg: 10, b: 0 }); m.fine(() => m.mat(M.char).blob(-0.88, 0.24 + h * 0.5, z, 0.07, 0.12, 0.08, 6)); }
    post(m, 1.1, -1.1, 1.3); drum(m, 1.1, 0.12, 0.96, 0.16, 0.4, M.hazard); pipeOut(m, -1.0, 1.5, -0.7, 0.9, 0.1);
  });
  // Two arms over the table
  for (const s of [1, -1]) k.spin(PK.SpinY, -1, 0.3, 0, s * 1.02, s * 0.3, m => { m.mat(M.zelezo).cyl(0, 0.14, 0, 0.09, 1.5, { seg: 8 }).pipe([[0, 1.6, 0], [0.5, 1.72, 0], [0.8, 1.4, 0]], 0.045, 6); m.mat(M.light).cyl(0.8, 1.2, 0, 0.012, 0.2, { r2: 0.05, seg: 6, b: 0 }); m.mat(M.duch).cyl(0.44, 1.56, 0, 0.09, 0.05, { seg: 8, b: 0 }); });
};

BUILD.kostnice = k => {
  k.body(m => {
    heap(m, 2.8, 5, 18);
    m.mat(M.concreteDark).box(0, -0.05, 0, 5.6, 0.2, 5.4, { b: 0.04 });
    // Ribs of something enormous form the hall
    for (let i = 0; i < 6; i++) { const x = -2.4 + i * 0.86, h = 3.5 + sin(0.5 + i * 0.5) * 0.9; m.mat(M.kost).both(s => m.limb([[x, 0, s * 2.3], [x + 0.05, h * 0.5, s * 2.5], [x + 0.1, h * 0.88, s * 1.6], [x + 0.12, h, s * 0.12]], [0.24, 0.21, 0.17, 0.12], { seg: 8 })); m.mat(M.zelezo).cyl(x + 0.12, h - 0.1, -0.2, 0.2, 0.4, { axis: 'z', seg: 9 }); }
    // Sheets between them
    for (let i = 0; i < 5; i++) m.both(s => { const x = -1.97 + i * 0.86, h = 3.4 + sin(0.7 + i * 0.5) * 0.9; m.mat((i + (s > 0 ? 0 : 1)) % 2 ? M.plech : M.plechS).box(x, 0.1, s * 2.4, 0.8, h * 0.44, 0.08, { rx: s * -0.06, b: 0.02 }); m.mat(i % 2 ? M.zelezo : M.plech).box(x + 0.04, h * 0.62, s * 2.02, 0.8, 0.07, 1.1, { rx: s * -0.86, b: 0.02 }); });
    m.mat(M.char).box(-0.4, 0.1, 0, 4.2, 1.6, 4.3, { b: 0.02 }); m.mat(M.duchS).box(-0.4, 1.7, 0, 3.8, 0.06, 3.4, { b: 0 });
    // Gate: the skull of the biggest one
    skull(m, 1.7, 2.7, 0, 2.4, 0.5, -0.1); m.mat(M.duch).box(1.74, 0.1, 0, 0.05, 1.5, 2.0, { b: 0 }); m.fine(() => { m.mat(M.char); for (let i = -4; i <= 4; i++) m.box(1.79, 0.1, i * 0.23, 0.05, 1.5, 0.07, { b: 0 }); });
    m.both(s => { m.mat(M.zelezo).box(1.9, 0, s * 1.34, 0.44, 2.0, 0.5, { b: 0.05 }); m.mat(M.kost).limb([[2.0, 1.9, s * 1.4], [2.5, 2.8, s * 1.9], [2.3, 3.9, s * 2.1]], [0.22, 0.16, 0.02], { seg: 8 }); post(m, 2.5, s * 2.1, 1.7); pipeOut(m, -2.4, 1.6, s * 1.4, 2.6, 0.24); });
    chain(m, [1.9, 1.96, 1.1], [1.9, 1.96, -1.1], 0.4, 0.14, 14);
    car(m, 2.2, 0.1, -2.0, 0.6, 1.0, M.plechS, 0.1); tyre(m, -2.5, 0.1, 2.5, 0.4, 0.24); drum(m, 2.4, 0.1, 1.6, 0.22, 0.54, M.hazard);
  });
  // Bones of the next one hang from a crane
  k.spin(PK.Tilt, -1, 0.2, 2.6, 0, 0.5, m => { m.mat(M.zelezo).box(0, 0.7, 0, 3.0, 0.14, 0.24, { b: 0.02 }); m.both(s => chain(m, [s * 0.7, 0.7, 0], [s * 0.7, 0.1, 0], 0, 0.09, 6)); m.mat(M.kost).limb([[-0.9, 0, 0], [0, 0.06, 0], [0.9, 0, 0]], [0.16, 0.1, 0.16], { seg: 8, caps: true }); });
};

/* ───────────── Defences ───────────── */

const nailer = (lvl: number) => (k: Kit): void => {
  const Y = lvl ? 1.2 : 0.9;
  k.body(m => { heap(m, 0.42, 3 + lvl, 6); drum(m, 0, 0, 0, 0.3, 0.42, M.plechS); drum(m, 0.02, 0.42, 0.01, 0.27, Y - 0.42, M.plech); m.fine(() => { for (let i = 0; i < 6; i++) spike(m, cos(i) * 0.28, 0.4, sin(i) * 0.28, 0.24, 0.024, i, 0.3); }); m.mat(M.duchS).cyl(0, Y - 0.05, 0, 0.29, 0.05, { seg: 11, b: 0 }); if (lvl) m.both(s => tyre(m, -0.1, 0, s * 0.32, 0.18, 0.14)); });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.14, 0, 0.18, 0.1, { seg: 10 }); m.mat(M.plech).box(0.04, -0.12, 0, 0.1, 0.36, 0.5 + lvl * 0.1, { b: 0.015, rz: -0.1 }); m.mat(M.zelezo).box(-0.12, -0.08, 0, 0.26, 0.18, 0.22, { b: 0.015 }); m.fine(() => { m.mat(M.brass).box(-0.14, -0.04, 0.17, 0.18, 0.16, 0.12, { b: 0.01 }); eyes(m, 0.1, 0.1, 0.16, 0.025); }); });
  k.gun(0, 0.07, m => { m.mat(M.zelezo); if (lvl) for (const z of [-0.13, 0, 0.13]) for (const y of [-0.03, 0.05]) m.cyl(0.06, y, z, 0.026, 0.58, { axis: 'x', seg: 6, b: 0 }); else for (const [y, z] of [[0.05, 0.05], [0.05, -0.05], [-0.03, 0.05], [-0.03, -0.05]]) m.cyl(0.06, y, z, 0.026, 0.54, { axis: 'x', seg: 6, b: 0 }); m.mat(M.kost).box(0.4, -0.05, 0, 0.04, 0.16, lvl ? 0.36 : 0.18, { b: 0.008 }); });
};
BUILD.hrebikomet = nailer(0);
BUILD.hrebikomet2 = nailer(1);

const oldgun = (lvl: number) => (k: Kit): void => {
  const Y = lvl ? 1.05 : 0.78;
  k.body(m => {
    heap(m, 0.9, 7 + lvl, 8);
    // Emplacement of tyres
    for (let j = 0; j < 2 + lvl; j++) for (let i = 0; i < 6; i++) { const a = (i / 6) * pi * 2 + j * 0.5; tyre(m, cos(a) * (0.66 - j * 0.03), j * 0.2, sin(a) * (0.66 - j * 0.03), 0.31, 0.2); }
    m.mat(M.zelezo).cyl(0, 0, 0, 0.5, Y, { seg: 14 }); m.mat(M.duchS).cyl(0, Y - 0.02, 0, 0.46, 0.05, { seg: 13, b: 0 });
    m.mat(M.plechS).box(0.86, 0, 0.36, 0.05, 0.5, 0.6, { ry: 0.3, rz: 0.16, b: 0.01 }); m.fine(() => { for (let i = 0; i < 5; i++) spike(m, 0.8, 0.3, -0.5 + i * 0.25, 0.3, 0.03, (i - 2) * 0.16, 0.2); });
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.2, 0, 0.4, 0.14, { seg: 14 }); m.mat(M.plech).prism([[-0.4, -0.08], [0.3, -0.08], [0.4, 0.12], [0.18, 0.44], [-0.36, 0.36]], -0.36, 0.36, 0.04); patch(m, -0.08, 0.41, 0, 0.44, 0.44, M.plechS, 0.3, 0.1); m.mat(M.kost).box(0.32, -0.06, 0, 0.14, 0.3, 0.44, { b: 0.03 }); m.fine(() => { m.mat(M.zelezo).box(-0.48, 0, 0, 0.2, 0.24, 0.5, { b: 0.02 }); chain(m, [-0.3, 0.3, 0.38], [0.34, 0.12, 0.38], 0.14, 0.055, 7); eyes(m, 0.36, 0.26, 0.24, 0.04); }); });
  k.gun(0, 0.24, m => { for (const z of lvl ? [-0.15, 0.15] : [0]) { const l = lvl && z > 0 ? 1.24 : 0.98; m.mat(M.zelezo).cyl(0.36, 0.08, z, 0.085, l * 0.8, { axis: 'x', seg: 10 }); m.mat(z > 0 ? M.brass : M.kost).cyl(0.36 + l * 0.76, 0.08, z, 0.12, l * 0.2, { axis: 'x', seg: 10 }); m.fine(() => m.mat(M.retez).cyl(0.7, 0.08, z, 0.1, 0.1, { axis: 'x', seg: 9, b: 0 })); } });
};
BUILD.hlaven = oldgun(0);
BUILD.hlaven2 = oldgun(1);

const shards = (lvl: number) => (k: Kit): void => {
  k.body(m => { heap(m, 0.9, 11 + lvl, 8); m.mat(M.zelezo).box(0, 0, 0, 1.3, 0.3, 1.3, { tx: 0.86, tz: 0.86, b: 0.03 }); drum(m, 0, 0.28, 0, 0.36, lvl ? 0.8 : 0.54, M.plech); m.ring(4, i => { m.mat(i % 2 ? M.plechS : M.zelezo).push().move(0.52, 0.22, 0).box(0, 0, 0, 0.08, 0.62, 0.34, { rz: 0.42, b: 0.01 }).pop(); }); m.fine(() => { drum(m, 0.6, 0, 0.62, 0.13, 0.36, M.hazard); tyre(m, -0.6, 0, 0.6, 0.22, 0.13); }); post(m, -0.66, -0.66, 1.1); });
  k.turret(0, m => {
    m.mat(M.retez).cyl(0, -0.3, 0, 0.28, 0.16, { seg: 12 }); m.mat(M.zelezo).both(s => m.box(-0.06, -0.2, s * 0.32, 0.34, 0.46, 0.07, { tx: 0.6, b: 0.015 }));
    m.push().pitch(0.62);
    if (lvl) { m.both(s => { for (const y of [-0.08, 0.16]) { m.mat(M.plechS).cyl(-0.3, y, s * 0.22, 0.12, 0.8, { axis: 'x', seg: 10 }); m.mat(M.brass).cyl(0.48, y, s * 0.22, 0.135, 0.07, { axis: 'x', seg: 10 }); m.fine(() => m.mat(M.duch).cyl(0.52, y, s * 0.22, 0.07, 0.04, { axis: 'x', seg: 8, b: 0 })); } }); m.mat(M.plech).box(-0.2, -0.06, 0, 0.4, 0.3, 0.2, { b: 0.02 }); }
    else { m.both(s => { m.mat(M.zelezo).cyl(-0.2, 0, s * 0.2, 0.075, 0.76, { axis: 'x', seg: 9 }); m.mat(M.brass).cyl(0.5, 0, s * 0.2, 0.08, 0.26, { axis: 'x', r2: 0.17, seg: 11, b: 0 }); }); m.mat(M.plech).box(-0.14, -0.12, 0, 0.42, 0.26, 0.28, { b: 0.02 }); }
    m.pop();
  });
};
BUILD.strepomet = shards(0);
BUILD.strepomet2 = shards(1);

BUILD.barikada = k => {
  k.body(m => {
    tyre(m, -0.18, 0, 0.2, 0.26, 0.17); tyre(m, -0.16, 0.17, 0.18, 0.25, 0.16); tyre(m, -0.2, 0.33, 0.22, 0.23, 0.15); tyre(m, -0.16, 0, -0.27, 0.24, 0.17); tyre(m, -0.14, 0.17, -0.25, 0.22, 0.15);
    m.mat(M.plechS).box(0.14, -0.04, 0.02, 0.05, 0.86, 0.94, { rz: 0.22, b: 0.012 }); m.mat(M.plech).box(0.22, -0.04, 0.2, 0.05, 0.6, 0.5, { rz: 0.3, ry: 0.1, b: 0.012 });
    m.mat(M.zelezo).pipe([[0.36, -0.05, -0.3], [-0.24, 0.92, -0.12]], 0.035, 5).pipe([[0.34, -0.05, 0.4], [-0.2, 0.86, 0.3]], 0.03, 5);
    m.fine(() => { for (let i = 0; i < 4; i++) spike(m, 0.14, 0.62, -0.36 + i * 0.24, 0.3, 0.022, (i - 1.5) * 0.2, 0.34); m.mat(M.retez).pipe([[0.0, 0.84, -0.5], [0.02, 0.8, 0], [0.0, 0.86, 0.5]], 0.012, 4); });
  });
};

BUILD.zaplatovna = k => {
  k.body(m => {
    heap(m, 0.92, 13, 8);
    m.mat(M.concreteDark).box(0, -0.05, 0, 1.6, 0.18, 1.6, { b: 0.03 });
    drum(m, 0, 0.1, 0, 0.36, 0.8, M.plech); m.mat(M.duch).cyl(0, 0.9, 0, 0.27, 0.05, { seg: 11, b: 0 }); m.mat(M.zelezo).cyl(0, 0.94, 0, 0.4, 0.1, { seg: 12, open: true });
    for (let i = 0; i < 5; i++) m.mat([M.plechS, M.plech, M.zelezo][i % 3]).box(-0.62 + i * 0.045, 0.1, -0.5, 0.03, 0.62 - i * 0.05, 0.5, { rz: 0.18, b: 0.008 });
    drum(m, 0.6, 0.1, -0.56, 0.12, 0.42, M.brass); drum(m, 0.6, 0.1, -0.28, 0.12, 0.42, M.hazard); tyre(m, -0.56, 0.12, 0.58, 0.2, 0.12); post(m, 0.62, 0.62, 1.2, 0.1);
  });
  // Three arms with rollers and torches
  for (let i = 0; i < 3; i++) k.spin(PK.SpinY, -1, 0, 1.0, 0, i % 2 ? -0.5 : 0.62, m => { m.push().yaw(i * 2.09); m.mat(M.zelezo).pipe([[0.2, 0, 0], [0.5, 0.72, 0], [1.0, 0.5, 0]], 0.05, 6); m.fine(() => m.mat(M.kost).cyl(0.5, 0.72, -0.07, 0.08, 0.14, { axis: 'z', seg: 8 })); m.mat(M.brass).cyl(1.0, 0.2, 0, 0.05, 0.32, { r2: 0.07, seg: 7 }); m.mat(M.duch).cyl(1.0, 0.14, 0, 0.03, 0.07, { seg: 6, b: 0 }); m.pop(); });
};

BUILD.zvonice = k => {
  k.body(m => {
    heap(m, 0.9, 17, 9);
    m.mat(M.zelezo).box(0, -0.05, 0, 1.5, 0.3, 1.5, { tx: 0.86, tz: 0.86, b: 0.03 }).mast(0, 0.2, 0, 1.16, 0.84, 2.0, 4, 0.06);
    fence(m, 0.6, -0.56, 0.6, 0.56, 0.8, 3, 3); fence(m, -0.6, -0.56, -0.6, 0.56, 1.1, 3, 5); fence(m, -0.56, 0.6, 0.56, 0.6, 0.9, 3, 7); fence(m, -0.56, -0.6, 0.56, -0.6, 0.7, 3, 9);
    m.mat(M.plech).push().move(0, 2.2, 0).yaw(pi / 4).cyl(0, 0, 0, 0.84, 0.12, { seg: 4, b: 0.02 }).cyl(0, 0.12, 0, 0.72, 0.86, { r2: 0.03, seg: 4, b: 0 }).pop(); m.fine(() => { spike(m, 0, 3.06, 0, 0.36, 0.03, 0, pi / 2); m.ring(4, () => spike(m, 0.6, 2.28, 0.6, 0.3, 0.035, -pi / 4, 0.5)); });
    skull(m, 0.66, 1.0, 0, 0.4, 0.24, -0.1); post(m, 0.74, 0.74, 1.0); rag(m, -0.62, 2.2, 0, 0.9, 1.3, 5, 0.06);
  });
  k.bell(0, 2.06, 0, 0.66, m => {
    m.mat(M.brass).push().scale(1, -1, 1).push().pitch(pi / 2).loft([[0, 0, 0.06, 0.06], [0.06, 0, 0.2, 0.2], [0.32, 0, 0.25, 0.25], [0.56, 0, 0.31, 0.31], [0.74, 0, 0.42, 0.42], [0.8, 0, 0.43, 0.43], [0.75, 0, 0.34, 0.34]], { seg: 16 }).pop().pop();
    m.mat(M.duch).blob(0, -0.78, 0, 0.09, 0.13, 0.09, 8); m.mat(M.zelezo).box(0, -0.03, 0, 0.1, 0.1, 0.8, { b: 0.01 });
  });
};

BUILD.katapult = k => {
  k.body(m => {
    heap(m, 1.36, 19, 10);
    m.mat(M.zelezo).box(0, -0.05, 0, 2.3, 0.22, 2.3, { b: 0.03 }); m.mat(M.plechS).cyl(0, 0.16, 0, 0.96, 0.16, { seg: 18 });
    car(m, -0.8, 0.14, 0.9, 1.2, 0.8, M.plechS, 0.1); car(m, -0.72, 0.5, 0.86, 0.5, 0.76, M.plech, -0.12, 0.1); tyre(m, 0.96, 0.16, -0.9, 0.24, 0.14); tyre(m, 0.94, 0.3, -0.92, 0.22, 0.13); post(m, 0.9, 0.96, 1.2, 0.1);
  });
  k.turret(0, m => {
    m.push().move(0, -1.2, 0); m.mat(M.retez).cyl(0, 0, 0, 0.7, 0.12, { seg: 16 });
    m.both(s => { m.mat(M.zelezo).pipe([[-0.7, 0.1, s * 0.4], [0.05, 1.3, s * 0.36], [0.66, 0.1, s * 0.4]], 0.08, 6); m.mat(M.plech).box(0, 0.1, s * 0.46, 1.1, 0.44, 0.05, { tx: 0.6, b: 0.015 }); }); m.mat(M.kost).cyl(0.05, 1.3, -0.48, 0.1, 0.96, { axis: 'z', seg: 9 });
    m.mat(M.retez).cyl(-0.52, 0.34, -0.3, 0.14, 0.6, { axis: 'z', seg: 10 }); m.fine(() => chain(m, [-0.52, 0.44, 0], [-0.9, 0.9, 0], 0.05, 0.06, 6)); m.pop();
  });
  // The arm throws when it fires
  k.whip(0, 0.05, 0.14, 0, 1.35, m => {
    m.push().pitch(-0.5); m.mat(M.zelezo).box(-0.5, -0.07, 0, 1.9, 0.14, 0.17, { b: 0.02 }); m.mat(M.concreteDark).box(0.52, -0.42, 0, 0.44, 0.5, 0.5, { b: 0.04 }); m.mat(M.plechS).cyl(-1.42, -0.02, 0, 0.3, 0.16, { r2: 0.38, seg: 12, open: true }); m.fine(() => car(m, -1.42, 0.06, 0, 0.6, 0.46, M.plech, 0.1)); m.pop();
  }, 1);
};

BUILD.soudnyden = k => {
  k.body(m => {
    heap(m, 1.9, 23, 14);
    m.mat(M.zelezo).cyl(0, -0.05, 0, 1.86, 0.34, { seg: 20 }); m.mat(M.plechS).cyl(0, 0.28, 0, 1.5, 0.3, { seg: 18 }); m.mat(M.duchS).cyl(0, 0.56, 0, 1.24, 0.05, { seg: 18, b: 0 }); m.mat(M.zelezo).cyl(0, 0.56, 0, 0.8, 0.3, { seg: 14 });
    // Six bony fingers hold the horn
    m.ring(6, i => { m.mat(M.kost).limb([[1.66, 0.1, 0], [1.72, 1.3, 0], [1.2, 2.3, 0], [0.86, 2.7, 0]], [0.2, 0.16, 0.1, 0.02], { seg: 7 }); if (i % 2) post(m, 1.62, 0.44, 0.9, 0.2); });
    chain(m, [1.2, 2.2, 0], [-0.6, 2.2, 1.04], 0.4, 0.12, 12); chain(m, [-0.6, 2.2, 1.04], [-0.6, 2.2, -1.04], 0.4, 0.12, 12); chain(m, [-0.6, 2.2, -1.04], [1.2, 2.2, 0], 0.4, 0.12, 12);
    for (let i = 0; i < 4; i++) drum(m, cos(i * 1.57 + 0.5) * 1.5, 0.28, sin(i * 1.57 + 0.5) * 1.5, 0.17, 0.44, i % 2 ? M.hazard : M.plech);
  });
  // The horn: rises as it gathers strength
  k.pump(0, 1.0, 0, -0.62, m => {
    m.mat(M.brass).push().pitch(pi / 2).loft([[-0.3, 0, 0.16, 0.16], [0.3, 0, 0.18, 0.18], [1.1, 0, 0.26, 0.26], [1.9, 0, 0.46, 0.46], [2.5, 0, 0.84, 0.84], [2.8, 0, 1.24, 1.24], [2.86, 0, 1.26, 1.26], [2.7, 0, 1.06, 1.06], [2.2, 0, 0.56, 0.56]], { seg: 20, ridge: 0.012 }).pop(); m.mat(M.duch).cyl(0, 2.2, 0, 0.54, 0.05, { seg: 16, b: 0 });
    m.fine(() => { m.mat(M.zelezo); for (const [y, r] of [[0.5, 0.22], [1.2, 0.3], [1.8, 0.45]]) m.tor(0, y, 0, r, 0.045, { seg: 16 }); });
  });
};
