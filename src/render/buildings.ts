// Models of all structures. +X is the front and faces the camera (south).
import { Mesh, M } from './mesh.js';
import { BUILD, Kit, PK, PROPS } from './kit.js';

const pad = (m: Mesh, w: number, d: number, h = 0.12): void => {
  m.mat(M.concreteDark).box(0, -0.6, 0, d - 0.1, 0.6 + h * 0.55, w - 0.1, { b: 0.04 });
  m.mat(M.concrete).box(0, h * 0.5, 0, d - 0.24, h * 0.6, w - 0.24, { b: 0.03 });
};
const chimney = (m: Mesh, x: number, y: number, z: number, r: number, h: number, brick = false): void => {
  m.mat(brick ? M.brick : M.steel).cyl(x, y, z, r, h, { r2: r * 0.72, seg: 14 });
  m.mat(M.rust).cyl(x, y + h - 0.12, z, r * 0.84, 0.12, { seg: 14 });
  m.fine(() => { m.mat(M.dark).cyl(x, y + h * 0.35, z, r * 0.98, 0.05, { seg: 14 }); m.cyl(x, y + h * 0.65, z, r * 0.88, 0.05, { seg: 14 }); });
  m.mat(M.hot).cyl(x, y + h + 0.004, z, r * 0.5, 0.015, { seg: 10 });
};
const door = (m: Mesh, x: number, w: number, h: number, z = 0): void => {
  m.mat(M.dark).box(x, 0.06, z, 0.05, h, w, { b: 0.01 });
  m.mat(M.hazard).box(x + 0.02, 0.06 + h, z, 0.08, 0.09, w + 0.18, { b: 0.012 });
  m.both(s => m.mat(M.hazard).box(x + 0.02, 0.06, z + s * (w / 2 + 0.05), 0.08, h, 0.08, { b: 0.012 }));
  m.fine(() => { m.mat(M.steel); for (let i = 0; i < 6; i++) m.box(x + 0.03, 0.1 + (i * h) / 6, z, 0.02, 0.025, w * 0.96, { b: 0 }); });
};
const windows = (m: Mesh, x: number, y: number, z0: number, z1: number, n: number, h = 0.14): void => { m.fine(() => { m.mat(M.window); for (let i = 0; i < n; i++) m.box(x, y, z0 + ((z1 - z0) * (i + 0.5)) / n, 0.025, h, ((z1 - z0) / n) * 0.62, { b: 0.004 }); }); };
const sideWin = (m: Mesh, z: number, y: number, x0: number, x1: number, n: number, h = 0.14): void => { m.fine(() => { m.mat(M.window); for (let i = 0; i < n; i++) m.box(x0 + ((x1 - x0) * (i + 0.5)) / n, y, z, ((x1 - x0) / n) * 0.62, h, 0.025, { b: 0.004 }); }); };
/** Sawtooth factory roof. */
const saw = (m: Mesh, x0: number, x1: number, y: number, w: number, n: number, h: number): void => {
  const s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * s;
    m.mat(M.paint).prism([[a, y], [a + s, y], [a + s, y + h]], -w / 2, w / 2, 0.02);
    m.fine(() => { m.mat(M.window).box(a + s + 0.004, y + h * 0.22, 0, 0.012, h * 0.6, w * 0.86, { b: 0.002 }); });
  }
};

/* ───────────── Economy ───────────── */

BUILD.velitelstvi = k => {
  k.body(m => {
    pad(m, 4, 4, 0.16);
    m.mat(M.concrete).box(-0.1, 0.12, 0, 3.3, 0.5, 3.3, { b: 0.1, tx: 0.95, tz: 0.95 });
    m.mat(M.paint).box(-0.2, 0.6, 0, 2.7, 0.62, 2.7, { b: 0.1, tx: 0.9, tz: 0.9 });
    m.both(s => { m.mat(M.paintDark).box(-0.2, 0.55, s * 1.38, 1.7, 0.4, 0.24, { b: 0.05 }); m.mat(M.steel).box(1.2, 0.12, s * 1.25, 0.5, 0.95, 0.5, { b: 0.06, tx: 0.8, tz: 0.8 }); m.mat(M.lamp).box(1.2, 1.07, s * 1.25, 0.2, 0.08, 0.2); });
    door(m, 1.58, 1.0, 0.6);
    m.mat(M.paint).box(-0.35, 1.2, 0, 1.85, 0.6, 1.85, { b: 0.09, tx: 0.86, tz: 0.86 });
    m.mat(M.window).cyl(-0.35, 1.84, 0, 0.93, 0.26, { seg: 10, b: 0.01 });
    m.mat(M.paint).cyl(-0.35, 2.1, 0, 1.06, 0.16, { seg: 10, r2: 0.9 });
    m.mat(M.dark).cyl(-0.35, 1.76, 0, 1.0, 0.1, { seg: 10 });
    windows(m, 1.16, 0.86, -0.9, 0.9, 6);
    sideWin(m, 1.25, 0.86, -1.1, 0.7, 6);
    sideWin(m, -1.25, 0.86, -1.1, 0.7, 6);
    m.both(s => m.mat(M.copper).pipe([[-1.5, 0.3, s * 1.0], [-1.62, 1.1, s * 0.9], [-1.2, 1.5, s * 0.6]], 0.08));
    chimney(m, -1.45, 0.6, 1.2, 0.17, 1.35);
    m.mat(M.steel).mast(-1.0, 2.2, -0.62, 0.22, 0.08, 1.15, 4, 0.02);
    m.mat(M.red).dome(-1.0, 3.38, -0.62, 0.05, { full: true, seg: 7, rings: 4 });
    m.mat(M.brass).cyl(1.62, 1.06, 0, 0.2, 0.05, { axis: 'x', seg: 6 });
  });
  k.spin(PK.SpinY, 0, -0.35, 2.3, 0.62, 1.3, m => { m.mat(M.dark).cyl(0, 0, 0, 0.04, 0.24, { seg: 7 }); m.mat(M.light).box(0, 0.22, 0, 0.05, 0.12, 0.6, { rz: -0.15 }); });
  k.turret(0, m => { m.mat(M.dark).cyl(0, -0.5, 0, 0.36, 0.4, { seg: 14 }); m.mat(M.paint).prism([[-0.34, -0.1], [0.24, -0.1], [0.34, 0.02], [0.16, 0.22], [-0.3, 0.22]], -0.26, 0.26, 0.045, 0.82); });
  k.gun(0, 0.12, m => { m.mat(M.gun).both(s => m.barrel(0.24, 0.05, s * 0.1, 0.62, 0.035, 1.6)); });
};

const mine = (lvl: number) => (k: Kit): void => {
  k.body(m => {
    pad(m, 2, 2, 0.08);
    m.mat(M.dark).cyl(0, 0.06, 0, 0.56, 0.1, { seg: 16 });
    m.mat(M.oreDark).rock(0.0, 0.02, 0.0, 0.5, 0.16, 7, 8);
    const H = [1.25, 1.65, 2.15][lvl], W = [1.15, 1.25, 1.35][lvl];
    // Headframe
    m.mat(M.paint);
    const top = 0.34 + lvl * 0.06;
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.pipe([[(a * W) / 2, 0.08, (b * W) / 2], [(a * top) / 2, H, (b * top) / 2]], 0.055, 6);
    m.mat(M.steel); for (const f of [0.36, 0.68]) { const w = W + (top - W) * f, y = 0.08 + (H - 0.08) * f; m.both(s => { m.box(0, y, (s * w) / 2, w, 0.05, 0.05, { b: 0.01 }); m.box((s * w) / 2, y, 0, 0.05, 0.05, w, { b: 0.01 }); }); }
    m.mat(M.paint).box(0, H - 0.02, 0, 0.58 + lvl * 0.1, 0.16, 0.5 + lvl * 0.08, { b: 0.03 });
    m.mat(M.lamp).box(0.31 + lvl * 0.05, H + 0.02, 0, 0.03, 0.07, 0.2);
    // Ore wagon and shed
    m.mat(M.steel).box(0.62, 0.1, -0.62, 0.34, 0.2, 0.4, { tx: 1.2, tz: 1.15, b: 0.02 });
    m.mat(M.ore).rock(0.62, 0.26, -0.62, 0.15, 0.14, 11);
    m.mat(M.paint).box(-0.62, 0.08, 0.6, 0.5, 0.42, 0.54, { b: 0.04, tz: 0.8 });
    m.mat(M.window).box(-0.36, 0.24, 0.6, 0.02, 0.12, 0.3);
    if (lvl > 0) {
      m.mat(M.copper).pipe([[-0.62, 0.5, 0.6], [-0.62, 0.95, 0.5], [-0.28, 1.15, 0.2]], 0.05);
      m.mat(M.brass).cyl(-0.66, 0.08, -0.62, 0.2, 0.62, { seg: 12 });
      m.mat(M.dark).cyl(-0.66, 0.7, -0.62, 0.2, 0.06, { seg: 12, r2: 0.12 });
      m.mat(M.steel).push().move(0.2, 0.62, 0.42).pitch(-0.5).box(0.3, 0, 0, 0.95, 0.07, 0.2, { b: 0.015 }).pop();
    }
    if (lvl > 1) {
      chimney(m, -0.66, 0.5, 0.62, 0.13, 1.5);
      m.mat(M.fire).cyl(0, 0.17, 0, 0.3, 0.02, { seg: 14, b: 0 });
      m.mat(M.hazard).box(0.88, 0.1, 0.2, 0.04, 0.12, 0.9, { b: 0.008 });
      m.mat(M.paintDark).box(0, H * 0.55, 0, 0.56, 0.3, 0.56, { b: 0.04 });
    }
  });
  const H = [1.25, 1.65, 2.15][lvl];
  // Winding wheels
  for (const s of lvl > 0 ? [1, -1] : [1]) k.spin(PK.SpinZ, 0, lvl > 0 ? s * 0.16 : 0, H + 0.27, lvl > 0 ? 0 : 0, 1.6 * s, m => {
    const r = 0.21;
    m.mat(M.light); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; m.push().pitch(a).box(r, -0.035, 0, 0.03, 0.14, 0.05, { b: 0.004 }).pop(); }
    m.mat(M.dark).cyl(0, 0, -0.05, 0.045, 0.1, { axis: 'z', seg: 8 });
    m.fine(() => { for (let i = 0; i < 5; i++) m.push().pitch((i / 5) * 6.283).box(0.1, -0.01, 0, 0.2, 0.02, 0.025, { b: 0 }).pop(); });
  });
  // Drill string going up and down
  k.pump(0, 0.5, 0, 0.16 + lvl * 0.04, m => { m.mat(M.gun).cyl(0, -0.45, 0, 0.06 + lvl * 0.02, 0.95 + lvl * 0.2, { seg: 8 }); m.mat(M.hazard).cyl(0, 0.1, 0, 0.13 + lvl * 0.03, 0.12, { seg: 10 }); m.mat(M.light).cyl(0, -0.42, 0, 0.12, 0.16, { seg: 8, r2: 0.03 }); });
};
BUILD.dul = mine(0);
BUILD.dul2 = mine(1);
BUILD.dul3 = mine(2);

BUILD.parni = k => {
  k.body(m => {
    pad(m, 2, 2, 0.1);
    m.mat(M.brick).box(-0.34, 0.08, 0, 0.86, 0.72, 1.6, { b: 0.03 });
    m.mat(M.paint).prism([[-0.8, 0.8], [0.12, 0.8], [0.02, 1.0], [-0.34, 1.14], [-0.7, 1.0]], -0.83, 0.83, 0.03);
    windows(m, 0.1, 0.3, -0.72, 0.72, 5, 0.26);
    m.both(s => { m.mat(M.copper).cyl(0.18, 0.36, s * 0.36, 0.27, 0.66, { axis: 'x', seg: 16 }); m.mat(M.steel).cyl(0.3, 0.36, s * 0.36, 0.29, 0.05, { axis: 'x', seg: 16 }).cyl(0.68, 0.36, s * 0.36, 0.29, 0.05, { axis: 'x', seg: 16 }); m.mat(M.fire).cyl(0.845, 0.32, s * 0.36, 0.1, 0.02, { axis: 'x', seg: 10 }); chimney(m, -0.5, 1.0, s * 0.42, 0.16, 1.0, true); m.mat(M.brass).pipe([[0.5, 0.6, s * 0.36], [0.5, 0.86, s * 0.3], [0.08, 0.92, s * 0.24]], 0.045); });
    m.mat(M.dark).box(0.62, 0.08, 0, 0.3, 0.12, 0.14);
  });
  k.spin(PK.SpinZ, 0, 0.55, 0.52, 0.86, 3.2, m => { m.mat(M.dark).cyl(0, 0, -0.04, 0.06, 0.08, { axis: 'z', seg: 8 }); for (let i = 0; i < 12; i++) { m.push().pitch((i / 12) * 6.283); m.mat(M.paint).box(0.32, -0.09, 0, 0.05, 0.18, 0.06, { b: 0.006 }); if (i % 2 === 0) m.mat(M.light).box(0.16, -0.012, 0, 0.3, 0.024, 0.03, { b: 0 }); m.pop(); } });
};

BUILD.geo = k => {
  k.body(m => {
    pad(m, 3, 3, 0.12);
    m.mat(M.fire).cyl(0, 0.1, 0, 0.86, 0.04, { seg: 20, b: 0 });
    m.mat(M.dark).cyl(0, 0.1, 0, 1.05, 0.2, { seg: 20, open: true });
    m.ring(8, i => { m.mat(M.paint).box(0.74, 0.1, 0, 0.5, 0.9, 0.16, { b: 0.03, tx: 0.5, sx: -0.22 }); if (i % 2 === 0) m.mat(M.copper).pipe([[0.6, 0.9, 0], [1.0, 1.0, 0], [1.2, 0.5, 0], [1.22, 0.1, 0]], 0.085, 9); });
    m.mat(M.paint).cyl(0, 0.95, 0, 0.66, 0.24, { seg: 20, r2: 0.56 });
    m.mat(M.steel).dome(0, 1.18, 0, 0.54, { sy: 0.7, seg: 18 });
    m.mat(M.brass).cyl(0, 1.5, 0, 0.16, 0.22, { seg: 12 });
    for (const [x, z] of [[1.12, 1.12], [-1.12, 1.12], [1.12, -1.12], [-1.12, -1.12]]) { m.mat(M.paintDark).cyl(x, 0.1, z, 0.22, 0.66, { seg: 14 }); m.mat(M.light).dome(x, 0.76, z, 0.21, { sy: 0.6, seg: 12 }); }
    m.mat(M.hazard).box(1.34, 0.12, 0, 0.05, 0.1, 1.3, { b: 0.01 });
  });
  k.spin(PK.SpinY, 0, 0, 1.76, 0, 5, m => { m.mat(M.light).ring(6, () => m.box(0.24, 0, 0, 0.36, 0.03, 0.12, { rx: 0.5, b: 0.006 })); m.mat(M.dark).cyl(0, -0.04, 0, 0.07, 0.12, { seg: 8 }); });
};

BUILD.fuze = k => {
  k.body(m => {
    pad(m, 4, 4, 0.16);
    m.mat(M.concrete).cyl(0, 0.12, 0, 1.62, 0.36, { seg: 26, r2: 1.5 });
    m.mat(M.dark).cyl(0, 0.46, 0, 1.36, 0.12, { seg: 26 });
    // Torus made of coils
    m.ring(14, i => { m.mat(i % 2 ? M.paint : M.copper).push().move(1.06, 0.98, 0).cyl(0, 0, -0.17, 0.4, 0.34, { axis: 'z', seg: 14 }).pop(); });
    m.mat(M.blue).cyl(0, 0.92, 0, 0.7, 0.12, { seg: 22, b: 0 });
    m.mat(M.steel).cyl(0, 0.5, 0, 0.42, 1.9, { seg: 16, r2: 0.3 });
    m.mat(M.blue).cyl(0, 1.7, 0, 0.36, 0.1, { seg: 16, b: 0 }).cyl(0, 2.02, 0, 0.34, 0.1, { seg: 16, b: 0 });
    m.mat(M.paint).cyl(0, 2.38, 0, 0.5, 0.2, { seg: 16, r2: 0.36 });
    m.ring(4, () => { m.push().yaw(Math.PI / 4); m.mat(M.paint).box(1.72, 0.12, 0, 0.42, 1.36, 0.42, { b: 0.06, tx: 0.7, tz: 0.7, sx: -0.12 }); m.mat(M.light).pipe([[1.55, 1.4, 0], [0.9, 2.1, 0], [0.4, 2.4, 0]], 0.06); m.mat(M.red).dome(1.6, 1.5, 0, 0.05, { seg: 7 }); m.pop(); });
    m.mat(M.hazard).box(1.78, 0.16, 0, 0.05, 0.12, 1.5, { b: 0.012 });
  });
  k.spin(PK.SpinY, 0, 0, 1.36, 0, 1.4, m => { m.mat(M.brass).ring(3, () => { m.box(0.72, 0, 0, 0.16, 0.2, 0.6, { b: 0.03 }); m.box(0.52, 0.08, 0, 0.34, 0.05, 0.06); }); });
};

BUILD.tavirna = k => {
  k.body(m => {
    pad(m, 3, 3, 0.12);
    m.mat(M.brick).cyl(-0.42, 0.1, -0.35, 0.82, 1.5, { seg: 18, r2: 0.6 });
    m.mat(M.steel); for (const y of [0.4, 0.85, 1.3]) m.cyl(-0.42, y, -0.35, 0.84 - y * 0.13, 0.08, { seg: 18 });
    m.mat(M.fire).cyl(-0.42, 1.6, -0.35, 0.48, 0.04, { seg: 16, b: 0 });
    m.mat(M.dark).cyl(-0.42, 1.58, -0.35, 0.62, 0.16, { seg: 18, open: true });
    m.mat(M.fire).box(0.33, 0.2, -0.35, 0.1, 0.34, 0.42, { b: 0.01 });
    m.mat(M.fire).box(0.7, 0.13, -0.35, 0.8, 0.03, 0.2, { b: 0.004 });
    m.mat(M.concreteDark).both(s => m.box(0.72, 0.1, -0.35 + s * 0.16, 0.8, 0.12, 0.08, { b: 0.015 }));
    m.mat(M.paint).box(-0.3, 0.1, 0.85, 1.7, 0.86, 0.8, { b: 0.05 });
    m.mat(M.paintDark).prism([[-1.18, 0.95], [0.58, 0.95], [0.5, 1.12], [-1.1, 1.12]], 0.42, 1.28, 0.03);
    sideWin(m, 1.26, 0.45, -1.05, 0.45, 5, 0.22);
    windows(m, 0.56, 0.45, 0.55, 1.15, 2, 0.22);
    chimney(m, -1.05, 0.9, 0.9, 0.2, 1.65, true);
    chimney(m, -0.5, 0.95, 1.0, 0.15, 1.2, true);
    m.mat(M.copper).pipe([[-0.42, 1.3, 0.22], [-0.4, 1.5, 0.6], [-0.4, 1.1, 0.8]], 0.12, 10);
    m.mat(M.dark).pipe([[-1.15, 0.2, -1.2], [-1.0, 1.75, -0.9], [0.95, 1.75, -0.9], [1.1, 0.2, -1.2]], 0.07);
    m.mat(M.ore).rock(1.05, 0.12, 0.85, 0.24, 0.2, 5).rock(0.9, 0.12, 1.12, 0.17, 0.16, 9);
  });
  k.pump(0.45, 1.36, -0.9, 0.22, m => { m.mat(M.steel).cyl(0, -0.1, 0, 0.02, 0.5, { seg: 5 }); m.mat(M.gun).cyl(0, -0.42, 0, 0.17, 0.32, { seg: 12, r2: 0.2 }); m.mat(M.fire).cyl(0, -0.1, 0, 0.16, 0.012, { seg: 12, b: 0 }); });
};

/* ───────────── Production ───────────── */

const hall = (lvl: number) => (k: Kit): void => {
  k.body(m => {
    pad(m, 4, 4, 0.1);
    const H = 0.95 + lvl * 0.22;
    m.mat(M.concrete).box(-0.35, 0.06, 0, 3.0, 0.24, 3.4, { b: 0.05 });
    m.mat(M.paint).box(-0.4, 0.26, 0, 2.8, H - 0.26, 3.2, { b: 0.06 });
    m.mat(M.steel); for (let i = 0; i < 5; i++) m.both(s => m.box(-1.6 + i * 0.6, 0.26, s * 1.62, 0.12, H - 0.2, 0.1, { b: 0.02 }));
    saw(m, -1.75, 0.95, H, 3.1, 4, 0.46);
    door(m, 1.02, 1.9, 0.86);
    m.mat(M.hot).box(1.05, 0.9, 0, 0.02, 0.05, 1.7, { b: 0 });
    m.mat(M.paintDark).box(1.12, 1.06, 0, 0.36, 0.1, 2.3, { b: 0.03 });
    windows(m, 1.01, 0.5, 1.12, 1.55, 2, 0.28);
    windows(m, 1.01, 0.5, -1.55, -1.12, 2, 0.28);
    sideWin(m, 1.61, 0.5, -1.7, 0.8, 7, 0.26);
    sideWin(m, -1.61, 0.5, -1.7, 0.8, 7, 0.26);
    // Yard
    m.mat(M.hazard).both(s => m.box(1.5, 0.12, s * 1.12, 0.8, 0.02, 0.08, { b: 0 }));
    m.fine(() => { m.mat(M.steel).box(1.55, 0.12, 1.55, 0.5, 0.18, 0.36).box(1.5, 0.3, 1.55, 0.34, 0.12, 0.3); m.mat(M.rust).cyl(1.6, 0.12, -1.6, 0.12, 0.26, { seg: 10 }).cyl(1.34, 0.12, -1.55, 0.12, 0.26, { seg: 10 }); });
    chimney(m, -1.62, H - 0.1, 1.2, 0.17, 1.15 + lvl * 0.2);
    if (lvl > 0) {
      m.mat(M.paint).box(-1.15, H + 0.1, -0.95, 1.1, 0.75, 1.1, { b: 0.05 });
      windows(m, -0.58, H + 0.38, -1.4, -0.5, 3, 0.22);
      chimney(m, -1.5, H + 0.7, -1.2, 0.15, 0.8);
      m.mat(M.copper).pipe([[-1.7, 0.3, -1.68], [-1.7, 1.5, -1.68], [-1.2, 1.7, -1.5]], 0.09);
      // Gantry over the yard
      m.mat(M.hazard).both(s => m.box(1.62, 0.1, s * 1.72, 0.14, 1.55, 0.14, { b: 0.02 }));
      m.mat(M.steel).box(1.62, 1.6, 0, 0.18, 0.18, 3.6, { b: 0.03 });
    }
    if (lvl > 1) {
      chimney(m, -1.62, H - 0.1, 0.7, 0.17, 1.6);
      m.mat(M.dark).cyl(-0.2, H + 0.3, 0.85, 0.46, 0.7, { seg: 18 });
      m.mat(M.fire).cyl(-0.2, H + 0.52, 0.85, 0.47, 0.08, { seg: 18, b: 0 }).cyl(-0.2, H + 1.0, 0.85, 0.34, 0.03, { seg: 16, b: 0 });
      m.both(s => { m.mat(M.paintDark).box(0.7, H, s * 1.5, 0.5, 0.6, 0.34, { b: 0.05, tx: 0.7 }); m.mat(M.red).dome(0.7, H + 0.6, s * 1.5, 0.05, { seg: 7 }); });
    }
  });
  if (lvl > 0) k.spin(PK.Tilt, 0, 1.62, 1.52, 0, 0.5, m => { m.mat(M.dark).box(0, 0, 0, 0.26, 0.14, 0.34); m.mat(M.light).cyl(0, -0.5, 0, 0.015, 0.5, { seg: 4, b: 0 }); m.mat(M.hazard).box(0, -0.6, 0, 0.1, 0.12, 0.1); });
};
BUILD.dilna = hall(0);
BUILD.strojirna = hall(1);
BUILD.zbrojovka = hall(2);

const field = (lvl: number) => (k: Kit): void => {
  k.body(m => {
    pad(m, 4, 4, 0.1);
    // Apron with markings
    m.mat(M.concreteDark).box(0.5, 0.09, -0.35, 2.7, 0.04, 2.9, { b: 0.01 });
    m.mat(M.light).cyl(0.75, 0.13, -0.35, 0.95, 0.012, { seg: 26, b: 0 });
    m.mat(M.concreteDark).cyl(0.75, 0.136, -0.35, 0.85, 0.012, { seg: 26, b: 0 });
    m.mat(M.hazard).box(0.75, 0.145, -0.35, 1.1, 0.01, 0.14, { b: 0 }).box(0.75, 0.145, -0.35, 0.14, 0.01, 1.1, { b: 0 });
    m.fine(() => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; m.mat(M.lamp).dome(0.75 + Math.cos(a) * 1.08, 0.12, -0.35 + Math.sin(a) * 1.08, 0.04, { seg: 6, rings: 2 }); } });
    // Hangar vault
    m.push().move(-1.2, 0.1, -0.35);
    m.mat(M.paint).prism([[-0.55, 0], [0.5, 0], [0.5, 0.5], [0.3, 0.86], [-0.02, 1.0], [-0.36, 0.86], [-0.55, 0.5]], -1.45, 1.45, 0.05);
    m.mat(M.steel); for (const z of [-1.2, -0.6, 0, 0.6, 1.2]) m.prism([[-0.58, 0], [0.53, 0], [0.53, 0.52], [0.32, 0.9], [-0.02, 1.04], [-0.39, 0.9], [-0.58, 0.52]], z - 0.05, z + 0.05, 0.01);
    m.mat(M.dark).both(s => m.box(0.52, 0.02, s * 0.62, 0.04, 0.56, 1.0, { b: 0.01 }));
    m.mat(M.hot).both(s => m.box(0.545, 0.56, s * 0.62, 0.02, 0.04, 0.9, { b: 0 }));
    m.pop();
    // Tower
    m.mat(M.concrete).box(-0.9, 0.1, 1.5, 0.6, 0.9 + lvl * 0.3, 0.6, { b: 0.05, tx: 0.8, tz: 0.8 });
    m.mat(M.window).cyl(-0.9, 1.0 + lvl * 0.3, 1.5, 0.36, 0.22, { seg: 8, r2: 0.42, b: 0.01 });
    m.mat(M.paint).cyl(-0.9, 1.22 + lvl * 0.3, 1.5, 0.48, 0.1, { seg: 8, r2: 0.36 });
    m.mat(M.red).dome(-0.9, 1.36 + lvl * 0.3, 1.5, 0.05, { full: true, seg: 6, rings: 3 });
    m.both(s => m.mat(M.brass).cyl(0.3 + s * 0.28, 0.1, 1.5, 0.22, 0.44, { seg: 14 }));
    if (lvl > 0) {
      m.mat(M.paint).box(1.2, 0.1, 1.5, 0.8, 0.6, 0.7, { b: 0.05 });
      m.mat(M.paintDark).both(s => m.box(-1.2, 1.05, -0.35 + s * 0.7, 0.5, 0.26, 0.5, { b: 0.05 }));
      m.mat(M.copper).pipe([[0.58, 0.5, 1.5], [0.8, 0.8, 1.5], [1.0, 0.7, 1.5]], 0.06);
    }
  });
  k.spin(PK.SpinY, 0, lvl > 0 ? 1.2 : -0.9, lvl > 0 ? 0.72 : 1.34, 1.5, 2, m => { m.mat(M.dark).cyl(0, 0, 0, 0.03, 0.14, { seg: 6 }); m.mat(M.light).box(0, 0.13, 0, 0.05, 0.16 + lvl * 0.1, 0.46 + lvl * 0.2, { rz: -0.2 }); });
};
BUILD.letiste = field(0);
BUILD.letecka = field(1);

const harbour = (lvl: number) => (k: Kit): void => {
  k.body(m => {
    m.mat(M.concreteDark).box(-1.35, -0.9, 0, 1.1, 1.06, 3.8, { b: 0.06 });
    m.both(s => { m.mat(M.concreteDark).box(0.4, -0.9, s * 1.5, 2.8, 1.02, 0.7, { b: 0.05 }); m.mat(M.hazard).box(0.4, 0.115, s * 1.2, 2.7, 0.02, 0.06, { b: 0 }); m.mat(M.paint).box(0.2, 0.12, s * 1.62, 0.2, 1.5 + lvl * 0.35, 0.2, { b: 0.03 }); m.mat(M.paint).box(1.4, 0.12, s * 1.62, 0.2, 1.5 + lvl * 0.35, 0.2, { b: 0.03 }); m.mat(M.steel).box(0.8, 1.56 + lvl * 0.35, s * 1.62, 1.5, 0.14, 0.24, { b: 0.03 }); });
    m.mat(M.paint).box(-1.35, 0.12, 0, 0.9, 0.85 + lvl * 0.3, 3.1, { b: 0.06 });
    saw(m, -1.8, -0.9, 0.96 + lvl * 0.3, 3.0, 2, 0.3);
    windows(m, -0.89, 0.5, -1.4, 1.4, 8, 0.24);
    m.mat(M.hot).box(-0.885, 0.2, 0, 0.02, 0.2, 1.6, { b: 0 });
    m.mat(M.steel).box(0.8, 1.62 + lvl * 0.35, 0, 0.3, 0.2, 3.5, { b: 0.04 });
    chimney(m, -1.6, 0.9, 1.3, 0.16, 0.9 + lvl * 0.4);
    if (lvl > 0) { chimney(m, -1.6, 0.9, -1.3, 0.16, 1.4); m.mat(M.paintDark).box(-1.35, 1.2, -0.2, 0.7, 0.5, 1.0, { b: 0.05 }); m.mat(M.red).both(s => m.dome(1.7, 0.16, s * 1.5, 0.06, { seg: 7 })); }
  });
  k.spin(PK.Tilt, 0, 0.8, 1.55 + lvl * 0.35, 0, 0.9, m => { m.mat(M.paintDark).box(0, 0, 0, 0.44, 0.24, 0.4, { b: 0.04 }); m.mat(M.light).cyl(0, -0.7, 0, 0.018, 0.7, { seg: 4, b: 0 }); m.mat(M.hazard).box(0, -0.86, 0, 0.12, 0.16, 0.12); });
};
BUILD.lodenice = harbour(0);
BUILD.pristav = harbour(1);

BUILD.kancelar = k => {
  k.body(m => {
    pad(m, 3, 3, 0.12);
    m.mat(M.concrete).box(-0.2, 0.1, 0, 2.1, 0.5, 2.5, { b: 0.06 });
    m.mat(M.paint).box(-0.3, 0.58, 0, 1.8, 0.5, 2.2, { b: 0.06, tx: 0.96, tz: 0.96 });
    windows(m, 0.6, 0.72, -1.0, 1.0, 8, 0.22);
    windows(m, 0.86, 0.26, -1.1, 1.1, 8, 0.2);
    sideWin(m, 1.1, 0.72, -1.1, 0.5, 6, 0.22);
    // Glass drafting dome
    m.mat(M.steel).cyl(-0.3, 1.06, 0, 0.86, 0.12, { seg: 20 });
    m.mat(M.glass).dome(-0.3, 1.18, 0, 0.78, { sy: 0.85, seg: 16, rings: 5 });
    m.fine(() => { m.mat(M.light); m.push().move(-0.3, 1.18, 0).ring(8, () => { m.pipe([[0.79, 0, 0], [0.69, 0.33, 0], [0.4, 0.58, 0], [0, 0.68, 0]], 0.02, 5); }).pop(); });
    m.mat(M.window).cyl(-0.3, 1.18, 0, 0.5, 0.03, { seg: 16, b: 0 });
    m.mat(M.paint).box(0.95, 0.1, 0, 0.4, 0.42, 0.7, { b: 0.05 });
    m.mat(M.lamp).box(1.16, 0.4, 0, 0.02, 0.06, 0.5, { b: 0 });
    m.mat(M.steel).mast(-1.05, 1.06, 1.0, 0.2, 0.08, 1.2, 4, 0.018);
    m.mat(M.red).dome(-1.05, 2.3, 1.0, 0.045, { full: true, seg: 6, rings: 3 });
    chimney(m, -1.05, 1.0, -0.9, 0.12, 0.7);
  });
  k.spin(PK.SpinY, 0, -0.3, 1.95, 0, 0.8, m => { m.mat(M.brass).ring(8, () => m.box(0.3, 0, 0, 0.1, 0.1, 0.09, { b: 0.01 })); m.cyl(0, 0.01, 0, 0.27, 0.08, { seg: 18 }); m.mat(M.dark).cyl(0, -0.12, 0, 0.05, 0.3, { seg: 8 }); });
};

BUILD.kolosarna = k => {
  k.body(m => {
    pad(m, 6, 6, 0.14);
    // Four pylons and an open hall
    for (const x of [-2.3, 1.9]) m.both(s => {
      m.mat(M.concrete).box(x, 0.12, s * 2.35, 0.9, 0.7, 0.9, { b: 0.08, tx: 0.88, tz: 0.88 });
      m.mat(M.paint).box(x, 0.78, s * 2.35, 0.62, 3.2, 0.62, { b: 0.07, tx: 0.8, tz: 0.8 });
      m.mat(M.hazard).box(x, 1.4, s * 2.35, 0.66, 0.2, 0.66, { b: 0.02 });
      m.mat(M.red).dome(x, 4.42, s * 2.35, 0.08, { full: true, seg: 7, rings: 4 });
      m.mat(M.lamp).box(x + 0.32, 3.3, s * 2.35, 0.05, 0.16, 0.36, { b: 0.01 });
    });
    m.both(s => { m.mat(M.steel).box(-0.2, 3.92, s * 2.35, 4.9, 0.3, 0.42, { b: 0.05 }); m.mat(M.paint).box(-0.2, 0.12, s * 2.35, 3.4, 1.5, 0.5, { b: 0.06 }); sideWin(m, s * 2.62, 0.7, -1.7, 1.3, 7, 0.36); m.mat(M.copper).pipe([[-2.6, 0.4, s * 1.6], [-2.72, 2.2, s * 1.5], [-2.3, 3.0, s * 1.0]], 0.14, 10); });
    m.mat(M.paint).box(-2.35, 0.12, 0, 0.7, 2.6, 3.8, { b: 0.08 });
    m.mat(M.fire).box(-1.98, 0.3, 0, 0.05, 1.1, 2.2, { b: 0.01 });
    m.mat(M.dark).grille(-1.95, 0.3, 0, 0.06, 2.3, 9, 1.12, 'z');
    m.mat(M.hot).box(-0.2, 0.17, 0, 3.0, 0.02, 0.24, { b: 0 }).both(s => m.box(-0.2, 0.17, s * 1.1, 3.0, 0.02, 0.12, { b: 0 }));
    m.mat(M.hazard).both(s => m.box(2.4, 0.17, s * 1.75, 1.0, 0.02, 0.14, { b: 0 }));
    m.both(s => { chimney(m, -2.6, 2.6, s * 0.9, 0.28, 2.1, true); });
    chimney(m, -2.6, 2.6, 0, 0.32, 2.7, true);
    m.fine(() => { m.mat(M.steel).box(1.2, 0.16, 1.5, 0.9, 0.24, 0.5).box(1.2, 0.4, 1.45, 0.6, 0.18, 0.36); m.mat(M.gun).cyl(0.9, 0.3, -1.6, 0.16, 1.1, { axis: 'x', seg: 12 }); });
  });
  // Travelling bridge crane
  k.spin(PK.Tilt, 0, -0.2, 4.0, 0, 1.4, m => { m.mat(M.paint).box(0, 0.12, 0, 0.5, 0.4, 5.0, { b: 0.06 }); m.mat(M.hazard).box(0.26, 0.2, 0, 0.03, 0.14, 4.7, { b: 0 }); m.mat(M.dark).box(0, -0.12, 0.4, 0.6, 0.28, 0.6, { b: 0.05 }); m.mat(M.light).both(s => m.cyl(s * 0.14, -1.2, 0.4, 0.02, 1.1, { seg: 4, b: 0 })); m.mat(M.hazard).box(0, -1.42, 0.4, 0.44, 0.24, 0.3, { b: 0.04 }); });
};

/* ───────────── Defence ───────────── */

const base1 = (m: Mesh, h: number): void => {
  m.mat(M.concreteDark).box(0, -0.4, 0, 0.94, 0.5, 0.94, { b: 0.05 });
  m.mat(M.concrete).cyl(0, 0.08, 0, 0.46, h, { seg: 8, r2: 0.36, b: 0.05 });
};
const base2 = (m: Mesh, h: number): void => {
  m.mat(M.concreteDark).box(0, -0.5, 0, 1.86, 0.62, 1.86, { b: 0.08 });
  m.push().yaw(Math.PI / 8).mat(M.concrete).cyl(0, 0.1, 0, 0.92, h, { seg: 8, r2: 0.74, b: 0.07 }).pop();
};

BUILD.kulomet = k => {
  k.body(m => { base1(m, 0.6); m.ring(6, () => { m.mat(M.rust).box(0.42, 0.06, 0, 0.16, 0.16, 0.4, { b: 0.06 }); }); m.mat(M.dark).cyl(0, 0.66, 0, 0.26, 0.06, { seg: 12 }); });
  k.turret(0, m => { m.mat(M.paint).box(0.06, -0.08, 0, 0.1, 0.32, 0.5, { b: 0.03, tz: 0.8, rz: 0.15 }); m.mat(M.steel).box(-0.12, -0.06, 0, 0.26, 0.16, 0.22, { b: 0.03 }); m.mat(M.brass).cyl(-0.12, 0.02, 0.13, 0.07, 0.08, { axis: 'z', seg: 9 }); });
  k.gun(0, 0.05, m => { m.mat(M.gun).both(s => m.barrel(0.08, 0.05, s * 0.07, 0.52, 0.024, 1.6)); });
};
BUILD.rotak = k => {
  k.body(m => { base1(m, 0.72); m.mat(M.paint).ring(4, () => { m.push().yaw(Math.PI / 4).box(0.4, 0.1, 0, 0.14, 0.52, 0.32, { b: 0.04, tx: 0.7 }).pop(); }); m.mat(M.dark).cyl(0, 0.78, 0, 0.3, 0.08, { seg: 14 }); });
  k.turret(0, m => { m.mat(M.paint).prism([[-0.34, -0.12], [0.14, -0.12], [0.22, 0.02], [0.08, 0.24], [-0.28, 0.24]], -0.24, 0.24, 0.045, 0.82); m.mat(M.brass).both(s => m.cyl(-0.1, 0.0, s * 0.26, 0.11, 0.06, { axis: 'z', seg: 11 })); });
  const g = k.gun(0, 0.02, m => { m.mat(M.gun).cyl(0.16, 0.05, 0, 0.1, 0.12, { axis: 'x', seg: 12 }); m.cyl(0.66, 0.05, 0, 0.095, 0.05, { axis: 'x', seg: 12 }); });
  k.spin(PK.SpinX, g, 0.2, 0.05, 0, 18, m => { m.mat(M.gun); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; m.cyl(0, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.019, 0.56, { axis: 'x', seg: 6, b: 0 }); } });
};
BUILD.plamen = k => {
  k.body(m => { base1(m, 0.66); m.mat(M.hazard).both(s => m.cyl(-0.2, 0.1, s * 0.34, 0.13, 0.56, { seg: 11 })); m.mat(M.copper).pipe([[-0.2, 0.64, 0.34], [-0.1, 0.8, 0.2], [0, 0.8, 0]], 0.04); m.mat(M.dark).cyl(0, 0.74, 0, 0.26, 0.08, { seg: 12 }); });
  k.turret(0, m => { m.mat(M.paint).dome(0, -0.1, 0, 0.27, { sy: 1.0, seg: 12 }); m.mat(M.gun).cyl(0.14, 0.05, 0, 0.075, 0.36, { axis: 'x', seg: 11 }); m.mat(M.copper).cyl(0.44, 0.05, 0, 0.1, 0.14, { axis: 'x', seg: 11, r2: 0.13 }); m.mat(M.fire).cyl(0.565, 0.05, 0, 0.085, 0.02, { axis: 'x', seg: 10 }); });
};
const gunHead = (m: Mesh, L: number, W: number, H: number): void => {
  m.mat(M.dark).cyl(0, -0.16, 0, W * 0.92, 0.12, { seg: 20 });
  m.mat(M.paint).prism([[-L * 0.56, -0.05], [L * 0.4, -0.05], [L * 0.56, H * 0.36], [L * 0.24, H], [-L * 0.48, H]], -W, W, 0.06, 0.8);
  m.mat(M.paintDark).box(-L * 0.62, 0.02, 0, L * 0.2, H * 0.6, W * 1.3, { b: 0.04 });
};
BUILD.delo = k => {
  k.body(m => { base2(m, 0.66); m.push().yaw(Math.PI / 8).mat(M.steel).ring(8, () => m.box(0.8, 0.3, 0, 0.1, 0.12, 0.3, { b: 0.02 })).pop(); m.mat(M.hazard).box(0.76, 0.2, 0, 0.05, 0.12, 0.42, { rz: 0.2, b: 0.01 }); });
  k.turret(0, m => { gunHead(m, 0.9, 0.42, 0.4); m.mat(M.gun).box(0.46, 0.02, 0, 0.16, 0.24, 0.28, { b: 0.04 }); });
  k.gun(0, 0.22, m => { m.mat(M.gun).barrel(0.44, 0.14, 0, 0.9, 0.075, 1.6); });
};
BUILD.dvojdelo = k => {
  k.body(m => { base2(m, 0.78); m.push().yaw(Math.PI / 8).mat(M.paint).ring(8, () => m.box(0.86, 0.1, 0, 0.18, 0.56, 0.44, { b: 0.05, tx: 0.7 })).pop(); });
  k.turret(0, m => { gunHead(m, 1.15, 0.54, 0.46); m.mat(M.gun).box(0.6, 0.02, 0, 0.18, 0.28, 0.66, { b: 0.05 }); m.mat(M.lamp).box(0.1, 0.46, 0.3, 0.08, 0.07, 0.08); m.mat(M.steel).box(-0.2, 0.46, -0.12, 0.3, 0.06, 0.3); });
  k.gun(0, 0.26, m => { m.mat(M.gun).both(s => m.barrel(0.58, 0.16, s * 0.2, 0.96, 0.085, 1.55)); });
};
BUILD.prurazna = k => {
  k.body(m => { base2(m, 0.72); m.mat(M.paint).cyl(0, 0.8, 0, 0.5, 0.26, { seg: 14, r2: 0.42 }); m.ring(4, () => { m.push().yaw(Math.PI / 4); m.mat(M.copper).cyl(0.68, 0.7, 0, 0.13, 0.36, { seg: 11 }); m.mat(M.blue).cyl(0.68, 0.84, 0, 0.135, 0.05, { seg: 11, b: 0 }); m.pop(); }); });
  k.turret(0, m => { m.mat(M.dark).cyl(0, -0.16, 0, 0.36, 0.1, { seg: 16 }); m.mat(M.paint).prism([[-0.7, -0.06], [0.3, -0.06], [0.5, 0.06], [0.3, 0.3], [-0.6, 0.36]], -0.3, 0.3, 0.05, 0.76); m.mat(M.copper).both(s => { for (let i = 0; i < 3; i++) m.cyl(-0.46 + i * 0.17, 0.3, s * 0.13, 0.065, 0.14, { seg: 9 }); }); });
  k.gun(0, 0.14, m => { m.both(s => m.mat(M.gun).box(1.1, 0.03, s * 0.08, 1.7, 0.13, 0.055, { b: 0.015 })); m.mat(M.steel); for (let i = 0; i < 5; i++) m.box(0.46 + i * 0.34, 0.0, 0, 0.07, 0.19, 0.26, { b: 0.02 }); m.mat(M.blue).box(1.1, 0.08, 0, 1.64, 0.035, 0.06, { b: 0.004 }); });
};
BUILD.flak = k => {
  k.body(m => { base2(m, 0.6); m.mat(M.paint).cyl(0, 0.68, 0, 0.56, 0.12, { seg: 16 }); m.ring(3, () => m.mat(M.brass).box(0.74, 0.12, 0.28, 0.2, 0.26, 0.3, { b: 0.03 })); });
  k.turret(0, m => { m.mat(M.steel).box(-0.06, -0.14, 0, 0.5, 0.2, 0.6, { b: 0.04 }); m.mat(M.paint).both(s => m.box(0, -0.1, s * 0.38, 0.52, 0.42, 0.08, { tx: 0.6, b: 0.025 })); m.mat(M.brass).both(s => m.cyl(-0.2, 0.1, s * 0.2, 0.1, 0.14, { axis: 'z', seg: 11 })); });
  k.gun(0, 0.1, m => { m.push().pitch(0.62).mat(M.gun).both(s => { m.barrel(0.04, 0.05, s * 0.26, 0.98, 0.038, 1.6); m.barrel(0.04, 0.19, s * 0.26, 0.98, 0.038, 1.6); }).pop(); });
};
BUILD.raketova = k => {
  k.body(m => { base2(m, 0.7); m.mat(M.paint).cyl(0, 0.78, 0, 0.5, 0.14, { seg: 16 }); m.mat(M.paintDark).box(-0.66, 0.1, 0.0, 0.36, 0.6, 0.8, { b: 0.05 }); m.mat(M.red).dome(-0.66, 0.7, 0.3, 0.05, { seg: 7 }); });
  k.turret(0, m => { m.mat(M.steel).box(0, -0.14, 0, 0.3, 0.4, 0.4, { b: 0.04 }); m.both(s => m.push().move(0, 0.16, s * 0.4).pitch(0.55).mat(M.paint).box(0.02, -0.2, 0, 0.95, 0.4, 0.36, { b: 0.035 }).fine(() => { for (const y of [-0.09, 0.09]) for (const z of [-0.085, 0.085]) { m.mat(M.dark).cyl(0.49, y, z, 0.075, 0.02, { axis: 'x', seg: 9 }); m.mat(M.light).cyl(0.5, y, z, 0.045, 0.1, { axis: 'x', seg: 8, r2: 0.005 }); } }).pop()); });
  k.spin(PK.SpinY, 0, -0.66, 0.72, -0.2, 2.6, m => { m.mat(M.dark).cyl(0, 0, 0, 0.04, 0.4, { seg: 7 }); m.mat(M.light).box(0, 0.36, 0, 0.06, 0.24, 0.5, { rz: -0.2 }); });
};
BUILD.zed = k => { k.body(m => { m.mat(M.concreteDark).box(0, -0.5, 0, 1.0, 0.72, 1.0, { b: 0.03 }); m.mat(M.concrete).box(0, 0.2, 0, 0.98, 0.5, 0.98, { b: 0.07, tx: 0.88, tz: 0.88 }); m.fine(() => { m.mat(M.rust).box(0, 0.68, 0, 0.5, 0.05, 0.5, { b: 0.02 }); m.mat(M.paint).both(s => { m.box(s * 0.462, 0.34, 0, 0.03, 0.16, 0.5, { b: 0.006 }); m.box(0, 0.34, s * 0.462, 0.5, 0.16, 0.03, { b: 0.006 }); }); }); }); };
BUILD.ocelzed = k => { k.body(m => { m.mat(M.dark).box(0, -0.5, 0, 1.0, 0.72, 1.0, { b: 0.03 }); m.mat(M.steel).box(0, 0.2, 0, 0.98, 0.68, 0.98, { b: 0.08, tx: 0.86, tz: 0.86 }); m.mat(M.paint).box(0, 0.86, 0, 0.7, 0.1, 0.7, { b: 0.04 }); m.fine(() => { m.mat(M.light); for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) m.cyl(x, 0.95, z, 0.05, 0.03, { seg: 6 }); m.mat(M.hazard).both(s => { m.box(s * 0.455, 0.42, 0, 0.03, 0.12, 0.7, { b: 0.005 }); m.box(0, 0.42, s * 0.455, 0.7, 0.12, 0.03, { b: 0.005 }); }); }); }); };
BUILD.brana = k => { k.body(m => { m.mat(M.concreteDark).box(0, -0.5, 0, 1.0, 0.56, 1.0, { b: 0.02 }); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) { m.mat(M.paint).box(x, 0.04, z, 0.15, 0.78, 0.15, { b: 0.025 }); m.mat(M.lamp).box(x, 0.82, z, 0.08, 0.05, 0.08, { b: 0.01 }); } m.mat(M.hazard).box(0, 0.065, 0, 0.7, 0.012, 0.12, { b: 0 }).box(0, 0.066, 0, 0.12, 0.012, 0.7, { b: 0 }); }); };

BUILD.opravna = k => {
  k.body(m => {
    pad(m, 2, 2, 0.1);
    m.mat(M.paint).box(-0.5, 0.08, 0, 0.7, 0.62, 1.5, { b: 0.05 });
    m.mat(M.paintDark).prism([[-0.88, 0.7], [-0.12, 0.7], [-0.2, 0.86], [-0.8, 0.86]], -0.78, 0.78, 0.03);
    windows(m, -0.14, 0.3, -0.65, 0.65, 4, 0.2);
    m.mat(M.concreteDark).cyl(0.42, 0.1, 0, 0.44, 0.1, { seg: 16 });
    m.mat(M.brass).both(s => m.cyl(-0.5, 0.86, s * 0.4, 0.14, 0.4, { seg: 11 }));
    m.mat(M.hazard).box(0.9, 0.1, 0, 0.04, 0.1, 1.2, { b: 0.01 });
  });
  for (const s of [1, -1]) k.spin(PK.SpinY, 0, 0.42, 0.2, s * 0.62, 0.35 * s, m => { m.mat(M.dark).cyl(0, 0, 0, 0.15, 0.16, { seg: 12 }); m.mat(M.paint).pipe([[0, 0.14, 0], [0.06, 0.9, 0], [0.62, 1.3, 0]], 0.07, 8); m.mat(M.light).pipe([[0.62, 1.3, 0], [0.98, 0.92, 0]], 0.045, 7); m.mat(M.blue).cyl(0.98, 0.82, 0, 0.035, 0.1, { seg: 7 }); });
};
BUILD.radar = k => {
  k.body(m => { pad(m, 2, 2, 0.1); m.mat(M.paint).box(-0.45, 0.08, 0.35, 0.8, 0.5, 0.9, { b: 0.05 }); windows(m, -0.04, 0.26, -0.02, 0.72, 3, 0.16); m.mat(M.steel).mast(0.12, 0.1, -0.12, 0.8, 0.34, 1.35, 4, 0.032); m.mat(M.paintDark).cyl(0.12, 1.42, -0.12, 0.26, 0.14, { seg: 12 }); m.mat(M.red).dome(-0.7, 0.6, 0.7, 0.05, { seg: 6 }); });
  k.spin(PK.SpinY, 0, 0.12, 1.56, -0.12, 0.9, m => {
    m.mat(M.dark).box(0, 0, 0, 0.16, 0.34, 0.2, { b: 0.03 });
    m.push().move(0.1, 0.42, 0).pitch(0.35);
    m.mat(M.paint); for (let i = -3; i <= 3; i++) m.box(0.1 + i * i * 0.02, -0.36 + Math.abs(i) * 0.05, i * 0.2, 0.04, 0.72 - Math.abs(i) * 0.1, 0.19, { b: 0.012, ry: -i * 0.12 });
    m.mat(M.light).pipe([[0.1, 0, 0], [0.55, 0.02, 0]], 0.022, 5); m.mat(M.red).dome(0.56, 0.02, 0, 0.045, { full: true, seg: 7, rings: 4 });
    m.pop();
  });
};
BUILD.bleskojem = k => {
  k.body(m => {
    base2(m, 0.4);
    m.ring(4, () => { m.push().yaw(Math.PI / 4).mat(M.paint).box(0.6, 0.1, 0, 0.3, 0.76, 0.3, { b: 0.05, tx: 0.6, tz: 0.6, sx: -0.1 }).pop(); });
    m.mat(M.dark).cyl(0, 0.46, 0, 0.3, 1.5, { seg: 14, r2: 0.18 });
    m.mat(M.copper); for (let i = 0; i < 9; i++) m.cyl(0, 0.62 + i * 0.145, 0, 0.36 - i * 0.02, 0.075, { seg: 14 });
    m.mat(M.brass).cyl(0, 1.94, 0, 0.16, 0.12, { seg: 12 });
  });
  k.turret(0, m => { m.mat(M.brass).push().scale(1, 0.6, 1).dome(0, 0, 0, 0.36, { full: true, seg: 16, rings: 6 }).pop(); m.mat(M.blue).cyl(0, -0.03, 0, 0.37, 0.06, { seg: 16, b: 0 }); m.mat(M.blue).dome(0, 0.2, 0, 0.09, { full: true, seg: 9, rings: 4 }); });
};
BUILD.balvan = k => {
  k.body(m => {
    m.mat(M.concreteDark).box(0, -0.6, 0, 2.86, 0.7, 2.86, { b: 0.08 });
    m.push().yaw(Math.PI / 12).ring(12, () => { m.mat(M.concrete).box(1.2, 0.08, 0, 0.34, 0.66, 0.66, { b: 0.08, tx: 0.7 }); }).pop();
    m.mat(M.dark).cyl(0, 0.1, 0, 1.0, 0.2, { seg: 22 });
    m.mat(M.brass); m.fine(() => { for (let i = 0; i < 5; i++) m.cyl(-0.86, 0.1, -0.4 + i * 0.2, 0.07, 0.36, { seg: 8, r2: 0.05 }); });
  });
  k.turret(0, m => { m.mat(M.dark).cyl(0, -0.84, 0, 0.8, 0.26, { seg: 22 }); m.mat(M.paint).cyl(0, -0.6, 0, 0.78, 0.24, { seg: 10 }); m.mat(M.paint).prism([[-0.8, -0.38], [0.4, -0.38], [0.66, -0.16], [0.3, 0.3], [-0.68, 0.3]], -0.66, 0.66, 0.08, 0.8); m.mat(M.steel).box(-0.86, -0.3, 0, 0.3, 0.4, 0.9, { b: 0.05 }); });
  k.gun(0, 0.42, m => { m.push().move(0.3, -0.02, 0).pitch(0.36).mat(M.gun).both(s => { m.cyl(0, 0, s * 0.35, 0.2, 0.5, { axis: 'x', seg: 14 }); m.barrel(0.4, 0, s * 0.35, 1.5, 0.11, 1.5); }).pop(); });
};
BUILD.kopule = k => {
  k.body(m => {
    pad(m, 3, 3, 0.12);
    m.mat(M.paint).cyl(0, 0.1, 0, 1.15, 0.4, { seg: 20, r2: 0.95, b: 0.07 });
    m.mat(M.blue).cyl(0, 0.5, 0, 0.82, 0.05, { seg: 20, b: 0 });
    m.mat(M.dark).cyl(0, 0.5, 0, 0.7, 0.36, { seg: 18, r2: 0.4 });
    m.mat(M.copper); for (let i = 0; i < 4; i++) m.cyl(0, 0.62 + i * 0.14, 0, 0.62 - i * 0.07, 0.07, { seg: 18 });
    m.ring(6, () => { m.mat(M.paint).box(1.2, 0.1, 0, 0.34, 1.0, 0.24, { b: 0.05, tx: 0.6, sx: -0.16 }); m.mat(M.light).pipe([[1.05, 1.08, 0], [0.86, 1.6, 0], [0.4, 1.95, 0]], 0.045, 7); m.mat(M.blue).dome(0.4, 1.96, 0, 0.07, { full: true, seg: 7, rings: 4 }); });
  });
  k.pump(0, 1.42, 0, 0.1, m => { m.mat(M.blue).dome(0, 0, 0, 0.26, { full: true, seg: 14, rings: 8 }); m.mat(M.brass).cyl(0, -0.04, 0, 0.34, 0.08, { seg: 18, open: true }); });
};

/* ───────────── Superweapons ───────────── */

BUILD.destnik = k => {
  k.body(m => { base2(m, 0.5); m.mat(M.paint).box(-0.62, 0.1, 0, 0.44, 0.7, 1.1, { b: 0.05 }); windows(m, -0.38, 0.4, -0.4, 0.4, 3, 0.14); m.mat(M.red).dome(-0.62, 0.8, 0.4, 0.05, { seg: 7 }); });
  k.spin(PK.SpinY, 0, 0.1, 0.58, 0, 0.5, m => { m.mat(M.dark).cyl(0, 0, 0, 0.56, 0.14, { seg: 18 }); m.ring(4, () => { m.push().yaw(Math.PI / 4).move(0.34, 0.1, 0).pitch(0.14); m.mat(M.paint).cyl(0, 0, 0, 0.17, 0.95, { seg: 12 }); m.mat(M.light).cyl(0, 0.94, 0, 0.12, 0.34, { seg: 11, r2: 0.01 }); m.mat(M.hazard).cyl(0, 0.7, 0, 0.175, 0.08, { seg: 12 }); m.pop(); }); });
  k.spin(PK.SpinY, 0, -0.62, 0.82, -0.3, 3, m => { m.mat(M.light).box(0, 0.06, 0, 0.05, 0.2, 0.5, { rz: -0.2 }); m.mat(M.dark).cyl(0, 0, 0, 0.03, 0.12, { seg: 6 }); });
};
BUILD.morana = k => {
  k.body(m => {
    pad(m, 4, 4, 0.16);
    m.mat(M.concrete).cyl(0, 0.12, 0, 1.55, 0.6, { seg: 24, r2: 1.4, b: 0.09 });
    m.mat(M.hazard).cyl(0, 0.7, 0, 1.24, 0.07, { seg: 24 });
    m.mat(M.dark).cyl(0, 0.72, 0, 1.02, 0.07, { seg: 24 });
    m.mat(M.hot).cyl(0, 0.785, 0, 0.92, 0.01, { seg: 22, b: 0 });
    m.ring(4, () => { m.push().yaw(Math.PI / 4); m.mat(M.paint).box(1.72, 0.12, 0, 0.46, 1.1, 0.5, { b: 0.07, tx: 0.7, tz: 0.8 }); m.mat(M.copper).pipe([[1.6, 0.8, 0.12], [1.3, 0.98, 0.1], [1.1, 0.76, 0.1]], 0.06); m.mat(M.red).dome(1.72, 1.24, 0, 0.07, { seg: 7 }); m.pop(); });
    m.mat(M.steel).mast(-1.3, 0.7, 0, 0.42, 0.3, 1.45, 4, 0.035);
    m.mat(M.paintDark).box(-1.3, 2.1, 0, 0.5, 0.16, 0.6, { b: 0.03 });
  });
  // The missile rises as the charge completes.
  k.pump(0, 0.1, 0, -1.6, m => { m.mat(M.light).cyl(0, 0, 0, 0.36, 1.5, { seg: 16 }); m.mat(M.red).cyl(0, 1.2, 0, 0.365, 0.1, { seg: 16, b: 0 }); m.mat(M.paint).cyl(0, 1.5, 0, 0.36, 0.7, { seg: 16, r2: 0.03 }); m.ring(4, () => m.mat(M.paint).box(0.42, 0, 0, 0.26, 0.5, 0.05, { tx: 0.3, sx: -0.08 })); });
};
BUILD.slunovrat = k => {
  k.body(m => {
    pad(m, 4, 4, 0.16);
    m.mat(M.concrete).cyl(0, 0.12, 0, 1.3, 0.4, { seg: 22, r2: 1.15 });
    m.mat(M.paint).both(s => m.prism([[-0.55, 0.5], [0.55, 0.5], [0.2, 2.25], [-0.2, 2.25]], s * 1.15 - 0.14, s * 1.15 + 0.14, 0.05));
    m.ring(4, () => { m.push().yaw(Math.PI / 4); m.mat(M.brass).cyl(1.75, 0.12, 0, 0.26, 0.8, { seg: 14 }); m.mat(M.lamp).cyl(1.75, 0.92, 0, 0.2, 0.05, { seg: 12 }); m.pop(); });
    m.mat(M.paintDark).box(-1.45, 0.12, 0, 0.7, 0.7, 1.2, { b: 0.06 });
    windows(m, -1.08, 0.4, -0.5, 0.5, 4, 0.18);
  });
  k.spin(PK.SpinY, 0, 0, 2.2, 0, 0.12, m => {
    m.push().pitch(-0.35 + Math.PI / 2 - 1.1);
    m.mat(M.dark).cyl(0, -0.16, 0, 0.5, 0.2, { seg: 18 });
    // Mirror petals
    m.ring(10, () => { m.mat(M.glass).box(0.98, 0.16, 0, 0.98, 0.045, 0.52, { rz: 0.32, tz: 1, b: 0.012 }); m.mat(M.brass).box(1.44, 0.34, 0, 0.09, 0.09, 0.66, { rz: 0.32, b: 0.015 }); m.mat(M.paint).box(0.6, 0.0, 0, 0.7, 0.06, 0.1, { rz: 0.25, b: 0.01 }); });
    m.mat(M.lamp).cyl(0, 0.06, 0, 0.42, 0.05, { seg: 18 });
    m.mat(M.light).ring(3, () => m.pipe([[0.8, 0.2, 0], [0.12, 1.25, 0]], 0.03, 5));
    m.mat(M.fire).dome(0, 1.26, 0, 0.17, { full: true, seg: 12, rings: 6 });
    m.pop();
  });
};
BUILD.krtek = k => {
  k.body(m => {
    pad(m, 4, 4, 0.16);
    m.mat(M.dark).cyl(0, 0.1, 0, 1.0, 0.1, { seg: 22 });
    m.mat(M.fire).cyl(0, 0.19, 0, 0.6, 0.015, { seg: 18, b: 0 });
    for (const a of [0, 1, 2]) { m.push().yaw((a * 2 * Math.PI) / 3 + Math.PI); m.mat(M.paint).prism([[0.95, 0.12], [1.75, 0.12], [0.62, 3.0], [0.34, 3.0]], -0.2, 0.2, 0.05); m.mat(M.hazard).box(1.36, 0.8, 0, 0.5, 0.18, 0.44, { b: 0.02, rz: -0.35 }); m.pop(); }
    m.mat(M.paint).cyl(0, 2.8, 0, 0.68, 0.42, { seg: 16, r2: 0.56, b: 0.06 });
    m.mat(M.copper).cyl(0, 3.2, 0, 0.42, 0.2, { seg: 14 });
    m.mat(M.red).dome(0, 3.42, 0, 0.09, { seg: 8 });
    m.mat(M.paintDark).box(1.35, 0.12, 1.35, 0.7, 0.66, 0.7, { b: 0.06 }).box(1.35, 0.12, -1.35, 0.7, 0.5, 0.7, { b: 0.06 });
    m.mat(M.brass).pipe([[1.35, 0.7, 1.2], [1.0, 1.6, 0.8], [0.5, 2.6, 0.4]], 0.08);
  });
  const g = k.pump(0, 1.0, 0, 0.42, m => { m.mat(M.light).cyl(0, 0.6, 0, 0.17, 1.5, { seg: 12 }); m.mat(M.gun).cyl(0, 0.42, 0, 0.46, 0.3, { seg: 16 }); });
  k.spin(PK.SpinY, g, 0, 0, 0, 4, m => { m.mat(M.gun).cyl(0, -0.62, 0, 0.05, 1.1, { seg: 12, r2: 0.42 }); m.mat(M.light); for (let i = 0; i < 9; i++) { const y = -0.5 + i * 0.105, r = 0.08 + i * 0.037; m.push().yaw(i * 0.8).box(r, y, 0, 0.14, 0.09, 0.1, { b: 0.012 }).box(-r, y, 0, 0.14, 0.09, 0.1, { b: 0.012 }).pop(); } });
};
BUILD.fallback = k => { k.body(m => { m.mat(M.paint).box(0, 0, 0, 0.8, 0.5, 0.6); }); };

/* ───────────── Props ───────────── */

PROPS.rockA = m => { m.mat(M.rock).rock(0, 0, 0, 0.62, 0.6, 1, 7); m.fine(() => m.rock(0.52, 0, 0.3, 0.3, 0.26, 2)); };
PROPS.rockB = m => { m.mat(M.rock).rock(0, 0, 0, 0.44, 0.95, 5, 6); m.rock(0.36, 0, -0.2, 0.3, 0.55, 8); };
PROPS.rockC = m => { m.mat(M.rock).rock(0, 0, 0, 0.9, 0.42, 12, 8); };
PROPS.scrap = m => { m.mat(M.rust).box(0, 0, 0, 0.7, 0.16, 0.5, { ry: 0.4, rz: 0.1 }).box(0.2, 0.12, 0.1, 0.5, 0.1, 0.3, { ry: 1.2, rx: 0.4 }); m.mat(M.dark).cyl(-0.3, 0.1, 0.3, 0.12, 0.6, { axis: 'x', seg: 9, ry: 0.7 }).wheel(0.3, 0.16, -0.3, 0.16, 0.1); m.mat(M.rust).pipe([[-0.2, 0, -0.3], [-0.1, 0.5, -0.2], [0.1, 0.62, -0.1]], 0.03); };
PROPS.pipe = m => { m.mat(M.rust).cyl(-0.9, 0.24, 0, 0.24, 1.8, { axis: 'x', seg: 14, open: true }); m.mat(M.steel).cyl(-0.55, 0.24, 0, 0.27, 0.1, { axis: 'x', seg: 14 }).cyl(0.45, 0.24, 0, 0.27, 0.1, { axis: 'x', seg: 14 }); };
PROPS.ruin = m => { m.mat(M.brick).box(0, -0.2, 0, 1.1, 0.7, 0.14, { b: 0.02 }).box(-0.5, -0.2, 0.4, 0.14, 1.1, 0.8, { b: 0.02 }).box(0.42, -0.2, 0.3, 0.14, 0.45, 0.5, { b: 0.02 }); m.mat(M.rust).pipe([[-0.2, 0, 0.3], [-0.16, 0.9, 0.34]], 0.035).pipe([[0.1, 0, 0.5], [0.3, 0.7, 0.4]], 0.03); m.mat(M.concrete).rock(0.1, 0, 0.35, 0.3, 0.2, 4); };
PROPS.pylon = m => { m.mat(M.rust).mast(0, 0, 0, 0.9, 0.24, 3.4, 5, 0.035); m.mat(M.steel).box(0, 2.9, 0, 0.1, 0.1, 2.0, { b: 0.02 }).box(0, 2.3, 0, 0.1, 0.1, 1.5, { b: 0.02 }); m.mat(M.dark); m.both(s => { m.cyl(0, 2.68, s * 0.9, 0.05, 0.22, { seg: 7 }); m.cyl(0, 2.1, s * 0.68, 0.05, 0.2, { seg: 7 }); }); };
PROPS.ore = m => { m.mat(M.oreDark).rock(0, -0.02, 0, 0.92, 0.16, 21, 9); m.mat(M.ore).rock(0.1, 0, 0.06, 0.34, 0.92, 22, 5).rock(-0.4, 0, -0.2, 0.25, 0.62, 23, 5).rock(0.46, 0, -0.36, 0.22, 0.52, 24, 5).rock(-0.26, 0, 0.5, 0.24, 0.56, 25, 5); m.mat(M.brass).rock(0.55, 0, 0.3, 0.16, 0.42, 26, 5).rock(-0.66, 0, 0.16, 0.14, 0.34, 27, 5).rock(0.02, 0, -0.56, 0.15, 0.4, 28, 5); };
PROPS.vent = m => { m.ring(9, i => m.mat(M.rock).rock(0.95, -0.05, 0, 0.36, 0.34 + (i % 3) * 0.12, 40 + i, 6)); m.mat(M.fire).cyl(0, 0.0, 0, 0.72, 0.03, { seg: 16, b: 0 }); m.mat(M.oreDark).rock(0.2, -0.02, 0.2, 0.3, 0.12, 60, 6); };
/* Plants */
const trunk = (m: Mesh, h: number, r: number, lean = 0.12): void => { m.pipe([[0, -0.1, 0], [lean * 0.5, h * 0.5, 0.04], [lean, h, 0]], r, 6); };
PROPS.stromA = m => { m.mat(M.wood); trunk(m, 1.5, 0.085); m.mat(M.leaf).rock(0.1, 1.0, 0, 0.72, 0.85, 71, 7).rock(0.48, 0.86, 0.3, 0.42, 0.55, 72, 6); m.mat(M.leaf2).rock(-0.2, 1.42, -0.12, 0.5, 0.66, 73, 6); };
PROPS.stromB = m => { m.mat(M.wood); trunk(m, 2.1, 0.095, -0.2); m.mat(M.leaf).rock(-0.2, 1.7, 0, 0.8, 0.52, 74, 7).rock(0.2, 1.15, -0.34, 0.5, 0.4, 75, 6); m.mat(M.leaf2).rock(-0.36, 1.1, 0.4, 0.42, 0.36, 76, 6); };
PROPS.kapradi = m => { m.mat(M.leaf2).ring(6, i => { const l = 0.42 + (i % 3) * 0.09; m.box(l * 0.55, 0.12, 0, l, 0.02, 0.16, { rz: 0.42, tx: 1, tz: 0.25, b: 0 }); m.box(l * 1.12, 0.22, 0, l * 0.5, 0.018, 0.11, { rz: -0.3, tz: 0.2, b: 0 }); }); };
PROPS.houba = m => { m.mat(M.bone).cyl(0, -0.05, 0, 0.05, 0.42, { seg: 6 }).cyl(0.2, -0.05, 0.12, 0.035, 0.24, { seg: 6 }).cyl(-0.14, -0.05, 0.16, 0.03, 0.18, { seg: 6 }); m.mat(M.shroom).dome(0, 0.34, 0, 0.21, { sy: 0.6, seg: 9, rings: 3 }).dome(0.2, 0.17, 0.12, 0.13, { sy: 0.6, seg: 8, rings: 2 }).dome(-0.14, 0.11, 0.16, 0.1, { sy: 0.6, seg: 7, rings: 2 }); };
PROPS.pahyl = m => { m.mat(M.wood); m.pipe([[0, -0.1, 0], [0.05, 0.7, 0.03], [0.22, 1.35, -0.05], [0.12, 1.8, 0.05]], 0.075, 6).pipe([[0.1, 0.85, 0], [0.45, 1.2, 0.2], [0.72, 1.3, 0.16]], 0.04, 5).pipe([[0.16, 1.1, 0], [-0.18, 1.45, -0.26], [-0.3, 1.8, -0.24]], 0.035, 5); m.fine(() => { m.pipe([[0.45, 1.2, 0.2], [0.52, 1.5, 0.32]], 0.02, 4).pipe([[-0.18, 1.45, -0.26], [-0.42, 1.5, -0.4]], 0.02, 4); }); };
PROPS.spalenec = m => { m.mat(M.char); m.pipe([[0, -0.1, 0], [0.06, 0.6, 0.02], [-0.05, 1.25, 0.06]], 0.08, 6).pipe([[0.05, 0.7, 0], [0.38, 1.1, 0.14]], 0.04, 5).pipe([[0, 0.95, 0], [-0.3, 1.2, -0.16]], 0.035, 5); };
/* Minerals */
PROPS.krystal = m => { m.mat(M.salt).rock(0, 0, 0, 0.24, 0.8, 81, 5).rock(0.26, 0, 0.1, 0.17, 0.5, 82, 5).rock(-0.2, 0, 0.2, 0.15, 0.42, 83, 5).rock(0.02, 0, -0.27, 0.16, 0.36, 84, 5); };
PROPS.siran = m => { m.mat(M.sulfur).rock(0, 0, 0, 0.3, 0.5, 85, 5).rock(0.3, 0, 0.14, 0.2, 0.34, 86, 5).rock(-0.26, 0, -0.1, 0.18, 0.28, 87, 5); m.mat(M.rock).rock(0.1, 0, -0.24, 0.34, 0.16, 88, 6); };
PROPS.ledovec = m => { m.mat(M.ice).rock(0, 0, 0, 0.3, 1.05, 91, 5).rock(0.3, 0, 0.16, 0.2, 0.62, 92, 5).rock(-0.26, 0, 0.12, 0.18, 0.5, 93, 5); };
PROPS.zebra = m => { m.mat(M.bone); for (let i = 0; i < 4; i++) { const x = -0.75 + i * 0.5, r = 0.62 - Math.abs(i - 1.4) * 0.09; m.both(s => m.pipe([[x, -0.05, s * r], [x + 0.03, r * 0.8, s * r * 0.92], [x + 0.08, r * 1.45, s * r * 0.35]], 0.045, 5)); } m.pipe([[-1.05, 0.72, 0], [0, 0.94, 0], [0.95, 0.78, 0]], 0.06, 5); };
/* What people left behind */
PROPS.auto = m => { m.mat(M.rust).prism([[-0.5, 0.1], [0.52, 0.1], [0.5, 0.26], [0.22, 0.29], [0.08, 0.44], [-0.26, 0.44], [-0.36, 0.29], [-0.5, 0.27]], -0.21, 0.21, 0.02); m.mat(M.dark).box(-0.09, 0.3, 0, 0.3, 0.12, 0.36, { b: 0.01, tx: 0.8 }); m.mat(M.rubber).both(s => m.wheel(0.32, 0.1, s * 0.2, 0.1, 0.07).wheel(-0.32, 0.1, s * 0.2, 0.1, 0.07)); };
PROPS.lampa = m => { m.mat(M.steel).pipe([[0, -0.1, 0], [0.02, 1.5, 0], [0.1, 1.72, 0], [0.46, 1.76, 0]], 0.03, 5).cyl(0, 0, 0, 0.09, 0.16, { seg: 7 }); m.mat(M.dark).box(0.52, 1.7, 0, 0.2, 0.06, 0.11, { b: 0.01 }); };
PROPS.zidka = m => { m.mat(M.concreteDark).box(-0.6, -0.2, 0, 1.5, 0.62, 0.13, { b: 0.02 }).box(0.55, -0.2, 0, 0.7, 0.98, 0.13, { b: 0.02 }).box(0.84, -0.2, 0.5, 0.13, 0.75, 1.0, { b: 0.02 }); m.mat(M.brick).rock(-0.3, 0, 0.34, 0.4, 0.2, 14, 7).rock(0.4, 0, -0.32, 0.3, 0.16, 15, 6); m.mat(M.rust).pipe([[0.4, 0.7, 0], [0.42, 1.12, 0.08]], 0.02, 4).pipe([[0.7, 0.7, 0], [0.66, 1.2, -0.06]], 0.02, 4); };
PROPS.sud = m => { m.mat(M.hazard).cyl(0, 0, 0, 0.14, 0.38, { seg: 10 }); m.mat(M.rust).cyl(0.34, 0.14, 0.1, 0.14, 0.38, { axis: 'z', seg: 10 }).cyl(-0.26, 0, 0.2, 0.14, 0.38, { seg: 10 }); };
PROPS.pneu = m => { m.mat(M.rubber).cyl(0, 0, 0, 0.26, 0.14, { seg: 12, open: true }).cyl(0.06, 0.13, 0.04, 0.26, 0.14, { seg: 12, open: true }).cyl(0.52, 0, 0.12, 0.22, 0.12, { seg: 11, open: true }); };
/* Landmarks: only where nobody can drive */
PROPS.blokA = m => { // Carcass of a tower block, bitten off at one corner
  const F = 5, W = 2.3, D = 1.5, H = 0.72; m.mat(M.concreteDark).box(0, -1.4, 0, W, 1.5, D, { b: 0.02 });
  for (let f = 0; f <= F; f++) { const cut = f > 2 ? (f - 2) * 0.34 : 0; m.mat(M.concrete).box(-cut / 2, f * H, 0, W - cut, 0.09, D - cut * 0.35, { b: 0.01 }); if (f === F) break; m.mat(M.concreteDark); for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const x = -W / 2 + 0.1 + (i * (W - 0.2)) / 3; if (x > W / 2 - cut - 0.12) continue; m.box(x, f * H + 0.08, s * (D / 2 - 0.09), 0.13, H - 0.06, 0.13, { b: 0.01 }); if (i < 3 && (i * 7 + f * 3 + (s > 0 ? 1 : 0)) % 4 && x + 0.5 < W / 2 - cut) m.mat(M.brick).box(x + (W - 0.2) / 6, f * H + 0.08, s * (D / 2 - 0.07), (W - 0.2) / 3 - 0.1, H * ((i + f) % 3 ? 0.48 : 0.86), 0.07, { b: 0 }).mat(M.concreteDark); } }
  m.mat(M.rust).pipe([[W / 2 - 1.05, F * H * 0.8, 0.4], [W / 2 - 0.7, F * H * 0.95, 0.5]], 0.025, 4).pipe([[W / 2 - 1.1, F * H * 0.8, -0.3], [W / 2 - 0.62, F * H * 0.86, -0.3]], 0.025, 4);
};
PROPS.blokB = m => { // Office tower leaning over
  m.push().pitch(0.12).roll(0.09); m.mat(M.concreteDark).box(0, -1.2, 0, 1.5, 5.6, 1.5, { b: 0.03 }); m.mat(M.dark); for (let f = 0; f < 7; f++) { m.box(0, 0.3 + f * 0.56, 0, 1.54, 0.3, 1.3, { b: 0 }).box(0, 0.3 + f * 0.56, 0, 1.3, 0.3, 1.54, { b: 0 }); } m.mat(M.concrete).box(0.1, 4.36, 0.1, 1.1, 0.34, 1.0, { b: 0.03, rz: 0.1 }); m.mat(M.rust).mast(-0.3, 4.4, -0.3, 0.26, 0.12, 1.5, 4, 0.025); m.pop();
};
PROPS.komin = m => { m.mat(M.brick).cyl(0, -1, 0, 0.62, 5.6, { seg: 14, r2: 0.36 }); m.mat(M.concrete).cyl(0, 4.5, 0, 0.43, 0.2, { seg: 14 }).cyl(0, 2.6, 0, 0.52, 0.1, { seg: 14 }); m.mat(M.char).cyl(0, 4.7, 0, 0.3, 0.03, { seg: 12, b: 0 }); m.mat(M.rust).pipe([[0.55, 0, 0], [0.4, 4.4, 0]], 0.03, 4); m.mat(M.brick).box(-0.9, -0.8, 0, 1.5, 1.5, 1.2, { b: 0.02 }); m.mat(M.rust).box(-0.9, 0.68, 0, 1.6, 0.1, 1.3, { b: 0.02, rx: 0.05 }); };
PROPS.vez = m => { // Mine head frame
  m.mat(M.rust).mast(0, -0.6, 0, 1.6, 0.8, 4.4, 5, 0.06); m.mat(M.steel).box(0, 3.7, 0, 1.2, 0.12, 1.1, { b: 0.02 }); m.both(s => m.mat(M.gun).cyl(0, 4.25, s * 0.24, 0.5, 0.08, { axis: 'z', seg: 18 })); m.mat(M.rust).pipe([[-2.2, -0.4, 0.3], [-0.4, 3.9, 0.3]], 0.07, 5).pipe([[-2.2, -0.4, -0.3], [-0.4, 3.9, -0.3]], 0.07, 5); m.mat(M.brick).box(-2.5, -0.8, 0, 1.3, 1.7, 1.4, { b: 0.02 }); m.mat(M.rust).box(-2.5, 0.88, 0, 1.44, 0.1, 1.56, { b: 0.02 }); };
PROPS.sila = m => { // Leaking storage tanks
  m.mat(M.rust).cyl(0, -0.6, 0, 0.95, 2.3, { seg: 18 }).dome(0, 1.68, 0, 0.95, { sy: 0.3, seg: 18, rings: 3 }); m.mat(M.steel).cyl(0, 0.4, 0, 0.98, 0.09, { seg: 18 }).cyl(0, 1.2, 0, 0.98, 0.09, { seg: 18 }); m.mat(M.light).cyl(1.75, -0.6, 0.5, 0.66, 1.7, { seg: 16 }).dome(1.75, 1.08, 0.5, 0.66, { sy: 0.35, seg: 16, rings: 3 }); m.mat(M.copper).pipe([[0.9, 1.0, 0.1], [1.3, 1.0, 0.25], [1.3, 0.2, 0.3], [1.2, -0.4, 0.3]], 0.08, 7); m.mat(M.hazard).cyl(0, 0.75, 0, 0.965, 0.16, { seg: 18, b: 0 }); };
PROPS.parabola = m => { m.mat(M.concrete).cyl(0, -0.6, 0, 0.8, 1.0, { seg: 12, r2: 0.6 }); m.mat(M.steel).mast(0, 0.3, 0, 0.7, 0.4, 1.3, 3, 0.05); m.push().move(0, 1.9, 0).pitch(0.7).mat(M.light); m.dome(0, 0.55, 0, 1.5, { sy: -0.38, seg: 20, rings: 4 }); m.mat(M.steel).ring(3, () => m.pipe([[1.2, 0.35, 0], [0.05, 1.25, 0]], 0.03, 4)); m.mat(M.red).dome(0, 1.22, 0, 0.09, { seg: 7 }); m.pop(); };
PROPS.obr = m => { // A giant that never got up again
  m.push().pitch(-0.28).roll(0.22); m.mat(M.rust).box(0, -0.7, 0, 3.0, 1.5, 1.9, { b: 0.14, tx: 0.86, tz: 0.8 }); m.mat(M.dark).box(0.3, 0.76, 0, 1.6, 0.6, 1.3, { b: 0.1, tx: 0.7 }); m.mat(M.char).cyl(0.9, 1.05, 0, 0.26, 2.6, { axis: 'x', seg: 12, rz: -0.1 }).cyl(-0.8, 0.8, 0.5, 0.2, 1.2, { seg: 9 }).cyl(-0.8, 0.8, -0.5, 0.2, 0.7, { seg: 9 }); m.mat(M.steel).ring(5, i => m.pipe([[1.1, 0.2 + i * 0.1, 0.8], [1.5, 0.55, 0.95]], 0.035, 4)); m.pop();
  m.mat(M.rust).pipe([[-0.9, 0.2, 1.1], [-1.5, 1.3, 2.0], [-2.1, -0.3, 2.7]], 0.2, 7).pipe([[1.2, 0.0, -1.0], [2.0, 0.9, -1.9], [2.6, -0.4, -2.4]], 0.2, 7); m.mat(M.dark).dome(-1.5, 1.3, 2.0, 0.32, { full: true, seg: 9, rings: 5 }).dome(2.0, 0.9, -1.9, 0.32, { full: true, seg: 9, rings: 5 }); };
PROPS.majak = m => { m.mat(M.rock).rock(0, -0.5, 0, 1.1, 0.9, 61, 9); m.mat(M.salt).cyl(0, 0.1, 0, 0.5, 1.1, { seg: 14, r2: 0.45 }).cyl(0, 2.2, 0, 0.4, 1.0, { seg: 14, r2: 0.34 }); m.mat(M.patina).cyl(0, 1.2, 0, 0.45, 1.0, { seg: 14, r2: 0.4 }); m.mat(M.steel).cyl(0, 3.2, 0, 0.5, 0.08, { seg: 14 }); m.mat(M.lamp).cyl(0, 3.28, 0, 0.2, 0.36, { seg: 10 }); m.mat(M.patina).cyl(0, 3.64, 0, 0.34, 0.3, { seg: 12, r2: 0.03 }); };
PROPS.vrak = m => { // Ship that ran aground
  m.push().roll(0.32).pitch(0.07); m.mat(M.rust).prism([[-2.3, 0.35], [-2.1, -0.5], [1.9, -0.5], [2.7, 0.55], [-2.2, 0.55]], -0.62, 0.62, 0.05); m.mat(M.dark).box(-0.1, 0.52, 0, 4.2, 0.05, 1.0, { b: 0.01 }); m.mat(M.light).box(-1.4, 0.55, 0, 0.9, 0.7, 0.8, { b: 0.03 }); m.mat(M.glass).box(-0.98, 0.9, 0, 0.1, 0.2, 0.66, { b: 0.01 }); m.mat(M.rust).cyl(-1.6, 1.2, 0, 0.2, 0.6, { seg: 10 }).box(0.6, 0.55, 0, 0.9, 0.22, 0.66, { b: 0.02 }); m.mat(M.steel).pipe([[1.3, 0.5, 0], [1.25, 1.9, 0]], 0.04, 5).pipe([[1.25, 1.7, 0], [2.5, 0.6, 0]], 0.015, 4); m.pop(); };
PROPS.plosina = m => { m.mat(M.rust).both(s => m.cyl(0.8, -1.6, s * 0.8, 0.13, 2.9, { seg: 8 }).cyl(-0.8, -1.6, s * 0.8, 0.13, 2.9, { seg: 8 })); m.mat(M.steel).box(0, 1.2, 0, 2.2, 0.16, 2.2, { b: 0.03 }); m.mat(M.rust).box(-0.5, 1.36, 0.3, 0.9, 0.7, 1.1, { b: 0.03 }); m.mat(M.rust).mast(0.5, 1.36, -0.4, 0.7, 0.24, 2.1, 4, 0.035); m.mat(M.hazard).box(0, 1.36, 1.05, 2.1, 0.12, 0.06, { b: 0.01 }); };
PROPS.boje = m => { m.mat(M.rust).cyl(0, -0.2, 0, 0.26, 0.3, { seg: 10 }).cyl(0, 0.1, 0, 0.2, 0.55, { seg: 8, r2: 0.06 }); m.mat(M.red).dome(0, 0.66, 0, 0.07, { seg: 7 }); };
PROPS.shell = m => { m.mat(M.brass).cyl(-0.12, 0, 0, 0.045, 0.16, { axis: 'x', seg: 7 }); m.mat(M.hot).cyl(0.04, 0, 0, 0.045, 0.1, { axis: 'x', seg: 7, r2: 0.005 }); };
PROPS.bigshell = m => { m.mat(M.gun).cyl(-0.3, 0, 0, 0.16, 0.4, { axis: 'x', seg: 10 }); m.mat(M.hot).cyl(0.1, 0, 0, 0.16, 0.3, { axis: 'x', seg: 10, r2: 0.02 }); };
PROPS.missile = m => { m.mat(M.light).cyl(-0.2, 0, 0, 0.045, 0.32, { axis: 'x', seg: 8 }); m.mat(M.red).cyl(0.12, 0, 0, 0.045, 0.12, { axis: 'x', seg: 8, r2: 0.005 }); m.mat(M.dark).box(-0.18, -0.09, 0, 0.09, 0.18, 0.012, { b: 0 }).box(-0.18, -0.006, 0, 0.09, 0.012, 0.18, { b: 0 }); m.mat(M.fire).cyl(-0.22, 0, 0, 0.035, 0.02, { axis: 'x', seg: 7 }); };
PROPS.bomb = m => { m.mat(M.dark).cyl(-0.12, 0, 0, 0.08, 0.2, { axis: 'x', seg: 9 }); m.cyl(0.08, 0, 0, 0.08, 0.12, { axis: 'x', seg: 9, r2: 0.01 }); m.mat(M.hazard).cyl(-0.06, 0, 0, 0.083, 0.03, { axis: 'x', seg: 9 }); m.mat(M.steel).box(-0.18, -0.1, 0, 0.1, 0.2, 0.01, { b: 0 }).box(-0.18, -0.005, 0, 0.1, 0.01, 0.2, { b: 0 }); };
PROPS.nuke = m => { m.mat(M.light).cyl(-1.3, 0, 0, 0.36, 1.9, { axis: 'x', seg: 16 }); m.mat(M.red).cyl(0.3, 0, 0, 0.365, 0.12, { axis: 'x', seg: 16, b: 0 }); m.mat(M.paintDark).cyl(0.6, 0, 0, 0.36, 0.8, { axis: 'x', seg: 16, r2: 0.03 }); for (let i = 0; i < 4; i++) m.push().roll((i * Math.PI) / 2).mat(M.steel).box(-1.1, 0.3, 0, 0.5, 0.42, 0.05, { tx: 0.4, sx: -0.1 }).pop(); m.mat(M.fire).cyl(-1.34, 0, 0, 0.26, 0.05, { axis: 'x', seg: 14 }); };
PROPS.pod = m => { m.mat(M.dark).cyl(0, 0, 0, 0.5, 0.3, { seg: 10, r2: 0.62 }); m.mat(M.steel).cyl(0, 0.3, 0, 0.62, 0.9, { seg: 10, r2: 0.36 }); m.mat(M.hot).cyl(0, -0.02, 0, 0.42, 0.03, { seg: 10 }); };
PROPS.chunk = m => { m.mat(M.dark).box(0, -0.08, 0, 0.22, 0.12, 0.16, { rz: 0.3, tx: 0.7 }); m.mat(M.rust).box(0.06, 0, 0.03, 0.12, 0.05, 0.12, { rx: 0.4 }); };
/** Letters of the title: straight beams only. Drawn upright facing +X, reading from -Z to +Z... seen from the front. */
const bar = (m: Mesh, y0: number, z0: number, y1: number, z1: number, t: number): void => {
  const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz), a = Math.atan2(dz, dy);
  m.push().move(0, y0, z0).roll(a).box(0, -t * 0.12, 0, t * 1.1, l + t * 0.24, t, { b: t * 0.16 }).pop();
};
const LET: Record<string, [number, number, number, number][]> = {
  V: [[1, -0.36, 0, 0], [0, 0, 1, 0.36]],
  Y: [[1, -0.36, 0.48, 0], [0.48, 0, 1, 0.36], [0, 0, 0.5, 0], [1.16, 0.02, 1.36, 0.18]],
  H: [[0, -0.32, 1, -0.32], [0, 0.32, 1, 0.32], [0.5, -0.32, 0.5, 0.32]],
  E: [[0, -0.27, 1, -0.27], [0.03, -0.27, 0.03, 0.27], [0.5, -0.27, 0.5, 0.18], [0.97, -0.27, 0.97, 0.27]],
  N: [[0, -0.33, 1, -0.33], [0, 0.33, 1, 0.33], [1, -0.33, 0, 0.33], [1.36, -0.16, 1.16, 0], [1.16, 0, 1.36, 0.16]],
};
for (const [k, seg] of Object.entries(LET)) PROPS['let' + k] = m => { m.mat(M.steel); for (const [y0, z0, y1, z1] of seg) bar(m, y0, -z0, y1, -z1, 0.17); };
