// Machines of the Rust: riveted out of whatever lay about, no two sides alike, with cold green light where an engine used to be.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, PK, PROPS } from './kit.js';

const pi = Math.PI, sin = Math.sin, cos = Math.cos;
type V3 = [number, number, number];

/* ───────────── Scrap to build from ───────────── */

/** Two lights that look at you. */
export const eyes = (m: Mesh, x: number, y: number, z: number, r = 0.05): void => { m.mat(M.duch).both(s => m.cyl(x, y, s * z, r, 0.035, { axis: 'x', seg: 8, b: 0 })); };
/** A tyre lying (`y`) or standing on its tread. */
export const tyre = (m: Mesh, x: number, y: number, z: number, r: number, w: number, axis: 'x' | 'y' | 'z' = 'y'): Mesh => { m.mat(M.rubber).cyl(x, y, z, r, w, { axis, seg: 12, b: r * 0.18 }); return m.fine(() => { m.mat(M.zelezo).cyl(axis === 'x' ? x - 0.008 : x, axis === 'y' ? y + 0.01 : y, axis === 'z' ? z - 0.008 : z, r * 0.52, w + (axis === 'y' ? 0.005 : 0.016), { axis, seg: 8, b: 0 }); }); };
/** Oil drum with its two rings. */
export const drum = (m: Mesh, x: number, y: number, z: number, r: number, h: number, mat: Mat = M.plechS, axis: 'x' | 'y' | 'z' = 'y'): Mesh => {
  m.mat(mat).cyl(x, y, z, r, h, { axis, seg: 12 });
  return m.fine(() => { m.mat(M.zelezo); for (const f of [0.3, 0.66]) m.cyl(axis === 'x' ? x + h * f : x, axis === 'y' ? y + h * f : y, axis === 'z' ? z + h * f : z, r * 1.05, h * 0.045, { axis, seg: 12, b: 0 }); });
};
/** Spike pointing along a direction given by yaw and pitch. */
export const spike = (m: Mesh, x: number, y: number, z: number, l: number, r: number, yaw = 0, up = 0, mat: Mat = M.kost): Mesh => m.push().move(x, y, z).yaw(yaw).pitch(up).mat(mat).cyl(0, 0, 0, r, l, { axis: 'x', r2: 0.004, seg: 6, b: 0 }).pop();
/** Chain that sags between two points. */
export const chain = (m: Mesh, a: V3, b: V3, sag = 0.1, w = 0.05, n = 7): void => {
  m.fine(() => {
    m.mat(M.retez);
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz);
      m.push().move(p[0], p[1], p[2]).yaw(Math.atan2(dz, dx)).pitch(Math.atan2(dy, Math.hypot(dx, dz))).roll(i % 2 ? pi / 2 : 0).box(l / 2, -w * 0.18, 0, l * 1.25, w * 0.36, w, { b: 0 }).pop();
    }
  });
};
/** Sheet of metal thrown over something: lies at an angle and stands a little off. */
export const patch = (m: Mesh, x: number, y: number, z: number, lx: number, lz: number, mat: Mat, ry = 0, rz = 0, rx = 0, t = 0.035): Mesh => m.mat(mat).box(x, y, z, lx, t, lz, { ry, rz, rx, b: 0.01 });
/** Torn cloth hanging from a bar along Z, facing X. */
export const rag = (m: Mesh, x: number, y: number, z: number, w: number, h: number, seed = 1, lean = 0, mat: Mat = M.hadr): void => {
  const n = 6, q: [number, number][] = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 0; i <= n; i++) q.push([w / 2 - (w * i) / n, -h * (0.62 + 0.38 * Math.abs(sin(seed * 3.7 + i * 2.3)) * (i % 2 ? 1 : 0.62))]);
  m.mat(mat).push().move(x, y, z).pitch(lean).yaw(pi / 2).prism([...q].reverse(), -0.012, 0.012, 0).pop();
};
/** Skull of a machine: brow, two sockets with light, jaw with teeth. `s` is its width. */
export const skull = (m: Mesh, x: number, y: number, z: number, s: number, open = 0.12, tilt = 0): void => {
  m.push().move(x, y, z).pitch(tilt).scale(s);
  m.mat(M.kost).loft([[-0.62, 0.08, 0.24, 0.3], [-0.36, 0.12, 0.42, 0.46], [0.02, 0.1, 0.44, 0.5], [0.3, 0.02, 0.34, 0.42], [0.46, -0.06, 0.18, 0.3]], { under: 0.7, seg: 12, caps: true });
  m.mat(M.kost).box(0.4, 0.06, 0, 0.18, 0.13, 0.94, { b: 0.03, rz: -0.12 });
  m.mat(M.char).both(q => m.cyl(0.36, -0.04, q * 0.22, 0.15, 0.1, { axis: 'x', seg: 8, b: 0 }));
  m.mat(M.duch).both(q => m.cyl(0.4, -0.04, q * 0.22, 0.09, 0.08, { axis: 'x', seg: 8, b: 0 }));
  m.mat(M.kost).box(0.34, -0.36, 0, 0.3, 0.14, 0.54, { b: 0.03 });
  m.push().move(-0.2, -0.32, 0).pitch(-open * 2.2).mat(M.zelezo).box(0.34, -0.2, 0, 0.72, 0.13, 0.6, { b: 0.03, tx: 0.9 });
  m.fine(() => { m.mat(M.kost); for (let i = -2; i <= 2; i++) m.box(0.62, -0.09, i * 0.12, 0.08, 0.12, 0.07, { tx: 0.4, tz: 0.4, b: 0 }); });
  m.pop();
  m.fine(() => { m.mat(M.kost); for (let i = -2; i <= 2; i++) m.box(0.46, -0.46, i * 0.11, 0.08, 0.13, 0.07, { b: 0 }); });
  m.pop();
};
/** Bent exhaust that breathes cold light. */
export const pipeOut = (m: Mesh, x: number, y: number, z: number, h: number, r: number, lean = -0.12): void => { m.mat(M.zelezo).pipe([[x, y, z], [x + lean * 0.3, y + h * 0.7, z], [x + lean, y + h, z]], r); m.fine(() => m.mat(M.duchS).cyl(x + lean, y + h, z, r * 0.7, 0.02, { seg: 7, b: 0 })); };
/** Plough of beams with teeth, in front of a machine. */
const ram = (m: Mesh, x: number, y: number, w: number, n: number, l = 0.22): void => { m.mat(M.zelezo).box(x, y, 0, 0.09, 0.1, w, { b: 0.015 }); for (let i = 0; i < n; i++) spike(m, x + 0.03, y + 0.05, ((i + 0.5) / n - 0.5) * w * 0.94, l * (0.8 + 0.3 * sin(i * 5.1)), 0.035, (i / (n - 1) - 0.5) * 0.3, 0.12); };

/* ───────────── First machines ───────────── */

BUILD.hyena = k => {
  k.body(m => {
    // High shoulders, low hips, a hopper on the back
    m.both(s => { m.tread(-0.12, 0.5, s * 0.36, 0.2, 0.34, 4); m.wheel(-0.42, 0.17, s * 0.3, 0.17, 0.14); });
    m.mat(M.plech).prism([[-0.56, 0.24], [0.44, 0.3], [0.5, 0.52], [0.16, 0.86], [-0.2, 0.74], [-0.58, 0.44]], -0.24, 0.24, 0.03);
    m.mat(M.zelezo).box(-0.34, 0.46, 0, 0.5, 0.26, 0.62, { tx: 1.2, tz: 1.14, b: 0.02 });
    m.fine(() => { m.mat(M.plechS).rock(-0.34, 0.66, 0.1, 0.2, 0.18, 5).rock(-0.2, 0.66, -0.14, 0.16, 0.14, 9); tyre(m, -0.46, 0.7, -0.1, 0.12, 0.07, 'y'); });
    // Mane of spikes
    for (let i = 0; i < 5; i++) spike(m, 0.34 - i * 0.15, 0.72 + sin(i * 0.8) * 0.12, 0, 0.24 - i * 0.02, 0.028, pi, 0.9 + i * 0.1);
    eyes(m, 0.42, 0.62, 0.13, 0.05);
    // Jaws hold the two drums
    m.both(s => m.mat(M.kost).prism([[0.3, 0.22], [0.86, 0.16], [0.9, 0.26], [0.5, 0.5]], s > 0 ? 0.25 : -0.31, s > 0 ? 0.31 : -0.25, 0.01));
    pipeOut(m, -0.5, 0.5, 0.24, 0.34, 0.035);
  });
  for (const [y, v] of [[0.3, 5], [0.12, -5]] as const) k.spin(PK.SpinZ, -1, 0.66 + (y > 0.2 ? 0 : 0.03), y, 0, v, m => {
    m.mat(M.zelezo).cyl(0, 0, -0.24, 0.085, 0.48, { axis: 'z', seg: 9 });
    m.fine(() => { m.mat(M.kost); for (let i = 0; i < 10; i++) { const a = (i % 5) * 1.257 + (i > 4 ? 0.6 : 0); m.push().move(0, 0, (i > 4 ? 0.12 : -0.12)).pitch(a).box(0.1, -0.02, 0, 0.08, 0.05, 0.05, { tx: 0.3, b: 0 }).pop(); } });
  });
};

BUILD.krysa = k => {
  k.body(m => {
    m.both(s => { m.wheel(-0.24, 0.17, s * 0.27, 0.17, 0.15); m.wheel(0.26, 0.12, s * 0.23, 0.12, 0.09); });
    m.mat(M.plech).prism([[-0.4, 0.2], [0.44, 0.12], [0.5, 0.2], [0.14, 0.36], [-0.36, 0.38]], -0.14, 0.14, 0.02);
    m.mat(M.zelezo).both(s => m.pipe([[0.3, 0.2, s * 0.13], [0.04, 0.48, s * 0.15], [-0.3, 0.46, s * 0.15], [-0.42, 0.24, s * 0.14]], 0.02, 5));
    eyes(m, 0.45, 0.22, 0.07, 0.03);
    // A tail of wire
    m.fine(() => m.mat(M.retez).pipe([[-0.4, 0.3, 0], [-0.62, 0.42, 0.05], [-0.8, 0.36, 0.12]], 0.013, 4));
    spike(m, 0.46, 0.16, 0.08, 0.14, 0.02, 0.2); spike(m, 0.46, 0.16, -0.08, 0.14, 0.02, -0.2);
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.05, 0, 0.06, 0.07, { seg: 8 }); m.mat(M.zelezo).both(s => m.cyl(0, 0.04, s * 0.035, 0.022, 0.3, { axis: 'x', seg: 6, b: 0 })); m.mat(M.plechS).box(-0.02, 0, 0, 0.13, 0.1, 0.14, { b: 0.01 }); });
};

BUILD.plechac = k => {
  k.body(m => {
    // One side on a track, the other on wheels; the skirts are doors of dead cars
    m.tread(-0.66, 0.66, 0.42, 0.22, 0.34, 5);
    for (const [x, r] of [[-0.46, 0.2], [0.0, 0.17], [0.46, 0.2]]) m.wheel(x, r, -0.42, r, 0.19);
    m.mat(M.plech).prism([[-0.64, 0.18], [0.52, 0.16], [0.7, 0.3], [0.42, 0.5], [-0.6, 0.52]], -0.32, 0.32, 0.03);
    m.mat(M.plechS).box(0.12, 0.26, 0.545, 0.62, 0.26, 0.03, { rz: 0.05, b: 0.01 }).box(-0.42, 0.3, 0.55, 0.4, 0.22, 0.03, { rz: -0.08, b: 0.01 });
    m.mat(M.plech).box(-0.1, 0.3, -0.54, 0.74, 0.24, 0.03, { rz: -0.04, b: 0.01 });
    m.fine(() => { patch(m, -0.3, 0.52, 0.06, 0.36, 0.42, M.plechS, 0.3, 0.02); patch(m, 0.2, 0.5, -0.12, 0.3, 0.3, M.zelezo, -0.2, -0.2); });
    ram(m, 0.7, 0.22, 0.72, 4, 0.2);
    eyes(m, 0.6, 0.38, 0.2, 0.04);
    pipeOut(m, -0.6, 0.46, -0.22, 0.42, 0.045); pipeOut(m, -0.56, 0.46, -0.1, 0.34, 0.04);
  });
  k.turret(0, m => {
    m.mat(M.retez).cyl(0, -0.1, 0, 0.26, 0.09, { seg: 12 });
    // An oil drum with a hole for the gun
    drum(m, -0.34, 0.11, 0, 0.2, 0.6, M.plech, 'x');
    m.mat(M.zelezo).box(0.26, 0.02, 0, 0.1, 0.2, 0.22, { b: 0.02 });
    m.fine(() => { m.mat(M.plechS).box(-0.1, 0.28, 0.02, 0.24, 0.04, 0.24, { ry: 0.3, b: 0.01 }); chain(m, [-0.3, 0.2, 0.2], [0.24, 0.16, 0.16], 0.1, 0.04, 6); });
  });
  k.gun(0, 0.16, m => { m.mat(M.zelezo).cyl(0.28, 0.12, 0, 0.055, 0.6, { axis: 'x', seg: 9 }).cyl(0.76, 0.12, 0, 0.08, 0.12, { axis: 'x', seg: 9 }); m.fine(() => m.mat(M.kost).cyl(0.44, 0.12, 0, 0.066, 0.05, { axis: 'x', seg: 9, b: 0 })); });
};

BUILD.hrebik = k => {
  k.body(m => {
    m.both(s => { m.wheel(0.4, 0.17, s * 0.32, 0.17, 0.13); m.wheel(-0.16, 0.18, s * 0.33, 0.18, 0.16); m.wheel(-0.46, 0.18, s * 0.33, 0.18, 0.16); });
    m.mat(M.zelezo).box(0, 0.18, 0, 1.16, 0.12, 0.48);
    // Cab of a lorry without a door
    m.mat(M.plech).prism([[0.14, 0.28], [0.6, 0.28], [0.62, 0.46], [0.48, 0.74], [0.14, 0.74]], -0.28, 0.28, 0.03);
    m.mat(M.char).box(0.4, 0.4, 0.27, 0.22, 0.26, 0.05, { b: 0 });
    m.mat(M.duchS).box(0.555, 0.5, 0, 0.03, 0.14, 0.4, { rz: 0.45, b: 0 });
    eyes(m, 0.6, 0.36, 0.2, 0.035);
    m.mat(M.plechS).box(-0.26, 0.3, 0, 0.66, 0.1, 0.62, { b: 0.015, rx: 0.03 });
    m.both(s => m.mat(M.plech).box(-0.28, 0.38, s * 0.3, 0.6, 0.14, 0.03, { b: 0.01 }));
    m.fine(() => { m.mat(M.brass).box(-0.5, 0.4, 0.1, 0.16, 0.16, 0.22, { b: 0.01 }); });
    pipeOut(m, 0.12, 0.7, -0.24, 0.3, 0.032, -0.05);
  });
  k.turret(0, m => {
    // An organ of pipes
    m.mat(M.retez).cyl(0, -0.3, 0, 0.17, 0.24, { seg: 10 });
    m.mat(M.plech).both(s => m.box(0, -0.12, s * 0.24, 0.34, 0.3, 0.035, { tx: 0.7, b: 0.01 }));
    m.push().pitch(0.36);
    m.mat(M.zelezo); for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) m.cyl(-0.24, -0.02 + j * 0.11, i * 0.085, 0.035, 0.86 - Math.abs(i) * 0.09 - j * 0.08, { axis: 'x', seg: 6, b: 0 });
    m.fine(() => { m.mat(M.kost).box(0.06, -0.06, 0, 0.05, 0.24, 0.48, { b: 0.01 }).box(0.36, -0.05, 0, 0.04, 0.2, 0.44, { b: 0.01 }); });
    m.pop();
  });
};

BUILD.pohrebak = k => {
  k.body(m => {
    m.both(s => { m.wheel(0.48, 0.18, s * 0.36, 0.18, 0.13); m.wheel(-0.44, 0.19, s * 0.37, 0.19, 0.14); m.mat(M.zelezo).prism([[0.24, 0.3], [0.7, 0.24], [0.68, 0.36], [0.44, 0.42]], s > 0 ? 0.3 : -0.42, s > 0 ? 0.42 : -0.3, 0.01); });
    // Long black car: bonnet, tall body with windows, curtains of rust
    m.mat(M.char).box(0, 0.16, 0, 1.4, 0.12, 0.56, { b: 0.02 });
    m.mat(M.plech).prism([[0.24, 0.26], [0.74, 0.26], [0.78, 0.4], [0.66, 0.5], [0.24, 0.54]], -0.24, 0.24, 0.03);
    m.mat(M.zelezo).prism([[-0.72, 0.26], [0.26, 0.26], [0.32, 0.56], [0.14, 0.86], [-0.68, 0.86], [-0.76, 0.6]], -0.31, 0.31, 0.03);
    m.mat(M.plech).box(-0.28, 0.86, 0, 0.94, 0.05, 0.7, { b: 0.02 });
    // What lies inside shines through the glass
    m.both(s => { m.mat(M.duch).box(-0.42, 0.52, s * 0.305, 0.34, 0.2, 0.02, { b: 0 }).box(0.0, 0.52, s * 0.305, 0.26, 0.2, 0.02, { b: 0 }); m.fine(() => { m.mat(M.zelezo); for (const x of [-0.42, 0.0]) m.box(x, 0.52, s * 0.312, 0.03, 0.2, 0.02, { b: 0 }).box(x, 0.61, s * 0.312, 0.3, 0.025, 0.02, { b: 0 }); }); });
    m.mat(M.duchS).box(0.245, 0.6, 0, 0.03, 0.16, 0.44, { rz: 0.55, b: 0 });
    eyes(m, 0.76, 0.37, 0.16, 0.05);
    // Four little urns on the roof and a rail of chain
    m.both(s => { for (const x of [-0.7, 0.12]) m.mat(M.kost).cyl(x, 0.9, s * 0.29, 0.05, 0.13, { r2: 0.02, seg: 7 }); chain(m, [-0.7, 0.98, s * 0.29], [0.12, 0.98, s * 0.29], 0.07, 0.035, 8); });
  });
  // Lantern on a bent pole
  k.whip(0, -0.2, 0.9, 0, 0, m => {
    m.mat(M.retez).pipe([[0, 0, 0], [0.02, 0.42, 0], [0.2, 0.6, 0], [0.36, 0.56, 0]], 0.022, 5);
    m.mat(M.duch).cyl(0.36, 0.36, 0, 0.065, 0.13, { seg: 8 });
    m.mat(M.zelezo).cyl(0.36, 0.49, 0, 0.085, 0.05, { r2: 0.02, seg: 8 }).cyl(0.36, 0.33, 0, 0.08, 0.03, { seg: 8 });
  });
};

BUILD.tahac = k => {
  k.body(m => {
    m.both(s => { m.wheel(0.62, 0.2, s * 0.4, 0.2, 0.15); for (const x of [-0.2, -0.6]) m.wheel(x, 0.2, s * 0.4, 0.2, 0.22); });
    m.mat(M.zelezo).box(-0.08, 0.24, 0, 1.6, 0.12, 0.5, { b: 0.02 });
    // Snub cab with a grille like teeth
    m.mat(M.plech).prism([[0.36, 0.34], [0.86, 0.34], [0.88, 0.64], [0.72, 0.98], [0.36, 0.98]], -0.36, 0.36, 0.035);
    m.mat(M.duchS).box(0.8, 0.68, 0, 0.03, 0.2, 0.54, { rz: 0.45, b: 0 });
    m.mat(M.char).box(0.88, 0.4, 0, 0.03, 0.2, 0.44, { b: 0 }); m.fine(() => { m.mat(M.kost); for (let i = -3; i <= 3; i++) m.box(0.895, 0.41, i * 0.066, 0.03, 0.18, 0.03, { b: 0 }); });
    eyes(m, 0.88, 0.5, 0.29, 0.05);
    // Bed for the load
    m.mat(M.plechS).box(-0.32, 0.36, 0, 1.06, 0.07, 0.94, { b: 0.015 });
    m.both(s => m.mat(M.hazard).box(-0.32, 0.43, s * 0.45, 1.06, 0.05, 0.04, { b: 0 }));
    pipeOut(m, 0.34, 0.9, 0.3, 0.42, 0.045, -0.06); pipeOut(m, 0.34, 0.9, -0.3, 0.36, 0.045, -0.06);
    chain(m, [-0.8, 0.44, 0.42], [-0.8, 0.44, -0.42], 0.12, 0.05, 7);
  });
};

/* ───────────── Main machines of the directions ───────────── */

BUILD.kostlivec = k => {
  k.body(m => {
    // Hips, a spine of cogs and an open rib cage with light in it
    m.mat(M.zelezo).box(0, 0.62, 0, 0.26, 0.16, 0.46, { b: 0.03 });
    m.mat(M.kost); for (let i = 0; i < 4; i++) m.cyl(-0.08 + i * 0.012, 0.76 + i * 0.13, 0, 0.075, 0.09, { seg: 7 });
    m.mat(M.duch).blob(0.03, 1.08, 0, 0.1, 0.16, 0.12, 8);
    m.both(s => { m.mat(M.kost); for (let i = 0; i < 3; i++) { const y = 0.96 + i * 0.14, w = 0.24 + i * 0.03; m.limb([[-0.08, y, s * 0.05], [-0.04, y + 0.02, s * w], [0.13, y - 0.03, s * w * 0.92], [0.2, y - 0.06, s * 0.08]], [0.034, 0.03, 0.026, 0.018], { seg: 5 }); } });
    m.mat(M.plech).both(s => m.box(-0.04, 1.34, s * 0.3, 0.3, 0.09, 0.26, { rx: s * -0.24, b: 0.02 }));
    rag(m, -0.18, 1.34, 0, 0.44, 0.56, 3, 0.1);
  });
  k.turret(0, m => {
    skull(m, 0.04, 0.42, 0, 0.36, 0.1, -0.06);
    m.both(s => { m.mat(M.kost).limb([[-0.1, 0.16, s * 0.3], [-0.06, -0.06, s * 0.42], [0.16, -0.02, s * 0.36]], [0.05, 0.04, 0.045], { seg: 6, caps: true }); m.mat(M.zelezo).box(0.16, -0.08, s * 0.33, 0.3, 0.13, 0.13, { b: 0.015 }); });
  });
  k.gun(0, 0.14, m => m.both(s => m.mat(M.retez).cyl(0.26, 0.0, s * 0.33, 0.034, 0.46, { axis: 'x', seg: 7 })));
  for (const s of [1, -1]) k.leg({ hx: 0, hy: 0.64, hz: s * 0.2, fx: 0.02, fz: s * 0.26, l1: 0.42, l2: 0.42, ph: s > 0 ? 0 : 1 },
    m => { m.mat(M.kost).limb([[0, 0, 0], [0.2, 0.02, 0], [0.42, 0, 0]], [0.06, 0.036, 0.055], { seg: 6, caps: true }); m.fine(() => m.mat(M.retez).cyl(0.42, 0, -0.06, 0.06, 0.12, { axis: 'z', seg: 7 })); },
    m => { m.mat(M.kost).limb([[0, 0, 0], [0.2, -0.02, 0], [0.4, 0, 0]], [0.05, 0.034, 0.045], { seg: 6, caps: true }); m.mat(M.zelezo).box(0.4, -0.05, 0.02, 0.06, 0.24, 0.16, { b: 0.015 }); });
};

BUILD.rezavec = k => {
  k.body(m => {
    m.both(s => m.tread(-0.72, 0.62, s * 0.44, 0.24, 0.36, 5));
    m.mat(M.plech).prism([[-0.68, 0.22], [0.56, 0.2], [0.74, 0.34], [0.5, 0.56], [-0.66, 0.54]], -0.34, 0.34, 0.035);
    // Leaking boiler on the back, held by straps
    drum(m, -0.66, 0.76, 0, 0.27, 0.78, M.zelezo, 'x');
    m.mat(M.kost).cyl(-0.54, 0.76, 0, 0.29, 0.06, { axis: 'x', seg: 14 }).cyl(-0.08, 0.76, 0, 0.29, 0.06, { axis: 'x', seg: 14 });
    m.mat(M.duch).box(-0.3, 1.0, 0, 0.26, 0.05, 0.1, { b: 0 });
    m.fine(() => { m.both(s => m.mat(M.copper).pipe([[-0.6, 0.72, s * 0.22], [-0.2, 0.56, s * 0.38], [0.1, 0.66, s * 0.16]], 0.035, 6)); m.mat(M.brass).cyl(-0.3, 0.98, 0.16, 0.05, 0.1, { seg: 7 }); });
    eyes(m, 0.64, 0.42, 0.2, 0.045);
    ram(m, 0.74, 0.24, 0.6, 3, 0.18);
    pipeOut(m, -0.7, 0.5, 0.36, 0.5, 0.045);
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.14, 0, 0.22, 0.1, { seg: 11 }); m.mat(M.plech).box(-0.02, -0.06, 0, 0.36, 0.22, 0.34, { tx: 0.7, tz: 0.8, b: 0.025 }); m.mat(M.copper).cyl(0.1, 0.05, 0, 0.055, 0.46, { axis: 'x', seg: 8 }); m.mat(M.zelezo).cyl(0.5, 0.05, 0, 0.06, 0.2, { axis: 'x', r2: 0.13, seg: 9, b: 0 }); m.mat(M.duchS).cyl(0.68, 0.05, 0, 0.09, 0.02, { axis: 'x', seg: 8, b: 0 }); });
};

BUILD.retezak = k => {
  k.body(m => {
    // A chopper that nobody should have survived
    m.both(s => m.wheel(-0.46, 0.25, s * 0.34, 0.25, 0.24));
    m.wheel(0.34, 0.17, 0, 0.17, 0.2);
    m.mat(M.plech).prism([[-0.5, 0.3], [0.3, 0.26], [0.42, 0.42], [0.06, 0.62], [-0.46, 0.68]], -0.18, 0.18, 0.03);
    m.mat(M.zelezo).box(-0.3, 0.3, 0, 0.42, 0.26, 0.5, { b: 0.02 });
    m.both(s => { m.mat(M.kost).limb([[-0.5, 0.62, s * 0.18], [-0.72, 0.9, s * 0.24], [-0.66, 1.14, s * 0.26]], [0.05, 0.04, 0.006], { seg: 6 }); m.mat(M.retez).pipe([[0.0, 0.5, s * 0.16], [0.3, 0.6, s * 0.3], [0.62, 0.52, s * 0.4]], 0.035, 6); pipeOut(m, -0.52, 0.4, s * 0.2, 0.36, 0.045, -0.3); });
    skull(m, 0.26, 0.62, 0, 0.3, 0.16, -0.1);
  });
  // Flail: a drum with chains and iron balls
  k.spin(PK.SpinZ, -1, 0.66, 0.5, 0, -11, m => {
    m.mat(M.zelezo).cyl(0, 0, -0.4, 0.075, 0.8, { axis: 'z', seg: 8 });
    for (let i = 0; i < 9; i++) { const a = i * 2.51, z = -0.34 + (i % 5) * 0.17; m.push().move(0, 0, z).pitch(a); m.fine(() => { m.mat(M.retez); for (let j = 0; j < 3; j++) m.box(0.11 + j * 0.085, -0.015, 0, 0.09, 0.03, j % 2 ? 0.018 : 0.045, { b: 0 }); }); m.mat(M.kost).blob(0.38, 0, 0, 0.06, 0.06, 0.06, 6); m.pop(); }
  });
};

BUILD.bludicka = k => {
  k.body(m => {
    // A broken lamp somebody forgot to put out
    m.mat(M.duch).blob(0.02, 0.02, 0, 0.13, 0.17, 0.13, 9);
    m.mat(M.zelezo).cyl(0, 0.18, 0, 0.19, 0.09, { r2: 0.05, seg: 8 }).cyl(0, -0.2, 0, 0.14, 0.05, { seg: 8 });
    m.ring(4, () => m.mat(M.retez).limb([[0.12, -0.18, 0], [0.19, 0, 0], [0.16, 0.19, 0]], [0.016, 0.014, 0.014], { seg: 4 }));
    m.mat(M.retez).tor(0, 0.34, 0, 0.055, 0.014, { seg: 10 });
  });
  // Rags behind it
  for (const [z, l, r] of [[0, 0.62, 3.1], [0.14, 0.46, 3.7], [-0.14, 0.5, 4.1]] as const) k.flap(-0.1, 0.08, z, z >= 0 ? 0.26 : -0.26, r, m => { m.mat(M.hadr).push().yaw(pi).prism([[0, -0.12], [l * 0.4, -0.1], [l * 0.84, -0.15], [l * 0.7, -0.06], [l, -0.02 + z * 0.1], [l * 0.5, 0.09], [0, 0.05]], -0.01, 0.01, 0).pop(); });
};

BUILD.slatanina = k => {
  k.body(m => {
    m.tread(-0.78, 0.7, 0.52, 0.28, 0.4, 6);
    m.wheel(-0.56, 0.24, -0.5, 0.24, 0.22); m.wheel(-0.02, 0.2, -0.52, 0.2, 0.2); m.wheel(0.5, 0.24, -0.5, 0.24, 0.22);
    m.mat(M.zelezo).prism([[-0.76, 0.22], [0.62, 0.2], [0.8, 0.38], [0.56, 0.62], [-0.72, 0.64]], -0.4, 0.4, 0.035);
    // Everything it has ever eaten hangs on it
    m.mat(M.plech).box(-0.4, 0.62, 0.12, 0.66, 0.3, 0.62, { b: 0.03, ry: 0.12 });
    m.mat(M.plechS).box(0.28, 0.56, -0.26, 0.52, 0.22, 0.36, { b: 0.02, ry: -0.2 });
    m.mat(M.plech).box(0.1, 0.3, 0.7, 0.9, 0.34, 0.04, { rz: 0.06, b: 0.01 }); m.mat(M.plechS).box(-0.3, 0.32, -0.66, 0.8, 0.32, 0.04, { rz: -0.07, b: 0.01 });
    tyre(m, -0.62, 0.64, -0.28, 0.2, 0.12); tyre(m, -0.58, 0.76, -0.24, 0.17, 0.1);
    drum(m, -0.3, 0.92, 0.22, 0.13, 0.36, M.plechS);
    m.fine(() => { m.mat(M.brass).cyl(0.5, 0.62, 0.24, 0.06, 0.22, { seg: 8 }); chain(m, [0.7, 0.5, 0.36], [-0.7, 0.72, 0.62], 0.18, 0.055, 10); m.mat(M.kost).pipe([[-0.7, 0.6, 0.5], [-0.86, 0.96, 0.52], [-0.7, 1.22, 0.44]], 0.03, 5); });
    ram(m, 0.8, 0.3, 0.86, 4, 0.26);
    eyes(m, 0.72, 0.48, 0.14, 0.055); m.mat(M.duch).cyl(0.7, 0.54, -0.28, 0.035, 0.03, { axis: 'x', seg: 7, b: 0 });
    pipeOut(m, -0.74, 0.6, 0.38, 0.6, 0.05); pipeOut(m, -0.7, 0.6, 0.24, 0.42, 0.04);
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.16, 0, 0.32, 0.12, { seg: 13 }); m.mat(M.plech).prism([[-0.36, -0.06], [0.3, -0.06], [0.36, 0.08], [0.14, 0.3], [-0.34, 0.26]], -0.28, 0.24, 0.03); patch(m, -0.08, 0.28, 0.02, 0.4, 0.3, M.plechS, 0.4, 0.06); m.mat(M.kost).box(0.3, -0.02, 0, 0.1, 0.18, 0.26, { b: 0.02 }); });
  k.gun(0, 0.18, m => { m.mat(M.zelezo).cyl(0.3, 0.07, 0, 0.075, 0.6, { axis: 'x', seg: 9 }); m.mat(M.brass).cyl(0.78, 0.07, 0, 0.1, 0.16, { axis: 'x', seg: 9 }); m.fine(() => m.mat(M.retez).cyl(0.3, 0.2, 0.05, 0.03, 0.4, { axis: 'x', seg: 6 })); });
  k.turret(1, m => { m.mat(M.plechS).box(0, -0.06, 0, 0.18, 0.16, 0.16, { b: 0.01 }); m.mat(M.retez).both(s => m.cyl(0.06, 0.02, s * 0.03, 0.02, 0.32, { axis: 'x', seg: 5, b: 0 })); });
};

/* ───────────── Machines of the first step ───────────── */

BUILD.harpuna = k => {
  k.body(m => {
    m.both(s => m.tread(-0.8, 0.74, s * 0.48, 0.26, 0.36, 6));
    m.mat(M.plech).prism([[-0.76, 0.22], [0.66, 0.2], [0.84, 0.32], [0.62, 0.48], [-0.72, 0.54]], -0.36, 0.36, 0.035);
    // Winch with the chain at the back
    m.both(s => m.mat(M.kost).prism([[-0.74, 0.5], [-0.3, 0.5], [-0.42, 0.86], [-0.62, 0.86]], s > 0 ? 0.24 : -0.29, s > 0 ? 0.29 : -0.24, 0.01));
    m.fine(() => { m.mat(M.plechS).box(0.44, 0.44, 0.22, 0.26, 0.12, 0.2, { b: 0.01, ry: 0.2 }); });
    eyes(m, 0.78, 0.38, 0.24, 0.045);
    pipeOut(m, -0.78, 0.44, 0.34, 0.4, 0.045);
  });
  k.spin(PK.SpinZ, -1, -0.52, 0.72, 0, 0.8, m => { m.mat(M.retez).cyl(0, 0, -0.22, 0.17, 0.44, { axis: 'z', seg: 12 }); m.fine(() => { for (let i = 0; i < 5; i++) m.mat(M.zelezo).push().move(0, 0, -0.17 + i * 0.085).roll(pi / 2).tor(0, 0, 0, 0.175, 0.022, { seg: 14 }).pop(); }); });
  k.turret(0, m => {
    m.mat(M.retez).cyl(0, -0.26, 0, 0.26, 0.2, { seg: 12 });
    // Crossbow of leaf springs
    m.mat(M.zelezo).box(0.12, -0.06, 0, 1.0, 0.13, 0.16, { b: 0.02 });
    m.both(s => { m.mat(M.kost).limb([[0.5, 0.0, 0], [0.42, 0.0, s * 0.3], [0.2, 0.0, s * 0.58], [-0.02, 0.0, s * 0.68]], [0.06, 0.05, 0.036, 0.016], { seg: 6 }); m.fine(() => m.mat(M.retez).pipe([[-0.02, 0, s * 0.68], [-0.28, 0.04, 0]], 0.012, 4)); });
    m.mat(M.plech).both(s => m.box(-0.1, -0.1, s * 0.2, 0.5, 0.3, 0.04, { tx: 0.6, b: 0.01 }));
  });
  k.gun(0, 0.42, m => {
    m.mat(M.kost).cyl(-0.26, 0.06, 0, 0.032, 1.22, { axis: 'x', seg: 7, b: 0 });
    m.push().move(0.94, 0.06, 0).mat(M.zelezo).cyl(0, 0, 0, 0.09, 0.3, { axis: 'x', r2: 0.006, seg: 6, b: 0 }); m.both(s => m.pipe([[0.06, 0, s * 0.05], [-0.12, 0, s * 0.18]], 0.022, 5)); m.pipe([[0.06, 0.05, 0], [-0.12, 0.17, 0]], 0.022, 5); m.pop();
  });
};

BUILD.dymak = k => {
  k.body(m => {
    m.both(s => { m.wheel(0.5, 0.2, s * 0.42, 0.2, 0.17); m.wheel(-0.46, 0.28, s * 0.44, 0.28, 0.2); });
    m.mat(M.zelezo).box(0, 0.24, 0, 1.36, 0.16, 0.62, { b: 0.02 });
    // Stove with a grate
    m.mat(M.plech).box(-0.4, 0.38, 0, 0.6, 0.44, 0.7, { b: 0.04, tx: 0.94 });
    m.mat(M.duch).box(-0.71, 0.46, 0, 0.02, 0.22, 0.4, { b: 0 }); m.fine(() => { m.mat(M.char); for (let i = -2; i <= 2; i++) m.box(-0.722, 0.45, i * 0.085, 0.02, 0.25, 0.025, { b: 0 }); });
    m.mat(M.plechS).prism([[0.16, 0.38], [0.66, 0.38], [0.68, 0.52], [0.5, 0.74], [0.16, 0.74]], -0.27, 0.27, 0.03);
    eyes(m, 0.65, 0.46, 0.18, 0.04);
    m.both(s => drum(m, 0.02, 0.4, s * 0.4, 0.09, 0.26, M.hazard));
    m.fine(() => m.mat(M.copper).pipe([[-0.6, 0.8, 0.2], [-0.6, 1.0, 0.3], [-0.3, 1.02, 0.3]], 0.04, 6));
  });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.3, 0, 0.28, 0.16, { seg: 12 }); m.both(s => m.mat(M.kost).box(0, -0.18, s * 0.26, 0.26, 0.34, 0.05, { tx: 0.6, b: 0.01 })); });
  k.gun(0, 0.24, m => {
    // A factory chimney for a barrel
    m.push().pitch(0.86); m.mat(M.zelezo).cyl(-0.34, 0, 0, 0.17, 0.96, { axis: 'x', r2: 0.21, seg: 13 });
    m.mat(M.kost).cyl(0.56, 0, 0, 0.245, 0.09, { axis: 'x', seg: 13 }).cyl(0.06, 0, 0, 0.205, 0.05, { axis: 'x', seg: 13, b: 0 }); m.mat(M.plech).cyl(0.22, 0, 0, 0.212, 0.16, { axis: 'x', seg: 13, b: 0 });
    m.mat(M.duchS).cyl(0.63, 0, 0, 0.17, 0.03, { axis: 'x', seg: 10, b: 0 }); m.pop();
  });
};

BUILD.strasak = k => {
  k.body(m => {
    m.both(s => m.tread(-0.52, 0.52, s * 0.36, 0.2, 0.3, 4));
    m.mat(M.plech).prism([[-0.5, 0.2], [0.5, 0.2], [0.56, 0.32], [0.3, 0.48], [-0.46, 0.5]], -0.28, 0.28, 0.03);
    drum(m, -0.2, 0.46, 0, 0.18, 0.3, M.plechS);
    m.fine(() => { chain(m, [0.4, 0.4, 0.26], [-0.44, 0.44, 0.28], 0.12, 0.045, 7); m.mat(M.copper).box(0.22, 0.46, 0, 0.18, 0.12, 0.26, { b: 0.01 }); });
  });
  // Sways on its pole
  k.whip(0, -0.2, 0.72, 0, 0, m => {
    m.mat(M.retez).cyl(0, 0, 0, 0.045, 0.98, { seg: 7 });
    m.mat(M.zelezo).push().move(0, 0.72, 0).roll(0.06).box(0, 0, 0, 0.07, 0.07, 1.36, { b: 0.01 }).pop();
    m.both(s => { rag(m, 0.03, 0.72 + s * -0.02, s * 0.45, 0.42, 0.46, s + 4); m.fine(() => { for (let i = -1; i <= 1; i++) spike(m, 0.0, 0.72, s * 0.7, 0.2, 0.016, s * (pi / 2) + i * 0.35, -0.2, M.kost); }); });
    m.mat(M.plech).box(0, 0.36, 0, 0.26, 0.4, 0.42, { tx: 1.1, tz: 1.3, b: 0.03 });
    skull(m, 0.03, 1.08, 0, 0.42, 0.3, -0.05);
    // A bucket for a hat
    m.mat(M.plechS).push().move(-0.03, 1.24, 0).pitch(0.14).roll(0.12).cyl(0, 0, 0, 0.2, 0.26, { r2: 0.14, seg: 11 }).cyl(0, -0.01, 0, 0.27, 0.035, { seg: 12 }).pop();
  });
};

BUILD.pila = k => {
  k.body(m => {
    m.both(s => m.tread(-0.82, 0.5, s * 0.46, 0.28, 0.4, 5));
    m.mat(M.plech).prism([[-0.8, 0.26], [0.42, 0.24], [0.58, 0.4], [0.3, 0.84], [-0.44, 0.94], [-0.8, 0.62]], -0.36, 0.36, 0.04);
    m.mat(M.duchS).box(0.38, 0.66, 0, 0.03, 0.09, 0.48, { rz: 0.55, b: 0 });
    m.both(s => { m.mat(M.zelezo).prism([[0.0, 0.42], [0.86, 0.5], [0.92, 0.66], [0.8, 0.72], [0.0, 0.66]], s > 0 ? 0.12 : -0.2, s > 0 ? 0.2 : -0.12, 0.015); m.fine(() => m.mat(M.kost).cyl(0.8, 0.6, s > 0 ? 0.2 : -0.25, 0.08, 0.05, { axis: 'z', seg: 9 })); });
    patch(m, -0.3, 0.92, 0.1, 0.44, 0.4, M.plechS, 0.24, 0.06); m.fine(() => patch(m, -0.6, 0.76, -0.16, 0.3, 0.34, M.zelezo, -0.3, 0.7));
    eyes(m, 0.5, 0.44, 0.3, 0.045);
    pipeOut(m, -0.76, 0.6, 0.26, 0.62, 0.055); pipeOut(m, -0.76, 0.6, -0.26, 0.54, 0.055);
  });
  k.spin(PK.SpinZ, -1, 0.82, 0.62, 0, -16, m => {
    m.mat(M.light).cyl(0, 0, -0.02, 0.52, 0.04, { axis: 'z', seg: 24, b: 0 });
    m.mat(M.zelezo).cyl(0, 0, -0.045, 0.2, 0.09, { axis: 'z', seg: 12 });
    m.mat(M.kost); for (let i = 0; i < 14; i++) m.push().pitch((i / 14) * pi * 2).move(0.5, 0, 0).prism([[0, -0.09], [0.14, -0.03], [0, 0.06]], -0.022, 0.022, 0).pop();
    m.fine(() => { m.mat(M.char); for (let i = 0; i < 4; i++) m.push().pitch(i * 1.571).box(0.33, -0.05, 0, 0.12, 0.1, 0.05, { b: 0 }).pop(); });
  });
};

BUILD.lucerna = k => {
  k.body(m => {
    // Lantern as big as a man, slung under a patched drum
    drum(m, -0.42, 0.62, 0, 0.22, 0.84, M.plech, 'x');
    m.mat(M.kost).cyl(0.4, 0.62, 0, 0.22, 0.2, { axis: 'x', r2: 0.05, seg: 12 }).cyl(-0.6, 0.62, 0, 0.06, 0.2, { axis: 'x', r2: 0.22, seg: 12 });
    m.mat(M.duch).cyl(0, -0.2, 0, 0.18, 0.42, { r2: 0.22, seg: 10 });
    m.mat(M.zelezo).cyl(0, 0.22, 0, 0.32, 0.14, { r2: 0.12, seg: 10 }).cyl(0, -0.27, 0, 0.26, 0.08, { seg: 10 });
    m.ring(5, () => m.mat(M.retez).limb([[0.22, -0.22, 0], [0.29, 0.02, 0], [0.26, 0.24, 0]], [0.022, 0.02, 0.02], { seg: 4 }));
    m.both(s => { m.mat(M.retez).pipe([[-0.24, 0.44, s * 0.14], [0, 0.34, s * 0.06]], 0.018, 4).pipe([[0.24, 0.44, s * 0.14], [0, 0.34, s * 0.06]], 0.018, 4); m.mat(M.zelezo).pipe([[0, 0.64, s * 0.2], [0, 0.78, s * 0.62]], 0.03, 5); });
    rag(m, -0.3, 0.42, 0, 0.36, 0.5, 6, 0.3);
    chain(m, [0, -0.3, 0], [-0.16, -0.86, 0.05], -0.03, 0.045, 7);
  });
  for (const s of [1, -1]) k.spin(PK.SpinY, 0, 0, 0.82, s * 0.62, s * 15, m => { m.mat(M.retez).cyl(0, -0.04, 0, 0.04, 0.08, { seg: 6 }); m.mat(M.plechS); for (let i = 0; i < 3; i++) m.push().yaw((i * pi * 2) / 3).box(0.22, 0, 0, 0.42, 0.018, 0.1, { rx: 0.25, b: 0 }).pop(); });
};

BUILD.dusicka = k => {
  k.body(m => { m.mat(M.duch).push().pitch(0.1).loft([[-0.5, -0.02, 0.01, 0.01], [-0.3, 0.01, 0.035, 0.03], [-0.1, 0.02, 0.08, 0.075], [0.06, 0.01, 0.11, 0.1], [0.17, -0.01, 0.06, 0.06], [0.2, -0.02, 0.01, 0.01]], { seg: 8 }).pop(); m.fine(() => { m.mat(M.char).both(s => m.blob(0.12, 0.04, s * 0.045, 0.02, 0.026, 0.02, 5)); }); });
};

BUILD.vrakoplan = k => {
  k.body(m => {
    // Fuselage of a saloon car, wings of a barn roof
    m.mat(M.plech).prism([[-0.66, -0.1], [0.6, -0.12], [0.72, 0.02], [0.6, 0.12], [0.22, 0.15], [0.06, 0.32], [-0.3, 0.32], [-0.44, 0.14], [-0.68, 0.12]], -0.2, 0.2, 0.025);
    m.mat(M.duchS).box(0.14, 0.17, 0, 0.03, 0.15, 0.32, { rz: 0.75, b: 0 }); m.mat(M.char).both(s => m.box(-0.12, 0.17, s * 0.2, 0.3, 0.11, 0.015, { b: 0 }));
    eyes(m, 0.68, 0.0, 0.13, 0.04);
    m.mat(M.plechS).box(0.02, 0.0, 0.62, 0.42, 0.035, 0.92, { b: 0.01, rx: 0.05, ry: -0.06 }); m.mat(M.plech).box(-0.02, 0.0, -0.6, 0.38, 0.035, 0.88, { b: 0.01, rx: -0.07, ry: 0.1 });
    m.fine(() => { patch(m, 0.02, 0.05, 0.72, 0.26, 0.3, M.zelezo, 0.3, 0, 0.05, 0.02); m.both(s => m.mat(M.retez).pipe([[0.1, 0.3, s * 0.1], [0.05, 0.05, s * 0.8]], 0.012, 4)); });
    m.mat(M.plech).box(-0.68, 0.08, 0, 0.26, 0.4, 0.03, { tx: 0.6, sx: -0.1, b: 0.008 }); m.mat(M.plechS).box(-0.68, 0.1, 0.0, 0.22, 0.03, 0.72, { ry: 0.05, b: 0.008 });
    m.both(s => { m.mat(M.hazard).cyl(-0.12, -0.16, s * 0.34, 0.075, 0.3, { axis: 'x', seg: 8 }); m.mat(M.zelezo).cyl(0.14, 0.0, s * 0.42, 0.09, 0.26, { axis: 'x', seg: 9 }); });
  });
  for (const s of [1, -1]) k.spin(PK.SpinX, 0, 0.44, 0.0, s * 0.42, 24, m => { m.mat(M.retez).cyl(0, 0, 0, 0.035, 0.05, { axis: 'x', seg: 6 }); m.mat(M.kost).box(0.02, -0.26, 0, 0.02, 0.52, 0.07, { b: 0 }); });
};

/* ───────────── Heavy ones ───────────── */

BUILD.umiracek = k => {
  k.body(m => {
    m.both(s => m.tread(-1.05, 1.0, s * 0.62, 0.34, 0.5, 7));
    m.mat(M.plech).prism([[-1.0, 0.32], [0.9, 0.3], [1.12, 0.5], [0.8, 0.86], [-0.94, 0.9]], -0.46, 0.46, 0.05);
    m.both(s => m.mat(M.plechS).box(0.1, 0.42, s * 0.8, 1.3, 0.34, 0.05, { rz: s * 0.03, b: 0.015 }));
    ram(m, 1.1, 0.36, 1.0, 5, 0.3); eyes(m, 0.99, 0.62, 0.3, 0.07);
    // Belfry of rails
    m.mat(M.zelezo).mast(-0.2, 0.86, 0, 0.94, 0.66, 1.5, 3, 0.05);
    m.mat(M.plech).push().move(-0.2, 2.36, 0).yaw(pi / 4).cyl(0, 0, 0, 0.66, 0.1, { seg: 4, b: 0.02 }).cyl(0, 0.1, 0, 0.56, 0.66, { r2: 0.05, seg: 4, b: 0 }).pop();
    m.fine(() => { m.mat(M.duch).cyl(-0.2, 3.06, 0, 0.05, 0.14, { seg: 7 }); spike(m, -0.2, 3.1, 0, 0.36, 0.03, 0, pi / 2); m.both(s => rag(m, -0.62, 2.3, s * 0.2, 0.36, 0.9, 5 + s, 0.05)); });
    pipeOut(m, -0.96, 0.8, 0.34, 0.7, 0.07); pipeOut(m, -0.96, 0.8, -0.34, 0.6, 0.07);
  });
  k.bell(-0.2, 2.24, 0, 0.62, m => {
    m.mat(M.brass).push().scale(1, -1, 1).push().pitch(pi / 2).loft([[0.0, 0, 0.06, 0.06], [0.06, 0, 0.18, 0.18], [0.3, 0, 0.23, 0.23], [0.52, 0, 0.29, 0.29], [0.68, 0, 0.4, 0.4], [0.74, 0, 0.41, 0.41], [0.7, 0, 0.33, 0.33]], { seg: 16 }).pop().pop();
    m.mat(M.duch).blob(0, -0.72, 0, 0.09, 0.12, 0.09, 8); m.mat(M.zelezo).box(0, -0.03, 0, 0.1, 0.1, 0.7, { b: 0.01 });
  });
  for (const i of [0, 1]) { k.turret(i, m => { m.mat(M.plechS).box(-0.04, -0.12, 0, 0.32, 0.26, 0.26, { b: 0.02 }); m.mat(M.retez).cyl(0, -0.2, 0, 0.13, 0.1, { seg: 9 }); }); k.gun(i, 0.08, m => { m.mat(M.zelezo); for (const [y, z] of [[0.03, 0.05], [0.03, -0.05], [-0.05, 0]]) m.cyl(0.08, y, z, 0.026, 0.42, { axis: 'x', seg: 6, b: 0 }); }); }
};

BUILD.drtikol = k => {
  k.body(m => {
    m.both(s => m.tread(-1.15, 0.72, s * 0.66, 0.36, 0.56, 6));
    m.mat(M.plech).prism([[-1.1, 0.36], [0.66, 0.34], [0.84, 0.56], [0.52, 1.12], [-0.98, 1.16]], -0.5, 0.5, 0.05);
    m.both(s => { m.mat(M.zelezo).prism([[-0.3, 0.46], [1.2, 0.44], [1.3, 0.6], [1.16, 0.74], [-0.3, 0.8]], s > 0 ? 0.88 : -1.0, s > 0 ? 1.0 : -0.88, 0.02); m.mat(M.plechS).box(-0.3, 0.6, s * 0.86, 1.1, 0.42, 0.05, { rz: s * -0.03, b: 0.015 }); });
    patch(m, -0.2, 1.14, 0.2, 0.7, 0.5, M.plechS, 0.2, -0.02); m.fine(() => { patch(m, -0.7, 1.16, -0.2, 0.46, 0.5, M.zelezo, -0.3, 0.02); tyre(m, -0.92, 1.16, 0.3, 0.2, 0.12); tyre(m, -0.94, 1.28, 0.26, 0.17, 0.1); });
    m.mat(M.duchS).box(0.64, 0.86, 0, 0.03, 0.1, 0.7, { rz: 0.5, b: 0 });
    pipeOut(m, -1.08, 0.9, 0.42, 0.9, 0.08); pipeOut(m, -1.08, 0.9, 0.24, 0.74, 0.07); pipeOut(m, -1.08, 0.9, -0.42, 0.82, 0.08);
  });
  k.spin(PK.SpinZ, -1, 1.18, 0.56, 0, -3.4, m => {
    m.mat(M.zelezo).cyl(0, 0, -0.86, 0.44, 1.72, { axis: 'z', seg: 16 });
    m.mat(M.kost); for (let i = 0; i < 28; i++) { const a = (i % 7) * 0.898 + Math.floor(i / 7) * 0.45, z = -0.66 + Math.floor(i / 7) * 0.44; m.push().move(0, 0, z).pitch(a).cyl(0.4, 0, 0, 0.07, 0.2, { axis: 'x', r2: 0.012, seg: 5, b: 0 }).pop(); }
  });
  k.turret(1, m => { m.mat(M.retez).cyl(0, -0.3, 0, 0.36, 0.14, { seg: 14 }); m.mat(M.plech).prism([[-0.46, -0.18], [0.36, -0.18], [0.44, 0.02], [0.2, 0.26], [-0.44, 0.24]], -0.34, 0.34, 0.04); m.mat(M.kost).box(0.38, -0.12, 0, 0.12, 0.22, 0.3, { b: 0.02 }); m.fine(() => { patch(m, -0.1, 0.25, 0.04, 0.44, 0.4, M.plechS, 0.36); m.mat(M.brass).cyl(-0.2, 0.28, -0.16, 0.09, 0.08, { seg: 9 }); }); });
  k.gun(1, 0.22, m => { m.mat(M.zelezo).cyl(0.36, 0, 0, 0.085, 0.7, { axis: 'x', seg: 10 }); m.mat(M.kost).cyl(0.92, 0, 0, 0.12, 0.16, { axis: 'x', seg: 10 }); });
};

BUILD.mrakota = k => {
  k.body(m => {
    // Gas bag sewn from tarpaulins and doors
    m.mat(M.plech).loft([[-1.6, 0.16, 0.06, 0.05], [-1.24, 0.2, 0.36, 0.4], [-0.6, 0.24, 0.56, 0.66], [0.2, 0.24, 0.6, 0.72], [0.86, 0.2, 0.48, 0.56], [1.3, 0.14, 0.26, 0.3], [1.5, 0.1, 0.04, 0.05]], { seg: 14, band: [M.plech, M.plechS] });
    m.mat(M.retez); for (const x of [-1.0, -0.2, 0.6]) m.push().move(x, 0.22, 0).pitch(-pi / 2).tor(0, 0, 0, x === -0.2 ? 0.7 : 0.57, 0.022, { seg: 20 }).pop();
    m.fine(() => { m.mat(M.kost); for (let i = 0; i < 9; i++) spike(m, 1.0 - i * 0.26, 0.78 - Math.abs(i - 4) * 0.045, 0, 0.2, 0.03, pi, 1.2); });
    // Gondola with sprinklers
    m.mat(M.zelezo).prism([[-0.7, -0.62], [0.6, -0.62], [0.84, -0.4], [0.7, -0.26], [-0.74, -0.26]], -0.3, 0.3, 0.03);
    m.mat(M.duch).both(s => { for (const x of [-0.42, 0.0, 0.42]) m.box(x, -0.46, s * 0.305, 0.18, 0.1, 0.02, { b: 0 }); });
    m.both(s => { m.mat(M.copper).pipe([[-0.6, -0.66, s * 0.2], [0.5, -0.66, s * 0.2]], 0.045, 6); m.fine(() => { m.mat(M.zelezo); for (let i = 0; i < 5; i++) m.cyl(-0.5 + i * 0.24, -0.82, s * 0.2, 0.07, 0.12, { r2: 0.035, seg: 7, b: 0 }); }); });
    skull(m, 0.86, -0.36, 0, 0.44, 0.2, -0.1);
    m.mat(M.plech).box(-1.36, 0.3, 0, 0.5, 0.62, 0.04, { tx: 0.6, sx: -0.18, b: 0.01 }); m.mat(M.plechS).box(-1.36, 0.16, 0, 0.44, 0.04, 1.3, { tx: 0.7, b: 0.01 });
    m.both(s => rag(m, -0.3, 0.02, s * 0.6, 0.9, 0.7, 7 + s, 0));
  });
  for (const s of [1, -1]) k.spin(PK.SpinX, 0, -1.0, 0.0, s * 0.66, 12, m => { m.mat(M.retez).cyl(-0.05, 0, 0, 0.06, 0.14, { axis: 'x', seg: 7 }); m.mat(M.kost); for (let i = 0; i < 3; i++) m.push().roll((i * pi * 2) / 3).box(0, 0.02, 0, 0.03, 0.34, 0.1, { b: 0 }).pop(); });
  k.turret(1, m => { m.mat(M.zelezo).cyl(0, 0.36, 0, 0.12, 0.14, { seg: 8 }); m.mat(M.retez).both(s => m.cyl(0.04, 0.52, s * 0.04, 0.024, 0.36, { axis: 'x', seg: 5, b: 0 })); });
};

BUILD.vlecnak = k => {
  const wagon = (m: Mesh, l: number): void => {
    m.both(s => { for (const x of [-l * 0.62, 0, l * 0.62]) m.wheel(x, 0.24, s * 0.52, 0.24, 0.2); });
    m.mat(M.zelezo).box(0, 0.3, 0, l * 2, 0.14, 0.9, { b: 0.02 }); m.mat(M.retez).box(l + 0.14, 0.32, 0, 0.36, 0.07, 0.1, { b: 0 });
  };
  k.body(m => {
    // Engine: a locomotive that lost its rails
    m.both(s => { for (const x of [-0.66, -0.08, 0.5]) m.wheel(x, 0.29, s * 0.56, 0.29, 0.2); m.mat(M.retez).box(-0.08, 0.27, s * 0.68, 1.3, 0.06, 0.04, { b: 0 }); });
    m.mat(M.zelezo).box(-0.04, 0.34, 0, 2.0, 0.2, 0.96, { b: 0.03 });
    drum(m, -0.24, 0.84, 0, 0.36, 1.2, M.plech, 'x'); m.mat(M.kost).cyl(0.96, 0.84, 0, 0.36, 0.1, { axis: 'x', r2: 0.3, seg: 14 }); m.mat(M.duch).cyl(1.05, 0.84, 0, 0.15, 0.03, { axis: 'x', seg: 10, b: 0 });
    m.mat(M.plech).box(-0.68, 0.5, 0, 0.72, 0.76, 0.98, { b: 0.04 }); m.mat(M.plechS).box(-0.68, 1.26, 0, 0.86, 0.06, 1.1, { b: 0.02, rx: 0.03 });
    m.mat(M.duchS).both(s => m.box(-0.68, 0.94, s * 0.495, 0.38, 0.2, 0.02, { b: 0 }));
    // Plough
    m.both(s => m.mat(M.zelezo).push().move(1.02, 0.12, s * 0.26).yaw(s * 0.62).box(0, 0, 0, 0.1, 0.52, 0.66, { rz: 0.2, b: 0.02 }).pop()); ram(m, 1.14, 0.22, 0.9, 5, 0.26);
    m.mat(M.zelezo).cyl(0.62, 1.14, 0, 0.1, 0.42, { r2: 0.15, seg: 10 }); m.fine(() => { m.mat(M.duchS).cyl(0.62, 1.55, 0, 0.11, 0.02, { seg: 9, b: 0 }); m.mat(M.brass).cyl(0.3, 1.18, 0, 0.09, 0.16, { seg: 9 }); });
  });
  k.seg(2.05, m => { wagon(m, 0.8); m.both(s => m.mat(s > 0 ? M.plech : M.plechS).box(0, 0.44, s * 0.45, 1.56, 0.5, 0.05, { rx: s * -0.1, b: 0.015 })); m.mat(M.zelezo).box(0, 0.44, 0, 1.4, 0.16, 0.8, { b: 0.02 }); tyre(m, 0.42, 0.6, 0, 0.3, 0.18); tyre(m, 0.42, 0.78, 0, 0.26, 0.16); drum(m, -0.3, 0.6, 0.18, 0.17, 0.46, M.plechS); drum(m, -0.34, 0.6, -0.2, 0.17, 0.42, M.hazard); m.fine(() => chain(m, [0.7, 0.96, 0.46], [-0.7, 0.96, 0.46], 0.16, 0.05, 9)); });
  k.seg(4.0, m => { wagon(m, 0.72); m.mat(M.plech).box(0, 0.44, 0, 1.36, 0.6, 0.92, { b: 0.04, tx: 0.94 }); m.mat(M.zelezo).box(0, 1.04, 0, 0.7, 0.24, 0.6, { b: 0.03 }); m.mat(M.duchS).box(-0.7, 0.62, 0, 0.02, 0.26, 0.5, { b: 0 }); m.both(s => m.mat(M.copper).pipe([[0.4, 1.0, s * 0.3], [0.2, 1.4, s * 0.4], [-0.3, 1.36, s * 0.44]], 0.04, 6)); pipeOut(m, -0.3, 1.2, 0, 0.5, 0.09); });
  k.turret(0, m => { m.mat(M.retez).cyl(0, -0.12, 0, 0.3, 0.12, { seg: 13 }); m.mat(M.plech).prism([[-0.36, 0], [0.28, 0], [0.36, 0.12], [0.14, 0.3], [-0.34, 0.28]], -0.28, 0.28, 0.035); m.fine(() => patch(m, -0.1, 0.29, 0, 0.34, 0.36, M.plechS, 0.3)); });
  k.gun(0, 0.2, m => m.both(s => { m.mat(M.zelezo).cyl(0.28, 0.12, s * 0.12, 0.06, 0.66, { axis: 'x', seg: 9 }); m.mat(M.kost).cyl(0.84, 0.12, s * 0.12, 0.085, 0.14, { axis: 'x', seg: 9 }); }));
  for (const i of [1, 2]) { k.turret(i, m => { m.mat(M.plechS).box(-0.02, 0.1, 0, 0.26, 0.22, 0.22, { b: 0.015 }); m.mat(M.retez).cyl(0, 0.04, 0, 0.1, 0.08, { seg: 8 }); }); k.gun(i, 0.07, m => { m.mat(M.zelezo); for (const z of [-0.04, 0.04]) m.cyl(0.08, 0.2, z, 0.026, 0.42, { axis: 'x', seg: 6, b: 0 }); }); }
};

/* ───────────── What flies and lies about ───────────── */

/** Pile of old machines. */
PROPS.srot = m => {
  m.mat(M.plechS).prism([[-0.62, 0.0], [0.5, 0.02], [0.48, 0.24], [0.1, 0.32], [-0.06, 0.48], [-0.4, 0.46], [-0.6, 0.22]], -0.32, 0.22, 0.02);
  m.mat(M.char).box(-0.2, 0.32, -0.05, 0.36, 0.13, 0.56, { b: 0 });
  m.mat(M.zelezo).box(0.36, 0.1, 0.4, 0.7, 0.05, 0.5, { ry: 0.6, rz: 0.3, b: 0.01 }).box(-0.5, 0.06, 0.46, 0.5, 0.3, 0.05, { ry: 0.9, rz: 0.4, b: 0.01 });
  tyre(m, 0.56, 0, -0.36, 0.22, 0.13); tyre(m, 0.52, 0.12, -0.3, 0.2, 0.12); drum(m, -0.66, 0.12, -0.42, 0.13, 0.4, M.hazard, 'z');
  m.fine(() => { m.mat(M.kost).pipe([[0.1, 0.1, 0.5], [0.3, 0.72, 0.6]], 0.03, 5).pipe([[-0.1, 0.1, -0.4], [-0.3, 0.66, -0.7]], 0.025, 5); m.mat(M.copper).rock(0.12, 0.26, 0.18, 0.18, 0.24, 6); chain(m, [-0.4, 0.44, 0.2], [0.44, 0.24, 0.24], 0.1, 0.05, 8); });
};
/** Crumpled sheets that fly about when one of them falls apart. */
PROPS.plechy = m => { m.mat(M.plechS).box(0, -0.02, 0, 0.26, 0.03, 0.2, { rz: 0.3, ry: 0.4, b: 0 }); m.mat(M.zelezo).box(0.08, 0.02, 0.05, 0.16, 0.05, 0.05, { ry: 1.1, b: 0 }); };
PROPS.hrot = m => { m.mat(M.kost).cyl(-0.5, 0, 0, 0.03, 0.56, { axis: 'x', seg: 6, b: 0 }); m.mat(M.zelezo).cyl(0.04, 0, 0, 0.085, 0.26, { axis: 'x', r2: 0.006, seg: 6, b: 0 }); m.both(s => m.pipe([[0.1, 0, s * 0.05], [-0.1, 0, s * 0.17]], 0.02, 4)); };
PROPS.sudek = m => { drum(m, -0.17, 0, 0, 0.12, 0.34, M.hazard, 'x'); };
PROPS.pulauta = m => { m.mat(M.plechS).prism([[-0.4, -0.16], [0.46, -0.16], [0.44, 0.02], [0.16, 0.06], [0.0, 0.24], [-0.4, 0.24]], -0.24, 0.24, 0.02); m.mat(M.char).box(-0.2, 0.06, 0, 0.36, 0.14, 0.5, { b: 0 }); m.both(s => m.wheel(0.24, -0.14, s * 0.22, 0.12, 0.08)); };
PROPS.lebka = m => { skull(m, 0, 0.05, 0, 0.5, 0.3); };
