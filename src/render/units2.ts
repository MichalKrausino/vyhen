// Second generation of machines: swarm, charges, lasers, frost, mines, drones, super tank, blades, submarine.
import { Mesh, M } from './mesh.js';
import { BUILD, PK, PROPS } from './kit.js';

const lamps = (m: Mesh, x: number, y: number, z: number, r = 0.045): void => { m.fine(() => m.both(s => { m.mat(M.lamp).cyl(x, y, z * s, r, 0.03, { axis: 'x', seg: 8 }); })); };
const stack = (m: Mesh, x: number, y: number, z: number, r: number, h: number): void => {
  m.mat(M.dark).cyl(x, y, z, r, h, { r2: r * 0.85, seg: 9 });
  m.fine(() => { m.mat(M.rust).cyl(x, y + h - 0.03, z, r * 1.15, 0.045, { seg: 9 }); m.mat(M.hot).cyl(x, y + h + 0.004, z, r * 0.6, 0.015, { seg: 8 }); });
};
const hatch = (m: Mesh, x: number, y: number, z: number, r: number): void => { m.fine(() => { m.mat(M.steel).cyl(x, y, z, r, 0.04, { seg: 12 }); m.mat(M.dark).box(x - r * 0.7, y + 0.03, z, 0.05, 0.03, r); }); };
const antenna = (m: Mesh, x: number, y: number, z: number, h: number): void => { m.fine(() => { m.mat(M.dark).cyl(x, y, z, 0.012, h, { seg: 4, b: 0 }); m.mat(M.red).dome(x, y + h, z, 0.022, { full: true, seg: 6, rings: 3 }); }); };
const pi = Math.PI;

/* ───────────── Land ───────────── */

BUILD.blecha = k => {
  k.body(m => {
    // Hunched back, big hind wheels: always about to jump.
    m.both(s => { m.wheel(-0.13, 0.15, s * 0.19, 0.15, 0.1); m.wheel(0.2, 0.09, s * 0.15, 0.09, 0.07); });
    m.mat(M.paint).prism([[-0.27, 0.12], [0.24, 0.09], [0.31, 0.15], [0.1, 0.29], [-0.16, 0.34], [-0.29, 0.24]], -0.12, 0.12, 0.03, 0.8);
    m.mat(M.hot).box(0.245, 0.17, 0, 0.05, 0.035, 0.12, { rz: 0.7 });
    m.fine(() => m.both(s => m.mat(M.light).pipe([[-0.2, 0.3, s * 0.07], [-0.36, 0.4, s * 0.1], [-0.42, 0.28, s * 0.1]], 0.016, 4)));
  });
  k.turret(0, m => { m.mat(M.dark).cyl(-0.02, -0.02, 0, 0.07, 0.05, { seg: 8 }); m.mat(M.gun).both(s => m.barrel(0.0, 0.05, s * 0.028, 0.26, 0.015, 1.6)); });
};

BUILD.petarda = k => {
  k.body(m => {
    // A keg of explosive between two spiked wheels.
    m.both(s => { m.wheel(0.02, 0.27, s * 0.34, 0.27, 0.1); m.mat(M.steel).push().move(0.02, 0.27, s * 0.34).roll(0); for (let i = 0; i < 8; i++) m.push().pitch((i * pi) / 4).box(0.29, -0.03, 0, 0.09, 0.06, 0.07, { tx: 0.4, b: 0.006 }).pop(); m.pop(); });
    m.mat(M.hazard).cyl(0.02, 0.29, -0.25, 0.235, 0.5, { axis: 'z', seg: 14 });
    m.mat(M.paint).cyl(0.02, 0.29, -0.14, 0.248, 0.28, { axis: 'z', seg: 14 });
    m.mat(M.steel).box(-0.26, 0.14, 0, 0.3, 0.07, 0.3, { rz: 0.24 }).cyl(-0.42, 0.075, -0.03, 0.075, 0.06, { axis: 'z', seg: 8 });
    m.mat(M.dark).cyl(0.02, 0.52, 0, 0.07, 0.08, { seg: 9 });
    m.mat(M.red).dome(0.02, 0.6, 0, 0.055, { seg: 8 });
    m.fine(() => { m.mat(M.copper).pipe([[0.02, 0.56, 0.05], [0.16, 0.62, 0.1], [0.24, 0.44, 0.14]], 0.016, 4); m.mat(M.lamp).both(s => m.cyl(0.24, 0.3, s * 0.1, 0.03, 0.03, { axis: 'x', seg: 7 })); });
  });
};

BUILD.rosomak = k => {
  k.body(m => {
    m.both(s => { for (const x of [0.62, 0.22, -0.2, -0.6]) m.wheel(x, 0.2, s * 0.42, 0.2, 0.17); m.mat(M.paintDark).box(0, 0.33, s * 0.42, 1.5, 0.05, 0.2, { b: 0.015 }); });
    m.mat(M.dark).box(0, 0.18, 0, 1.5, 0.12, 0.5);
    m.mat(M.paint).prism([[-0.84, 0.26], [0.7, 0.24], [0.96, 0.38], [0.44, 0.64], [-0.8, 0.62]], -0.37, 0.37, 0.05, 0.84);
    m.mat(M.window).box(0.69, 0.47, 0, 0.03, 0.09, 0.42, { rz: 1.1 });
    m.mat(M.dark).grille(-0.58, 0.62, 0, 0.3, 0.44, 6);
    m.both(s => { m.mat(M.steel).box(-0.3, 0.42, s * 0.39, 0.5, 0.14, 0.06, { b: 0.015 }); m.mat(M.rust).cyl(-0.86, 0.42, s * 0.24, 0.05, 0.16, { axis: 'x', seg: 8 }); });
    m.mat(M.hazard).box(0.93, 0.3, 0, 0.04, 0.07, 0.5, { rz: 0.5, b: 0.008 });
    lamps(m, 0.93, 0.42, 0.24);
  });
  k.turret(0, m => {
    m.mat(M.dark).cyl(0, -0.1, 0, 0.25, 0.08, { seg: 14 });
    m.mat(M.paint).prism([[-0.34, -0.02], [0.26, -0.02], [0.38, 0.08], [0.16, 0.21], [-0.3, 0.21]], -0.23, 0.23, 0.04, 0.74);
    m.both(s => m.mat(M.paintDark).box(-0.06, 0.0, s * 0.26, 0.34, 0.13, 0.09, { b: 0.02 }));
    hatch(m, -0.14, 0.21, 0.06, 0.075);
    antenna(m, -0.28, 0.2, -0.12, 0.4);
  });
  k.gun(0, 0.09, m => { m.mat(M.gun).box(0.34, 0.03, 0, 0.16, 0.11, 0.13, { b: 0.02 }); m.barrel(0.36, 0.085, 0, 0.62, 0.03, 1.9); });
};

BUILD.kobra = k => {
  k.body(m => {
    m.both(s => { m.tread(-0.86, 0.84, s * 0.52, 0.26, 0.36, 7); m.mat(M.paint).box(-0.02, 0.36, s * 0.52, 1.6, 0.06, 0.3, { b: 0.02 }); });
    m.mat(M.paint).prism([[-0.84, 0.18], [0.76, 0.15], [0.94, 0.28], [0.46, 0.5], [-0.82, 0.48]], -0.39, 0.39, 0.05);
    m.both(s => { m.mat(M.copper).cyl(-0.6, 0.52, s * 0.18, 0.11, 0.42, { axis: 'x', seg: 12 }); m.mat(M.dark).cyl(-0.5, 0.52, s * 0.18, 0.125, 0.05, { axis: 'x', seg: 12 }); m.cyl(-0.34, 0.52, s * 0.18, 0.125, 0.05, { axis: 'x', seg: 12 }); });
    lamps(m, 0.88, 0.3, 0.3);
  });
  k.turret(0, m => {
    m.mat(M.dark).cyl(0, -0.2, 0, 0.32, 0.12, { seg: 18 });
    // The hood: two cooling wings spread behind the lens.
    m.mat(M.paint).prism([[-0.3, -0.1], [0.3, -0.1], [0.46, 0.02], [0.24, 0.16], [-0.26, 0.18]], -0.2, 0.2, 0.04, 0.8);
    m.both(s => {
      m.mat(M.paint).push().move(-0.16, 0.02, s * 0.16).yaw(s * 0.34).roll(s * -0.3).box(-0.06, 0, s * 0.24, 0.5, 0.07, 0.42, { tx: 0.62, tz: 0.9, b: 0.02 }).mat(M.dark).box(-0.06, 0.07, s * 0.24, 0.34, 0.02, 0.3, { b: 0.004 });
      m.fine(() => { m.mat(M.hot); for (let i = 0; i < 4; i++) m.box(-0.18 + i * 0.08, 0.085, s * 0.24, 0.025, 0.014, 0.28, { b: 0 }); });
      m.pop();
    });
    m.mat(M.brass).cyl(0.26, 0.05, 0, 0.13, 0.12, { axis: 'x', seg: 14, r2: 0.105 });
    m.mat(M.gun).cyl(0.36, 0.05, 0, 0.09, 0.3, { axis: 'x', seg: 12 });
    m.mat(M.light).cyl(0.48, 0.05, 0, 0.115, 0.05, { axis: 'x', seg: 12 }).cyl(0.62, 0.05, 0, 0.13, 0.09, { axis: 'x', seg: 14, r2: 0.15 });
    m.mat(M.fire).cyl(0.712, 0.05, 0, 0.115, 0.02, { axis: 'x', seg: 14 });
  });
};

BUILD.namraza = k => {
  k.body(m => {
    m.both(s => { m.tread(-0.76, 0.74, s * 0.46, 0.24, 0.34, 6); m.mat(M.paint).box(0, 0.33, s * 0.46, 1.4, 0.05, 0.27, { b: 0.015 }); });
    m.mat(M.paint).prism([[0.12, 0.2], [0.66, 0.18], [0.82, 0.32], [0.54, 0.58], [0.12, 0.58]], -0.34, 0.34, 0.045);
    m.mat(M.window).box(0.68, 0.42, 0, 0.03, 0.14, 0.46, { rz: 0.82 });
    m.mat(M.dark).box(-0.32, 0.2, 0, 0.9, 0.18, 0.64);
    // Coolant bottles under rime
    m.both(s => { m.mat(M.ice).push().move(-0.34, 0.52, s * 0.19); m.cyl(-0.28, 0, 0, 0.18, 0.5, { axis: 'x', seg: 14 }); m.push().move(-0.28, 0, 0).pitch(pi / 2).dome(0, 0, 0, 0.18, { sy: 0.6, seg: 14, rings: 3 }).pop(); m.push().move(0.22, 0, 0).pitch(-pi / 2).dome(0, 0, 0, 0.18, { sy: 0.6, seg: 14, rings: 3 }).pop(); m.mat(M.steel).cyl(-0.17, 0, 0, 0.192, 0.05, { axis: 'x', seg: 14 }).cyl(0.08, 0, 0, 0.192, 0.05, { axis: 'x', seg: 14 }); m.pop(); });
    m.mat(M.blue).box(-0.34, 0.7, 0, 0.5, 0.03, 0.05, { b: 0.006 });
    m.fine(() => { m.mat(M.light).pipe([[-0.06, 0.6, 0.18], [0.06, 0.72, 0.1], [0.1, 0.62, 0.02]], 0.03, 5); });
    lamps(m, 0.78, 0.32, 0.24);
  });
  k.turret(0, m => {
    m.mat(M.dark).cyl(0, -0.12, 0, 0.23, 0.12, { seg: 14 });
    m.mat(M.paint).dome(0, 0, 0, 0.23, { sy: 0.8, seg: 14 });
    m.mat(M.light).cyl(0.12, 0.07, 0, 0.065, 0.42, { axis: 'x', seg: 12 });
    m.mat(M.ice).cyl(0.42, 0.07, 0, 0.07, 0.2, { axis: 'x', seg: 12, r2: 0.13 });
    m.mat(M.blue).cyl(0.605, 0.07, 0, 0.1, 0.02, { axis: 'x', seg: 12 });
  });
};

BUILD.jezek = k => {
  k.body(m => {
    m.both(s => { m.tread(-0.76, 0.24, s * 0.42, 0.24, 0.34, 5); m.wheel(0.56, 0.2, s * 0.4, 0.2, 0.16); });
    m.mat(M.dark).box(-0.05, 0.18, 0, 1.4, 0.14, 0.56);
    m.mat(M.paint).prism([[0.2, 0.28], [0.8, 0.28], [0.84, 0.46], [0.6, 0.76], [0.2, 0.76]], -0.35, 0.35, 0.045);
    m.mat(M.window).box(0.72, 0.52, 0, 0.03, 0.2, 0.54, { rz: 0.7 });
    // Hopper full of mines
    m.mat(M.steel).box(-0.32, 0.32, 0, 0.92, 0.12, 0.76, { b: 0.03 });
    m.mat(M.paint).both(s => m.box(-0.32, 0.42, s * 0.36, 0.92, 0.24, 0.06, { b: 0.015 }));
    m.mat(M.gun); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { m.mat(M.gun).cyl(-0.62 + i * 0.29, 0.44, -0.15 + j * 0.3, 0.13, 0.1, { seg: 11 }).cyl(-0.56 + i * 0.29, 0.54, -0.12 + j * 0.26, 0.12, 0.09, { seg: 11 }); m.mat(M.red).dome(-0.56 + i * 0.29, 0.63, -0.12 + j * 0.26, 0.03, { seg: 6 }); }
    // Chute at the back, steel hedgehogs on the sides
    m.mat(M.hazard).push().move(-0.82, 0.3, 0).pitch(0.7).box(-0.14, -0.02, 0, 0.4, 0.05, 0.42, { b: 0.012 }).pop();
    m.fine(() => m.both(s => { m.mat(M.rust).push().move(-0.3, 0.5, s * 0.46); for (const a of [0.7, -0.7]) m.push().pitch(a).box(0, -0.02, 0, 0.5, 0.05, 0.05, { b: 0.008 }).pop(); m.pop(); }));
    lamps(m, 0.83, 0.38, 0.26);
    antenna(m, 0.3, 0.76, -0.26, 0.4);
  });
};

BUILD.kudlanka = k => {
  k.body(m => {
    // Abdomen, raised chest, triangular head
    m.mat(M.paint).push().move(-0.5, 0.86, 0).pitch(-0.22).cyl(-0.55, 0, 0, 0.12, 0.62, { axis: 'x', seg: 10, r2: 0.25 }).pop();
    m.mat(M.dark).cyl(-0.02, 0.72, 0, 0.2, 0.2, { seg: 12 });
    m.mat(M.paint).prism([[-0.24, 0.76], [0.16, 0.8], [0.46, 1.2], [0.36, 1.46], [0.1, 1.36], [-0.22, 1.08]], -0.2, 0.2, 0.05, 0.76);
    m.mat(M.paintDark).prism([[0.3, 1.4], [0.62, 1.42], [0.8, 1.54], [0.56, 1.72], [0.32, 1.66]], -0.18, 0.18, 0.04, 0.5);
    m.both(s => { m.mat(M.fire).box(0.6, 1.58, s * 0.13, 0.12, 0.08, 0.05, { b: 0.01, ry: s * 0.4 }); m.fine(() => m.mat(M.light).pipe([[0.44, 1.7, s * 0.06], [0.62, 1.98, s * 0.16], [0.92, 2.04, s * 0.2]], 0.012, 4)); m.mat(M.rust).cyl(-0.3, 1.02, s * 0.12, 0.045, 0.26, { seg: 8 }); });
    m.mat(M.hot).box(-0.23, 0.98, 0, 0.03, 0.12, 0.2);
  });
  for (const s of [1, -1]) k.claw(s, 0.3, 1.22, s * 0.3, m => {
    // Folded arm with a long blade
    m.mat(M.dark).cyl(0, -0.02, -0.07, 0.1, 0.14, { axis: 'z', seg: 10 });
    m.mat(M.paint).push().pitch(0.5).box(0.26, -0.06, 0, 0.5, 0.13, 0.12, { b: 0.03 }).pop();
    m.mat(M.dark).cyl(0.5, 0.26, -0.06, 0.085, 0.12, { axis: 'z', seg: 9 });
    m.push().move(0.5, 0.26, 0).pitch(-0.42).mat(M.light).prism([[-0.12, -0.05], [0.36, -0.16], [0.86, -0.12], [1.06, 0.08], [0.72, 0.1], [0.3, 0.12], [-0.1, 0.1]], -0.03, 0.03, 0.012);
    m.mat(M.fire).prism([[0.02, -0.1], [0.36, -0.185], [0.84, -0.145], [1.02, 0.02], [0.82, -0.1], [0.36, -0.14]], -0.012, 0.012, 0.002).mat(M.paintDark).box(0.2, 0.0, 0, 0.5, 0.08, 0.09, { b: 0.015 }).pop();
  });
  let i = 0;
  for (const s of [1, -1]) for (const f of [1, -1]) {
    const ph = (i++ + (s > 0 ? 0 : 1)) % 2;
    k.leg({ hx: f * 0.12 - 0.08, hy: 0.84, hz: s * 0.18, fx: f * 0.62 - 0.12, fz: s * 0.74, l1: 0.66, l2: 0.95, ph }, m => { m.mat(M.paintDark).box(0.32, -0.055, 0, 0.62, 0.11, 0.1, { b: 0.025 }); m.mat(M.light).cyl(0, 0, -0.07, 0.075, 0.14, { axis: 'z', seg: 9 }); }, m => { m.mat(M.dark).cyl(0, 0, -0.06, 0.06, 0.12, { axis: 'z', seg: 9 }); m.mat(M.steel).cyl(0, 0, 0, 0.055, 0.95, { axis: 'x', seg: 7, r2: 0.018 }); });
  }
};

BUILD.ul = k => {
  k.body(m => {
    m.both(s => { m.tread(-1.0, 0.94, s * 0.56, 0.28, 0.42, 7); m.mat(M.paint).box(-0.02, 0.42, s * 0.56, 1.8, 0.06, 0.32, { b: 0.02 }); });
    m.mat(M.paint).prism([[-0.98, 0.2], [0.84, 0.18], [1.02, 0.34], [0.74, 0.62], [-0.96, 0.56]], -0.43, 0.43, 0.05);
    m.mat(M.window).box(0.87, 0.46, 0, 0.03, 0.15, 0.6, { rz: 0.82 });
    m.both(s => stack(m, -0.9, 0.52, s * 0.34, 0.055, 0.3));
    lamps(m, 0.97, 0.36, 0.34, 0.05);
  });
  k.spin(PK.SpinY, 0, 0.5, 0.68, 0.24, 1.8, m => { m.mat(M.dark).cyl(0, 0, 0, 0.03, 0.16, { seg: 7 }); m.mat(M.light).box(0, 0.15, 0, 0.05, 0.13, 0.36, { rz: -0.2 }); });
  k.turret(0, m => {
    m.mat(M.dark).cyl(0, -0.36, 0, 0.36, 0.12, { seg: 16 });
    // Honeycomb leaning back
    m.push().move(-0.02, -0.18, 0).pitch(0.5);
    m.mat(M.paint).box(0, -0.02, 0, 0.62, 0.62, 0.92, { b: 0.06 });
    m.mat(M.hazard).box(0.315, -0.02, 0, 0.02, 0.05, 0.9, { b: 0.004 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - (r % 2); c++) { const y = 0.12 + r * 0.175, z = -0.315 + (r % 2) * 0.105 + c * 0.21; m.mat(M.dark).cyl(0.3, y, z, 0.1, 0.05, { axis: 'x', seg: 6 }); m.mat(M.fire).cyl(0.352, y, z, 0.06, 0.012, { axis: 'x', seg: 6 }); }
    m.pop();
  });
};

BUILD.buldok = k => {
  k.body(m => {
    m.both(s => {
      m.tread(0.06, 1.36, s * 0.82, 0.44, 0.6, 4);
      m.tread(-1.36, -0.06, s * 0.82, 0.44, 0.6, 4);
      m.mat(M.paint).box(0.68, 0.56, s * 0.84, 1.26, 0.12, 0.5, { b: 0.035 }).box(-0.68, 0.56, s * 0.84, 1.26, 0.12, 0.5, { b: 0.035 });
      m.mat(M.paintDark).box(0, 0.3, s * 1.06, 2.5, 0.3, 0.06, { b: 0.02 });
      m.mat(M.hazard).box(1.33, 0.6, s * 0.84, 0.04, 0.09, 0.44, { b: 0.01 });
      stack(m, -1.22, 0.7, s * 0.42, 0.08, 0.36);
    });
    m.mat(M.paint).prism([[-1.34, 0.3], [1.14, 0.24], [1.46, 0.5], [0.96, 0.86], [-1.26, 0.86]], -0.62, 0.62, 0.075);
    m.mat(M.dark).grille(-0.94, 0.855, 0, 0.5, 0.86, 8, 0.045);
    // Jaw
    m.mat(M.steel).box(1.4, 0.24, 0, 0.16, 0.32, 1.12, { rz: 0.3, b: 0.04 }); m.mat(M.light); for (let i = 0; i < 5; i++) m.box(1.5, 0.22, -0.42 + i * 0.21, 0.1, 0.2, 0.09, { tx: 0.3, b: 0.012 });
    lamps(m, 1.3, 0.62, 0.42, 0.07);
  });
  k.turret(0, m => {
    m.mat(M.dark).cyl(0, -0.16, 0, 0.62, 0.14, { seg: 22 });
    m.mat(M.paint).prism([[-0.86, -0.02], [0.52, -0.02], [0.8, 0.16], [0.44, 0.46], [-0.76, 0.46]], -0.58, 0.58, 0.075, 0.82);
    m.mat(M.gun).box(0.68, 0.02, 0, 0.26, 0.28, 0.78, { b: 0.05 });
    m.both(s => { m.mat(M.paintDark).push().move(-0.2, 0.16, s * 0.74).pitch(0.2).box(0, -0.06, 0, 0.72, 0.34, 0.3, { b: 0.04 }).fine(() => { for (const y of [0.04, 0.18]) for (const z of [-0.07, 0.07]) { m.mat(M.dark).cyl(0.36, y, z, 0.055, 0.02, { axis: 'x', seg: 8 }); m.mat(M.hot).cyl(0.375, y, z, 0.034, 0.012, { axis: 'x', seg: 7 }); } }).pop(); });
    hatch(m, -0.3, 0.46, -0.22, 0.15);
    m.mat(M.brass).box(-0.1, 0.46, 0.16, 0.42, 0.04, 0.12);
    antenna(m, -0.72, 0.44, 0.36, 0.6);
  });
  k.gun(0, 0.28, m => { m.mat(M.gun).both(s => { m.barrel(0.66, 0.16, s * 0.26, 1.14, 0.085, 1.5); m.mat(M.steel).cyl(1.05, 0.16, s * 0.26, 0.115, 0.14, { axis: 'x', seg: 10 }).mat(M.gun); }); });
};

/* ───────────── Air ───────────── */

BUILD.lisaj = k => {
  k.body(m => {
    // One broad pair of moth wings with coils along the edge
    m.mat(M.paint).prism([[-0.5, -0.07], [0.34, -0.08], [0.66, 0.0], [0.3, 0.12], [-0.46, 0.1]], -0.15, 0.15, 0.045, 0.6);
    m.mat(M.glass).prism([[0.2, 0.06], [0.52, 0.03], [0.34, 0.15], [0.2, 0.16]], -0.08, 0.08, 0.02, 0.7);
    m.both(s => {
      m.mat(M.paint).box(-0.02, -0.03, s * 0.5, 0.74, 0.05, 0.76, { b: 0.015, ry: s * 0.3, tx: 0.98 });
      m.mat(M.paintDark).box(-0.36, -0.03, s * 0.44, 0.34, 0.045, 0.6, { b: 0.012, ry: s * -0.24 });
      m.mat(M.paint).box(-0.22, -0.025, s * 0.92, 0.36, 0.04, 0.2, { b: 0.012, ry: s * 0.6 });
      m.mat(M.blue).box(0.24, -0.005, s * 0.5, 0.05, 0.035, 0.72, { b: 0.006, ry: s * 0.3 });
      // Eyes on the wings
      m.mat(M.dark).cyl(-0.06, 0.02, s * 0.52, 0.15, 0.03, { seg: 14 }); m.mat(M.copper).cyl(-0.06, 0.045, s * 0.52, 0.115, 0.02, { seg: 14 }); m.mat(M.blue).cyl(-0.06, 0.062, s * 0.52, 0.06, 0.016, { seg: 10 });
      m.mat(M.gun).cyl(-0.56, 0.02, s * 0.1, 0.075, 0.3, { axis: 'x', seg: 10 }); m.mat(M.fire).cyl(-0.575, 0.02, s * 0.1, 0.055, 0.02, { axis: 'x', seg: 9 });
      m.fine(() => m.mat(M.light).pipe([[0.58, 0.05, s * 0.04], [0.8, 0.14, s * 0.16], [0.9, 0.13, s * 0.3]], 0.012, 4));
    });
    m.mat(M.dark).box(-0.04, -0.12, 0, 0.5, 0.05, 0.2);
  });
};

BUILD.cmelak = k => {
  k.body(m => {
    // Fat striped belly
    const R = [0.2, 0.5, 0.6, 0.6, 0.48, 0.24], X = [-1.12, -0.8, -0.36, 0.14, 0.56, 0.86];
    for (let i = 0; i < 5; i++) m.mat(i % 2 ? M.hazard : M.paint).push().scale(1, 0.8, 1).cyl(X[i], 0, 0, R[i], X[i + 1] - X[i], { axis: 'x', seg: 16, r2: R[i + 1], b: 0.02, open: i > 0 && i < 4 }).pop();
    m.mat(M.glass).push().move(0.78, 0.06, 0).pitch(-pi / 2 + 0.25).dome(0, 0, 0, 0.3, { sy: 0.8, seg: 12 }).pop();
    m.mat(M.dark).box(0.05, -0.56, 0, 1.0, 0.16, 0.5, { b: 0.04 });
    m.mat(M.paint).box(-1.1, 0.12, 0, 0.36, 0.5, 0.06, { tx: 0.5, sx: -0.12 });
    m.both(s => {
      for (const x of [0.5, -0.62]) { m.mat(M.steel).box(x, 0.12, s * 0.74, 0.2, 0.1, 0.5, { b: 0.025 }); m.mat(M.paint).cyl(x, 0.02, s * 1.1, 0.42, 0.22, { seg: 20, open: true }); m.mat(M.dark).cyl(x, 0.04, s * 1.1, 0.385, 0.03, { seg: 18 }); }
      m.mat(M.paintDark).box(-0.35, 0.18, s * 0.52, 0.36, 0.2, 0.2, { b: 0.04 });
      m.mat(M.hot).cyl(-1.16, 0, s * 0.1, 0.06, 0.03, { axis: 'x', seg: 8 });
      m.mat(M.lamp).cyl(0.84, -0.2, s * 0.16, 0.05, 0.03, { axis: 'x', seg: 8 });
    });
  });
  k.turret(0, m => { m.mat(M.dark).cyl(0, -0.02, 0, 0.26, 0.12, { seg: 14 }); m.mat(M.paintDark).dome(0, 0.0, 0, 0.24, { full: true, sy: 0.7, seg: 12, rings: 5 }); });
  k.gun(0, 0.2, m => { m.mat(M.gun).both(s => m.barrel(0.14, -0.05, s * 0.12, 0.84, 0.05, 1.5)); });
  for (const i of [1, 2]) k.turret(i, m => { m.mat(M.dark).cyl(0, -0.06, 0, 0.13, 0.08, { seg: 11 }); m.mat(M.glass).dome(0, 0.0, 0, 0.13, { seg: 11 }); m.mat(M.gun).both(s => m.barrel(0.06, 0.06, s * 0.04, 0.4, 0.02, 1.6)); });
  for (const s of [1, -1]) for (const x of [0.5, -0.62]) k.spin(PK.SpinY, 0, x, 0.14, s * 1.1, 34 * s, m => { m.mat(M.light).ring(5, () => m.box(0.19, 0, 0, 0.37, 0.014, 0.07, { rx: 0.25, b: 0.003 })); m.mat(M.dark).dome(0, 0, 0, 0.07, { seg: 8 }); });
};

/* ───────────── Naval ───────────── */

BUILD.uhor = k => {
  k.body(m => {
    m.mat(M.paint).push().scale(1, 0.82, 1);
    m.cyl(-0.95, 0.06, 0, 0.09, 0.5, { axis: 'x', seg: 14, r2: 0.27, b: 0.01 }).cyl(-0.45, 0.06, 0, 0.27, 1.05, { axis: 'x', seg: 14, b: 0.01, open: true });
    m.push().move(0.6, 0.06, 0).pitch(-pi / 2).dome(0, 0, 0, 0.27, { sy: 1.25, seg: 14, rings: 4 }).pop().pop();
    m.mat(M.paintDark).prism([[-0.2, 0.22], [0.26, 0.22], [0.16, 0.52], [-0.14, 0.52]], -0.085, 0.085, 0.03, 0.7);
    m.mat(M.window).box(0.19, 0.38, 0, 0.03, 0.05, 0.1, { rz: 0.3 });
    m.mat(M.light).cyl(-0.04, 0.5, 0.02, 0.016, 0.24, { seg: 5 }); m.mat(M.dark).box(0.0, 0.72, 0.02, 0.08, 0.03, 0.03);
    m.both(s => { m.mat(M.paint).box(-0.84, 0.03, s * 0.24, 0.22, 0.03, 0.34, { b: 0.008, ry: s * 0.3 }); m.box(0.36, 0.05, s * 0.32, 0.18, 0.03, 0.24, { b: 0.008, ry: s * 0.25 }); m.mat(M.dark).cyl(0.78, 0.02, s * 0.1, 0.045, 0.06, { axis: 'x', seg: 8 }); m.mat(M.blue).box(0.1, 0.14, s * 0.25, 0.9, 0.02, 0.02, { b: 0 }); });
    m.mat(M.paint).box(-0.86, 0.0, 0, 0.22, 0.4, 0.035, { tx: 0.5, sx: -0.08, b: 0.01 });
    m.mat(M.steel).box(-0.02, 0.265, 0, 0.9, 0.02, 0.12, { b: 0.004 });
  });
  k.spin(PK.SpinX, 0, -1.0, 0.05, 0, 14, m => { m.mat(M.brass); for (let i = 0; i < 4; i++) m.push().roll((i * pi) / 2).box(0, 0.07, 0, 0.03, 0.13, 0.07, { rx: 0.5, b: 0.004 }).pop(); });
};

/* ───────────── Small ones ───────────── */

BUILD.mina = k => { k.body(m => { m.mat(M.gun).cyl(0, 0, 0, 0.24, 0.08, { seg: 12, r2: 0.2 }); m.mat(M.paint).cyl(0, 0.08, 0, 0.13, 0.03, { seg: 10 }); m.mat(M.red).dome(0, 0.11, 0, 0.045, { seg: 7 }); m.fine(() => { m.mat(M.steel).ring(5, () => m.cyl(0.17, 0.07, 0, 0.015, 0.07, { seg: 4, b: 0 })); }); }); };
BUILD.moucha = k => {
  k.body(m => { m.mat(M.paint).prism([[-0.2, -0.05], [0.14, -0.05], [0.26, 0.0], [0.1, 0.09], [-0.18, 0.08]], -0.075, 0.075, 0.025, 0.7); m.mat(M.blue).box(0.21, 0.0, 0, 0.05, 0.03, 0.09); m.both(s => { m.mat(M.steel).box(0, 0.02, s * 0.16, 0.05, 0.025, 0.2); m.mat(M.dark).cyl(0, -0.01, s * 0.27, 0.13, 0.05, { seg: 11, open: true }); m.mat(M.paint).box(-0.24, 0.04, s * 0.07, 0.12, 0.1, 0.015, { tx: 0.5, sx: -0.04, rx: s * 0.5 }); }); });
  k.turret(0, m => { m.mat(M.gun).both(s => m.barrel(0, -0.02, s * 0.04, 0.2, 0.012, 1.5)); });
  for (const s of [1, -1]) k.spin(PK.SpinY, 0, 0, 0.03, s * 0.27, 44 * s, m => { m.mat(M.light).ring(3, () => m.box(0.06, 0, 0, 0.11, 0.008, 0.03, { rx: 0.25, b: 0 })); });
};
PROPS.dron = m => { m.mat(M.paint).prism([[-0.12, -0.03], [0.1, -0.03], [0.17, 0.01], [0.04, 0.06], [-0.11, 0.05]], -0.05, 0.05, 0.015, 0.7); m.mat(M.dark).both(s => m.cyl(-0.01, 0.0, s * 0.13, 0.075, 0.025, { seg: 9 })); m.mat(M.hot).box(0.13, 0.0, 0, 0.03, 0.02, 0.06); };
PROPS.torpedo = m => { m.mat(M.gun).cyl(-0.24, 0, 0, 0.055, 0.5, { axis: 'x', seg: 9 }); m.mat(M.red).cyl(0.26, 0, 0, 0.055, 0.09, { axis: 'x', seg: 9, r2: 0.01 }); m.mat(M.brass).box(-0.25, -0.05, 0, 0.06, 0.1, 0.012, { b: 0 }); };
