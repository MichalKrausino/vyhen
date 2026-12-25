// Models of all mobile machines.
import { M } from './mesh.js';
import { BUILD } from './kit.js';
/* ───────────── Shared bits ───────────── */
const lamps = (m, x, y, z, r = 0.045) => { m.fine(() => m.both(s => { m.mat(M.lamp).cyl(x, y, z * s, r, 0.03, { axis: 'x', seg: 8 }); })); };
const stack = (m, x, y, z, r, h) => {
    m.mat(M.dark).cyl(x, y, z, r, h, { r2: r * 0.85, seg: 9 });
    m.fine(() => { m.mat(M.rust).cyl(x, y + h - 0.03, z, r * 1.15, 0.045, { seg: 9 }); m.mat(M.hot).cyl(x, y + h + 0.004, z, r * 0.6, 0.015, { seg: 8 }); });
};
const hatch = (m, x, y, z, r) => { m.fine(() => { m.mat(M.steel).cyl(x, y, z, r, 0.04, { seg: 12 }); m.mat(M.dark).box(x - r * 0.7, y + 0.03, z, 0.05, 0.03, r); }); };
const antenna = (m, x, y, z, h) => { m.fine(() => { m.mat(M.dark).cyl(x, y, z, 0.012, h, { seg: 4, b: 0 }); m.mat(M.red).dome(x, y + h, z, 0.022, { full: true, seg: 6, rings: 3 }); }); };
const bolts = (m, x, y, z, n, dx, dz) => { m.fine(() => { m.mat(M.light); for (let i = 0; i < n; i++)
    m.cyl(x + dx * i, y, z + dz * i, 0.022, 0.018, { seg: 5, b: 0 }); }); };
/* ───────────── Builders and support ───────────── */
BUILD.mravenec = k => {
    k.body(m => {
        m.both(s => { m.wheel(0.32, 0.18, s * 0.33, 0.18, 0.15); m.wheel(-0.3, 0.18, s * 0.33, 0.18, 0.15); });
        m.mat(M.dark).box(0, 0.16, 0, 0.98, 0.1, 0.46);
        m.mat(M.paint).prism([[-0.02, 0.25], [0.52, 0.25], [0.52, 0.42], [0.36, 0.7], [0.02, 0.7]], -0.29, 0.29, 0.035);
        m.mat(M.window).box(0.452, 0.45, 0, 0.03, 0.2, 0.44, { rz: 0.53 });
        m.mat(M.steel).box(-0.3, 0.26, 0, 0.5, 0.2, 0.56, { tx: 1.12, tz: 1.1, b: 0.03 });
        m.fine(() => { m.mat(M.copper); m.pipe([[-0.46, 0.5, -0.16], [-0.14, 0.5, -0.16]], 0.05); m.mat(M.brass).pipe([[-0.46, 0.5, -0.02], [-0.14, 0.5, -0.02]], 0.05); m.mat(M.oreDark).rock(-0.3, 0.44, 0.15, 0.11, 0.12, 3); });
        m.mat(M.hazard).box(0.54, 0.2, 0, 0.05, 0.13, 0.6, { b: 0.012 });
        // Welding arm
        m.mat(M.paintDark).cyl(-0.02, 0.7, 0.16, 0.09, 0.07, { seg: 10 });
        m.mat(M.light).pipe([[-0.02, 0.76, 0.16], [0.24, 1.02, 0.16], [0.6, 0.84, 0.1], [0.68, 0.62, 0.08]], 0.036);
        m.mat(M.hot).cyl(0.68, 0.56, 0.08, 0.025, 0.07, { seg: 6 });
        lamps(m, 0.53, 0.38, 0.2);
        antenna(m, 0.06, 0.7, -0.2, 0.3);
    });
};
BUILD.bagr = k => {
    k.body(m => {
        m.both(s => m.tread(-0.75, 0.72, s * 0.5, 0.26, 0.36, 5));
        m.mat(M.dark).box(0, 0.2, 0, 1.3, 0.16, 0.76);
        m.mat(M.paint).box(-0.25, 0.36, 0, 0.95, 0.34, 0.8, { b: 0.05, tx: 0.94 });
        m.mat(M.paint).prism([[0.12, 0.36], [0.62, 0.36], [0.62, 0.62], [0.46, 0.98], [0.12, 0.98]], -0.05, 0.38, 0.035);
        m.mat(M.window).box(0.56, 0.62, 0.165, 0.03, 0.28, 0.34, { rz: 0.42 });
        m.mat(M.steel).box(0.86, 0.06, 0, 0.1, 0.44, 1.25, { rz: 0.12, b: 0.03 });
        m.mat(M.hazard).box(0.83, 0.46, 0, 0.09, 0.07, 1.25, { b: 0.01 });
        m.both(s => m.mat(M.light).pipe([[0.4, 0.3, s * 0.42], [0.82, 0.24, s * 0.42]], 0.04));
        m.mat(M.paintDark).cyl(-0.28, 0.7, -0.14, 0.2, 0.12, { seg: 14 });
        m.mat(M.light).pipe([[-0.28, 0.82, -0.14], [0.18, 1.36, -0.16], [0.86, 1.1, -0.12], [0.98, 0.78, -0.1]], 0.06);
        m.mat(M.gun).pipe([[-0.1, 0.8, -0.14], [0.28, 1.22, -0.16]], 0.035);
        m.mat(M.hot).cyl(0.98, 0.68, -0.1, 0.04, 0.12, { seg: 7 });
        stack(m, -0.6, 0.7, 0.26, 0.06, 0.34);
        m.mat(M.dark).grille(-0.58, 0.7, -0.08, 0.26, 0.34, 6);
        lamps(m, 0.63, 0.5, 0.3);
    });
};
BUILD.svarec = k => {
    k.body(m => {
        m.both(s => m.tread(-0.56, 0.56, s * 0.38, 0.2, 0.3, 4));
        m.mat(M.paint).prism([[-0.55, 0.2], [0.55, 0.2], [0.6, 0.34], [0.4, 0.56], [-0.5, 0.52]], -0.3, 0.3, 0.035);
        m.mat(M.window).box(0.49, 0.38, 0, 0.03, 0.13, 0.4, { rz: 0.8 });
        m.both(s => {
            m.mat(s > 0 ? M.copper : M.brass).cyl(-0.42, 0.66, s * 0.14, 0.1, 0.5, { axis: 'x', seg: 12 });
            m.mat(M.light).pipe([[0.1, 0.55, s * 0.22], [0.1, 0.92, s * 0.32], [0.46, 0.98, s * 0.26], [0.58, 0.74, s * 0.2]], 0.03);
            m.mat(M.blue).cyl(0.58, 0.68, s * 0.2, 0.025, 0.07, { seg: 6 });
        });
        m.mat(M.light).box(-0.05, 0.54, 0, 0.12, 0.05, 0.5);
        lamps(m, 0.56, 0.3, 0.2);
    });
};
BUILD.stitonos = k => {
    k.body(m => {
        m.both(s => m.tread(-0.76, 0.76, s * 0.5, 0.26, 0.36, 5));
        m.mat(M.paint).prism([[-0.74, 0.24], [0.74, 0.24], [0.8, 0.4], [0.5, 0.62], [-0.7, 0.6]], -0.42, 0.42, 0.045);
        m.mat(M.dark).cyl(-0.08, 0.6, 0, 0.44, 0.1, { seg: 18 });
        m.mat(M.copper).cyl(-0.08, 0.69, 0, 0.36, 0.07, { seg: 18 });
        m.mat(M.dark).cyl(-0.08, 0.75, 0, 0.3, 0.06, { seg: 18 });
        m.mat(M.copper).cyl(-0.08, 0.8, 0, 0.26, 0.06, { seg: 18 });
        m.mat(M.blue).dome(-0.08, 0.86, 0, 0.16, { seg: 12 });
        m.push().move(-0.08, 0, 0).ring(3, () => { m.mat(M.light).pipe([[0.42, 0.62, 0], [0.46, 0.98, 0], [0.24, 1.16, 0]], 0.03); }).pop();
        stack(m, -0.62, 0.58, 0.3, 0.05, 0.22);
        lamps(m, 0.76, 0.42, 0.28);
    });
};
/* ───────────── Land T1 ───────────── */
BUILD.cvrcek = k => {
    k.body(m => {
        m.both(s => { m.wheel(0.3, 0.17, s * 0.3, 0.17, 0.13); m.wheel(-0.3, 0.19, s * 0.31, 0.19, 0.16); m.mat(M.dark).pipe([[-0.36, 0.2, s * 0.22], [0.36, 0.18, s * 0.2]], 0.03); });
        m.mat(M.paint).prism([[-0.42, 0.2], [0.5, 0.16], [0.52, 0.22], [0.16, 0.4], [-0.38, 0.42]], -0.18, 0.18, 0.03);
        m.mat(M.glass).box(0.2, 0.34, 0, 0.2, 0.03, 0.26, { rz: -0.46 });
        m.fine(() => m.both(s => m.mat(M.light).pipe([[0.12, 0.38, s * 0.17], [-0.02, 0.58, s * 0.15], [-0.34, 0.54, s * 0.16], [-0.42, 0.34, s * 0.17]], 0.018, 5)));
        m.mat(M.gun).box(-0.4, 0.28, 0, 0.16, 0.14, 0.3);
        m.both(s => m.mat(M.hot).cyl(-0.5, 0.34, s * 0.1, 0.035, 0.05, { axis: 'x', seg: 6 }));
        lamps(m, 0.5, 0.2, 0.11, 0.03);
    });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.05, 0, 0.09, 0.09, { seg: 10 }); m.mat(M.paintDark).box(0, 0, 0, 0.16, 0.12, 0.14); m.mat(M.gun).barrel(0.04, 0.07, 0, 0.4, 0.02, 1.7); });
};
BUILD.kladivo = k => {
    k.body(m => {
        m.both(s => {
            m.tread(-0.68, 0.68, s * 0.42, 0.23, 0.34, 6);
            m.mat(M.paint).box(-0.02, 0.33, s * 0.43, 1.3, 0.05, 0.26, { b: 0.015 });
            m.fine(() => { m.mat(M.paintDark).box(-0.42, 0.38, s * 0.43, 0.32, 0.08, 0.16); m.mat(M.steel).box(0.3, 0.38, s * 0.45, 0.26, 0.06, 0.12); });
        });
        m.mat(M.paint).prism([[-0.66, 0.16], [0.55, 0.14], [0.72, 0.28], [0.4, 0.46], [-0.62, 0.46]], -0.31, 0.31, 0.04);
        m.mat(M.dark).grille(-0.46, 0.455, 0, 0.26, 0.44, 6);
        m.both(s => m.mat(M.rust).cyl(-0.74, 0.34, s * 0.2, 0.05, 0.12, { axis: 'x', seg: 8 }));
        m.fine(() => m.both(s => m.mat(M.hot).cyl(-0.75, 0.34, s * 0.2, 0.03, 0.02, { axis: 'x', seg: 7 })));
        lamps(m, 0.66, 0.32, 0.22);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.05, 0, 0.29, 0.07, { seg: 16 });
        m.mat(M.paint).prism([[-0.4, 0.01], [0.3, 0.01], [0.36, 0.1], [0.2, 0.25], [-0.36, 0.25]], -0.26, 0.26, 0.045, 0.8);
        m.mat(M.gun).box(0.32, 0.03, 0, 0.14, 0.15, 0.2, { b: 0.03 });
        hatch(m, -0.1, 0.25, -0.1, 0.09);
        m.fine(() => { m.mat(M.paintDark).box(-0.46, 0.05, 0, 0.14, 0.14, 0.36); m.mat(M.lamp).box(0.1, 0.25, 0.13, 0.06, 0.05, 0.05); });
        antenna(m, -0.32, 0.24, 0.18, 0.36);
    });
    k.gun(0, 0.16, m => { m.mat(M.gun).barrel(0.3, 0.1, 0, 0.7, 0.052, 1.6); });
};
BUILD.dikobraz = k => {
    k.body(m => {
        m.both(s => { m.tread(-0.62, 0.12, s * 0.36, 0.2, 0.3, 4); m.wheel(0.42, 0.18, s * 0.34, 0.18, 0.14); });
        m.mat(M.dark).box(0, 0.16, 0, 1.15, 0.14, 0.5);
        m.mat(M.paint).prism([[0.1, 0.26], [0.62, 0.26], [0.64, 0.42], [0.42, 0.64], [0.1, 0.64]], -0.29, 0.29, 0.035);
        m.mat(M.window).box(0.53, 0.44, 0, 0.03, 0.17, 0.44, { rz: 0.72 });
        m.mat(M.steel).box(-0.27, 0.3, 0, 0.72, 0.16, 0.62, { b: 0.03 });
        m.mat(M.hazard).box(-0.64, 0.3, 0, 0.03, 0.1, 0.6, { b: 0.006 });
        m.fine(() => m.both(s => m.mat(M.paintDark).box(-0.05, 0.46, s * 0.24, 0.18, 0.12, 0.12)));
        lamps(m, 0.63, 0.34, 0.2);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.17, 0, 0.24, 0.12, { seg: 14 });
        m.mat(M.paint).both(s => m.box(-0.02, -0.06, s * 0.21, 0.34, 0.26, 0.06, { tx: 0.7, b: 0.02 }));
        m.mat(M.steel).box(-0.04, -0.06, 0, 0.26, 0.18, 0.34);
        m.mat(M.brass).both(s => m.cyl(-0.16, 0.02, s * 0.1, 0.07, 0.12, { axis: 'z', seg: 10 }));
    }, 1);
    k.gun(0, 0.07, m => { m.push().pitch(0.42).mat(M.gun).both(s => { m.barrel(0.05, 0.02, s * 0.16, 0.66, 0.026, 1.6); m.barrel(0.05, 0.1, s * 0.16, 0.66, 0.026, 1.6); }).pop(); });
};
BUILD.hmozdir = k => {
    k.body(m => {
        m.both(s => m.tread(-0.6, 0.58, s * 0.4, 0.22, 0.32, 5));
        m.mat(M.paint).prism([[-0.6, 0.18], [0.56, 0.16], [0.62, 0.28], [0.44, 0.44], [-0.6, 0.38]], -0.3, 0.3, 0.035);
        m.mat(M.window).box(0.52, 0.32, -0.12, 0.03, 0.09, 0.2, { rz: 0.8 });
        m.both(s => { m.mat(M.steel).box(-0.68, 0.06, s * 0.2, 0.08, 0.3, 0.16, { rz: -0.3 }); });
        m.fine(() => { m.mat(M.brass); for (let i = 0; i < 3; i++)
            m.cyl(0.18 + i * 0.1, 0.4, 0.2, 0.035, 0.14, { seg: 7 }); });
        lamps(m, 0.58, 0.26, 0.24);
    });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.08, 0, 0.27, 0.08, { seg: 14 }); m.mat(M.paint).both(s => m.box(-0.02, -0.02, s * 0.2, 0.4, 0.26, 0.07, { tx: 0.6, b: 0.02 })); });
    k.gun(0, 0.12, m => { m.push().move(-0.12, 0.1, 0).pitch(0.86); m.mat(M.gun).cyl(-0.12, 0, 0, 0.13, 0.78, { axis: 'x', seg: 14 }); m.mat(M.steel).cyl(0.5, 0, 0, 0.155, 0.1, { axis: 'x', seg: 14 }); m.mat(M.copper).cyl(0.02, 0, 0, 0.15, 0.09, { axis: 'x', seg: 14 }); m.pop(); });
};
BUILD.rejnok = k => {
    k.body(m => {
        m.mat(M.rubber).prism([[-0.66, 0.0], [0.6, 0.0], [0.74, 0.1], [0.6, 0.22], [-0.66, 0.22]], -0.48, 0.48, 0.07, 0.9);
        m.mat(M.paint).prism([[-0.62, 0.2], [0.56, 0.2], [0.62, 0.26], [0.2, 0.42], [-0.6, 0.4]], -0.4, 0.4, 0.04, 0.86);
        m.mat(M.glass).box(0.27, 0.36, 0, 0.26, 0.09, 0.3, { tx: 0.6, tz: 0.8 });
        m.both(s => { m.mat(M.dark).cyl(-0.62, 0.52, s * 0.24, 0.19, 0.12, { axis: 'x', seg: 16, open: true }); m.mat(M.steel).box(-0.5, 0.38, s * 0.24, 0.16, 0.1, 0.06); m.mat(M.paintDark).box(-0.68, 0.38, s * 0.24, 0.03, 0.3, 0.03); });
        lamps(m, 0.6, 0.26, 0.2, 0.035);
    });
    for (const s of [1, -1])
        k.spin(4 /* PK.SpinX */, 0, -0.56, 0.52, s * 0.24, 26, m => { m.mat(M.light); for (let i = 0; i < 4; i++)
            m.push().roll((i * Math.PI) / 2).box(0, 0.02, 0, 0.02, 0.15, 0.05, { rx: 0.3, b: 0.004 }).pop(); });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.1, 0, 0.12, 0.1, { seg: 10 }); m.both(s => { m.mat(M.paintDark).box(0.02, -0.03, s * 0.2, 0.34, 0.14, 0.16, { rz: 0.1 }); m.fine(() => { m.mat(M.hot); for (const y of [0.02, 0.075])
        for (const z of [-0.035, 0.035])
            m.cyl(0.185, y + 0.018, s * 0.2 + z, 0.022, 0.012, { axis: 'x', seg: 6, b: 0 }); }); }); m.mat(M.steel).box(0, 0, 0, 0.12, 0.08, 0.34); });
};
/* ───────────── Land T2 ───────────── */
BUILD.kovadlina = k => {
    k.body(m => {
        m.both(s => {
            m.tread(-0.98, 0.96, s * 0.62, 0.32, 0.46, 7);
            m.mat(M.paint).box(-0.02, 0.3, s * 0.79, 1.7, 0.24, 0.05, { b: 0.02 });
            m.mat(M.paint).box(-0.02, 0.45, s * 0.62, 1.9, 0.06, 0.36, { b: 0.02 });
            bolts(m, -0.7, 0.42, s * 0.82, 6, 0.28, 0);
        });
        m.mat(M.paint).prism([[-0.96, 0.22], [0.8, 0.18], [1.02, 0.38], [0.62, 0.64], [-0.9, 0.64]], -0.46, 0.46, 0.055);
        m.mat(M.dark).grille(-0.66, 0.635, 0, 0.36, 0.66, 7, 0.04);
        m.both(s => stack(m, -0.86, 0.6, s * 0.34, 0.06, 0.26));
        m.mat(M.hazard).box(0.95, 0.24, 0, 0.05, 0.1, 0.7, { rz: 0.7, b: 0.01 });
        lamps(m, 0.9, 0.46, 0.36, 0.055);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.08, 0, 0.44, 0.1, { seg: 20 });
        // Anvil shape: heavy block with a horn.
        m.mat(M.paint).prism([[-0.58, 0.02], [0.36, 0.02], [0.56, 0.16], [0.34, 0.38], [-0.52, 0.38]], -0.42, 0.42, 0.06, 0.82);
        m.mat(M.paintDark).box(-0.66, 0.06, 0, 0.2, 0.24, 0.62, { b: 0.04 });
        m.mat(M.gun).box(0.46, 0.05, 0, 0.18, 0.2, 0.56, { b: 0.04 });
        m.mat(M.brass).box(-0.08, 0.38, 0, 0.3, 0.03, 0.1);
        hatch(m, -0.2, 0.38, -0.2, 0.12);
        antenna(m, -0.5, 0.36, -0.3, 0.44);
    });
    k.gun(0, 0.2, m => { m.mat(M.gun).both(s => m.barrel(0.44, 0.14, s * 0.17, 0.82, 0.062, 1.55)); });
    k.turret(1, m => { m.mat(M.dark).cyl(0, -0.04, 0, 0.1, 0.08, { seg: 10 }); m.mat(M.paintDark).box(0, 0.02, 0, 0.16, 0.1, 0.12); m.mat(M.gun).barrel(0.05, 0.07, 0, 0.32, 0.018, 1.8); });
};
BUILD.salamandr = k => {
    k.body(m => {
        m.both(s => { m.tread(-0.8, 0.78, s * 0.5, 0.26, 0.36, 6); m.mat(M.paint).box(0, 0.35, s * 0.5, 1.5, 0.05, 0.3, { b: 0.015 }); });
        m.mat(M.paint).prism([[-0.78, 0.18], [0.7, 0.14], [0.88, 0.28], [0.5, 0.5], [-0.3, 0.5], [-0.76, 0.42]], -0.38, 0.38, 0.045);
        m.both(s => { m.mat(M.hazard).cyl(-0.76, 0.56, s * 0.19, 0.16, 0.6, { axis: 'x', seg: 14 }); m.mat(M.steel).cyl(-0.6, 0.56, s * 0.19, 0.172, 0.04, { axis: 'x', seg: 14 }); m.cyl(-0.34, 0.56, s * 0.19, 0.172, 0.04, { axis: 'x', seg: 14 }); m.mat(M.copper).pipe([[-0.2, 0.6, s * 0.19], [0.0, 0.62, s * 0.14], [0.14, 0.58, s * 0.08]], 0.03); });
        m.mat(M.hot).grille(0.62, 0.36, 0, 0.12, 0.4, 5, 0.02, 'z');
        lamps(m, 0.8, 0.32, 0.28);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.08, 0, 0.27, 0.1, { seg: 16 });
        m.mat(M.paint).dome(0, 0, 0, 0.28, { sy: 0.85, seg: 14 });
        m.mat(M.gun).cyl(0.16, 0.08, 0, 0.075, 0.36, { axis: 'x', seg: 12 });
        m.mat(M.copper).cyl(0.44, 0.08, 0, 0.1, 0.14, { axis: 'x', seg: 12, r2: 0.12 });
        m.mat(M.fire).cyl(0.565, 0.08, 0, 0.075, 0.02, { axis: 'x', seg: 10 });
    });
};
BUILD.perlik = k => {
    k.body(m => {
        m.both(s => { m.tread(-0.98, 0.9, s * 0.56, 0.28, 0.42, 7); m.mat(M.paint).box(-0.04, 0.42, s * 0.56, 1.8, 0.06, 0.32, { b: 0.02 }); m.mat(M.steel).box(-1.06, 0.04, s * 0.28, 0.1, 0.5, 0.24, { rz: -0.35, b: 0.02 }); });
        m.mat(M.paint).prism([[-0.96, 0.2], [0.8, 0.18], [0.98, 0.34], [0.72, 0.58], [-0.94, 0.5]], -0.42, 0.42, 0.05);
        m.mat(M.window).box(0.84, 0.42, -0.2, 0.03, 0.14, 0.28, { rz: 0.82 });
        m.mat(M.dark).grille(0.44, 0.57, 0.16, 0.3, 0.34, 6);
        m.fine(() => { m.mat(M.brass); for (let i = 0; i < 4; i++)
            m.cyl(-0.82 + i * 0.1, 0.5, -0.32, 0.04, 0.2, { seg: 7 }); });
        lamps(m, 0.94, 0.36, 0.34, 0.05);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.14, 0, 0.42, 0.1, { seg: 18 });
        m.mat(M.paint).both(s => m.prism([[-0.5, -0.05], [0.42, -0.05], [0.5, 0.12], [0.2, 0.42], [-0.44, 0.42]], s * 0.36 - 0.05, s * 0.36 + 0.05, 0.02));
        m.mat(M.paintDark).box(0.36, -0.02, 0, 0.1, 0.34, 0.66, { rz: 0.5, b: 0.03 });
        m.mat(M.steel).box(-0.34, -0.05, 0, 0.3, 0.22, 0.5);
    });
    k.gun(0, 0.34, m => {
        m.push().move(-0.05, 0.12, 0).pitch(0.3);
        m.mat(M.gun).cyl(-0.42, 0, 0, 0.13, 0.5, { axis: 'x', seg: 14 });
        m.barrel(0, 0, 0, 1.75, 0.075, 1.7);
        m.mat(M.light).both(s => m.cyl(-0.1, 0.13, s * 0.09, 0.035, 0.62, { axis: 'x', seg: 8 }));
        m.pop();
    });
};
BUILD.prubojnik = k => {
    k.body(m => {
        m.both(s => { m.tread(-0.88, 0.86, s * 0.52, 0.26, 0.34, 7); m.mat(M.paint).box(0, 0.33, s * 0.52, 1.66, 0.05, 0.3, { b: 0.015 }); });
        m.mat(M.paint).prism([[-0.86, 0.16], [0.8, 0.14], [0.94, 0.24], [0.34, 0.46], [-0.84, 0.46]], -0.4, 0.4, 0.045);
        m.mat(M.dark).grille(-0.62, 0.455, 0, 0.34, 0.6, 7);
        m.both(s => m.fine(() => { m.mat(M.blue).box(0.1, 0.36, s * 0.41, 0.5, 0.03, 0.02, { b: 0.004 }); }));
        lamps(m, 0.88, 0.26, 0.3);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.1, 0, 0.34, 0.08, { seg: 18 });
        m.mat(M.paint).prism([[-0.5, -0.04], [0.3, -0.04], [0.52, 0.03], [0.26, 0.2], [-0.42, 0.24]], -0.29, 0.29, 0.045, 0.74);
        m.both(s => { m.mat(M.copper); for (let i = 0; i < 3; i++)
            m.cyl(-0.32 + i * 0.13, 0.22, s * 0.13, 0.055, 0.12, { seg: 9 }); });
    });
    k.gun(0, 0.1, m => {
        m.both(s => m.mat(M.gun).box(1.0, 0.03, s * 0.065, 1.5, 0.1, 0.045, { b: 0.012, tx: 0.98 }));
        m.mat(M.steel);
        for (let i = 0; i < 5; i++)
            m.box(0.42 + i * 0.3, 0.005, 0, 0.06, 0.15, 0.21, { b: 0.015 });
        m.mat(M.blue).box(1.0, 0.06, 0, 1.44, 0.03, 0.05, { b: 0.004 });
    });
};
BUILD.ostnac = k => {
    k.body(m => {
        m.both(s => { m.tread(-0.76, 0.72, s * 0.48, 0.25, 0.36, 6); m.mat(M.paint).box(0, 0.35, s * 0.48, 1.4, 0.05, 0.28, { b: 0.015 }); });
        m.mat(M.paint).prism([[-0.74, 0.18], [0.68, 0.16], [0.82, 0.32], [0.56, 0.54], [-0.72, 0.5]], -0.36, 0.36, 0.045);
        m.mat(M.window).box(0.7, 0.38, 0, 0.03, 0.12, 0.5, { rz: 0.86 });
        m.mat(M.steel).box(0.3, 0.52, 0, 0.3, 0.08, 0.4);
        lamps(m, 0.78, 0.32, 0.28);
    });
    k.spin(3 /* PK.SpinY */, 0, 0.32, 0.6, 0, 2.2, m => { m.mat(M.dark).cyl(0, 0, 0, 0.04, 0.12, { seg: 8 }); m.mat(M.light).box(0, 0.11, 0, 0.07, 0.16, 0.42, { rz: -0.2 }); });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.18, 0, 0.24, 0.16, { seg: 14 });
        m.mat(M.steel).box(0, -0.04, 0, 0.18, 0.2, 0.3);
        m.both(s => m.push().move(-0.02, 0.1, s * 0.27).pitch(0.45).mat(M.paint).box(0.02, -0.12, 0, 0.7, 0.24, 0.22, { b: 0.025 }).fine(() => { for (const y of [-0.06, 0.06])
            for (const z of [-0.055, 0.055]) {
                m.mat(M.dark).cyl(0.36, y, z, 0.05, 0.025, { axis: 'x', seg: 8 });
                m.mat(M.light).cyl(0.37, y, z, 0.03, 0.06, { axis: 'x', seg: 7, r2: 0.004 });
            } }).pop());
    });
};
/* ───────────── Land T3 ───────────── */
BUILD.golem = k => {
    k.body(m => {
        m.mat(M.dark).cyl(0, 0.98, 0, 0.26, 0.26, { seg: 14 });
        m.mat(M.steel).box(0, 0.98, 0, 0.4, 0.2, 0.7, { b: 0.05 });
        m.mat(M.paintDark).box(0.2, 0.92, 0, 0.12, 0.24, 0.3, { b: 0.03 });
    });
    k.turret(0, m => {
        m.mat(M.paint).prism([[-0.36, -0.2], [0.34, -0.2], [0.52, 0.06], [0.34, 0.42], [-0.3, 0.48], [-0.46, 0.2]], -0.36, 0.36, 0.06, 0.84);
        m.mat(M.hot).box(0.49, 0.06, 0, 0.03, 0.07, 0.3, { rz: 0.45 });
        m.mat(M.paintDark).box(0.3, -0.12, 0, 0.3, 0.14, 0.4, { b: 0.04 });
        m.both(s => {
            m.mat(M.paint).box(0, 0.12, s * 0.58, 0.46, 0.34, 0.3, { b: 0.06, tz: 0.8 });
            m.mat(M.dark).cyl(0.02, 0.06, s * 0.62, 0.15, 0.14, { seg: 12 });
            m.mat(M.paintDark).push().move(-0.06, 0.46, s * 0.45).pitch(0.25).box(0, 0, 0, 0.42, 0.24, 0.32, { b: 0.03 }).fine(() => { m.mat(M.hot); for (const y of [0.07, 0.17])
                for (const z of [-0.09, 0, 0.09])
                    m.cyl(0.21, y, z, 0.035, 0.015, { axis: 'x', seg: 7, b: 0 }); }).pop();
            stack(m, -0.44, 0.36, s * 0.22, 0.05, 0.28);
        });
        m.mat(M.dark).grille(-0.42, 0.02, 0, 0.06, 0.5, 5, 0.2, 'z');
    }, 1);
    k.gun(0, 0.18, m => { m.both(s => { m.mat(M.steel).box(0.12, -0.2, s * 0.62, 0.46, 0.22, 0.2, { b: 0.04 }); m.mat(M.gun).barrel(0.3, -0.1, s * 0.62, 0.66, 0.06, 1.6); }); });
    for (const s of [1, -1])
        k.leg({ hx: 0, hy: 1.06, hz: s * 0.36, fx: 0.06, fz: s * 0.46, l1: 0.62, l2: 0.7, ph: s > 0 ? 0 : 1 }, m => {
            m.mat(M.dark).cyl(0, 0, -0.13, 0.15, 0.26, { axis: 'z', seg: 12 });
            m.mat(M.paint).box(0.3, -0.13, 0, 0.52, 0.27, 0.24, { b: 0.05, tz: 0.85 });
            m.mat(M.light).cyl(0.1, -0.15, 0.02, 0.035, 0.44, { axis: 'x', seg: 7 });
        }, m => {
            m.mat(M.dark).cyl(0, 0, -0.12, 0.13, 0.24, { axis: 'z', seg: 12 });
            m.mat(M.paint).box(0.32, -0.1, 0, 0.5, 0.21, 0.21, { b: 0.045 });
            m.mat(M.steel).box(0.66, -0.2, 0, 0.1, 0.46, 0.36, { b: 0.03 });
            m.mat(M.dark).box(0.66, 0.2, 0, 0.09, 0.2, 0.26, { b: 0.02 });
        });
};
BUILD.pavouk = k => {
    k.body(m => {
        m.mat(M.paint).push().move(0, 0.62, 0).scale(1.2, 1, 0.92).dome(0, 0, 0, 0.42, { sy: 0.62, seg: 16, rings: 4 }).pop();
        m.mat(M.dark).cyl(0, 0.46, 0, 0.44, 0.17, { seg: 16, r2: 0.5 });
        m.mat(M.paint).push().move(-0.5, 0.6, 0).scale(1.25, 1, 1).dome(0, 0, 0, 0.32, { sy: 0.8, seg: 14 }).pop();
        m.mat(M.blue).ring(1, () => { m.box(0.46, 0.62, 0.12, 0.05, 0.07, 0.09); m.box(0.46, 0.62, -0.12, 0.05, 0.07, 0.09); });
        m.both(s => m.fine(() => { m.mat(M.red).dome(0.5, 0.72, s * 0.06, 0.03, { seg: 7 }); m.mat(M.copper).pipe([[-0.6, 0.84, s * 0.1], [-0.2, 0.92, s * 0.1], [0.06, 0.86, s * 0.06]], 0.028); }));
    });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.3, 0, 0.13, 0.2, { seg: 12, r2: 0.09 }); m.mat(M.copper); for (let i = 0; i < 4; i++)
        m.cyl(0, -0.12 + i * 0.07, 0, 0.13 - i * 0.018, 0.035, { seg: 12 }); m.mat(M.blue).dome(0, 0.18, 0, 0.09, { full: true, seg: 10, rings: 5 }); });
    let i = 0;
    for (const s of [1, -1])
        for (const f of [1, 0, -1]) {
            const ph = (i++ + (s > 0 ? 0 : 1)) % 2;
            k.leg({ hx: f * 0.26, hy: 0.58, hz: s * 0.34, fx: f * 0.78, fz: s * (f === 0 ? 1.12 : 0.92), l1: 0.6, l2: 0.86, ph }, m => {
                m.mat(M.paintDark).box(0.3, -0.06, 0, 0.6, 0.13, 0.13, { b: 0.03 });
                m.mat(M.light).cyl(0, 0, -0.08, 0.08, 0.16, { axis: 'z', seg: 9 });
            }, m => { m.mat(M.dark).cyl(0, 0, -0.07, 0.07, 0.14, { axis: 'z', seg: 9 }); m.mat(M.steel).cyl(0, 0, 0, 0.065, 0.86, { axis: 'x', seg: 7, r2: 0.022 }); });
        }
};
BUILD.hrom = k => {
    k.body(m => {
        m.both(s => { for (const x of [0.78, 0.3, -0.38, -0.8])
            m.wheel(x, 0.2, s * 0.46, 0.2, 0.2); });
        m.mat(M.dark).box(-0.02, 0.22, 0, 2.0, 0.14, 0.62);
        m.mat(M.paint).prism([[0.5, 0.36], [1.08, 0.36], [1.1, 0.6], [0.92, 0.94], [0.5, 0.94]], -0.42, 0.42, 0.045);
        m.mat(M.window).box(1.01, 0.62, 0, 0.03, 0.26, 0.68, { rz: 0.5 });
        m.mat(M.steel).box(-0.32, 0.36, 0, 1.36, 0.08, 0.84);
        m.both(s => m.mat(M.paintDark).box(0.2, 0.44, s * 0.32, 0.34, 0.2, 0.18));
        m.mat(M.hazard).box(-1.02, 0.36, 0, 0.04, 0.1, 0.8, { b: 0.008 });
        lamps(m, 1.09, 0.44, 0.3, 0.05);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.36, 0, 0.32, 0.14, { seg: 16 });
        m.mat(M.steel).both(s => m.box(-0.1, -0.24, s * 0.3, 0.3, 0.34, 0.08, { tx: 0.5 }));
        m.push().move(-0.12, 0.1, 0).pitch(0.42);
        m.mat(M.paint).box(0.12, -0.2, 0, 1.1, 0.44, 0.74, { b: 0.04 });
        m.mat(M.hazard).box(0.655, -0.2, 0, 0.03, 0.05, 0.74, { b: 0.006 });
        m.fine(() => { for (let r = 0; r < 3; r++)
            for (let c = 0; c < 4; c++) {
                const y = -0.09 + r * 0.125, z = -0.26 + c * 0.173;
                m.mat(M.dark).cyl(0.66, y, z, 0.055, 0.02, { axis: 'x', seg: 9 });
                m.mat(M.rust).cyl(0.665, y, z, 0.034, 0.05, { axis: 'x', seg: 7, r2: 0.006 });
            } });
        m.pop();
    });
};
/* ───────────── Air ───────────── */
const rotor = (k, x, y, z, r, n, sp) => {
    k.spin(3 /* PK.SpinY */, 0, x, y, z, sp, m => { m.mat(M.dark).cyl(0, -0.04, 0, 0.05, 0.09, { seg: 8 }); m.mat(M.gun).ring(n, () => m.box(r / 2, 0.015, 0, r, 0.014, r * 0.12, { rx: 0.12, b: 0.003 })); });
};
BUILD.vazka = k => {
    k.body(m => {
        m.mat(M.paint).prism([[-0.16, -0.12], [0.34, -0.14], [0.52, -0.02], [0.3, 0.16], [-0.18, 0.16]], -0.14, 0.14, 0.05, 0.7);
        m.mat(M.glass).prism([[0.2, -0.06], [0.5, -0.03], [0.32, 0.14], [0.16, 0.17]], -0.115, 0.115, 0.03, 0.8);
        m.mat(M.paintDark).cyl(-0.86, 0.05, 0, 0.035, 0.74, { axis: 'x', seg: 8, r2: 0.09 });
        m.mat(M.paint).box(-0.86, 0.0, 0, 0.16, 0.24, 0.03, { tx: 0.5, sx: -0.06 });
        m.mat(M.steel).box(-0.02, 0.15, 0, 0.3, 0.07, 0.16);
        m.both(s => { m.mat(M.steel).box(0.06, -0.08, s * 0.24, 0.12, 0.03, 0.22); m.mat(M.gun).cyl(0, -0.09, s * 0.33, 0.045, 0.24, { axis: 'x', seg: 8 }); m.mat(M.dark).pipe([[-0.2, -0.22, s * 0.16], [0.3, -0.22, s * 0.16]], 0.014, 5); m.pipe([[0.05, -0.1, s * 0.1], [0.05, -0.22, s * 0.16]], 0.012, 4); });
    });
    k.turret(0, m => { m.mat(M.gun).dome(0, -0.02, 0, 0.05, { full: true, seg: 7, rings: 4 }); m.barrel(0.02, -0.03, 0, 0.26, 0.014, 1.6); });
    rotor(k, 0.04, 0.27, 0, 0.62, 4, 34);
    k.spin(5 /* PK.SpinZ */, 0, -0.88, 0.14, 0.05, 40, m => { m.mat(M.gun); for (let i = 0; i < 3; i++)
        m.push().pitch((i * 2 * Math.PI) / 3).box(0.07, -0.01, 0, 0.14, 0.02, 0.01, { b: 0.002 }).pop(); });
};
BUILD.sokol = k => {
    k.body(m => {
        m.mat(M.paint).prism([[-0.62, -0.07], [0.3, -0.07], [0.78, 0.0], [0.3, 0.1], [-0.6, 0.09]], -0.11, 0.11, 0.045, 0.6);
        m.mat(M.glass).prism([[0.12, 0.08], [0.46, 0.06], [0.3, 0.16], [0.14, 0.17]], -0.065, 0.065, 0.02, 0.7);
        m.both(s => {
            m.mat(M.paint).push().move(-0.16, 0, s * 0.1).yaw(s * 0.0);
            const w = [[0.26, 0], [-0.32, 0], [-0.5, s * 0.56], [-0.34, s * 0.56]];
            m.pop();
            m.mat(M.paint).box(-0.24, -0.015, s * 0.34, 0.5, 0.035, 0.52, { tx: 1, b: 0.012, ry: 0 });
            m.mat(M.paintDark).box(-0.44, -0.012, s * 0.62, 0.32, 0.03, 0.16, { b: 0.01, ry: s * 0.32 });
            m.mat(M.paint).box(-0.56, 0.06, s * 0.15, 0.24, 0.24, 0.025, { tx: 0.55, sx: -0.1, rx: s * 0.28, b: 0.008 });
            m.mat(M.gun).cyl(-0.74, 0.01, s * 0.085, 0.07, 0.3, { axis: 'x', seg: 10 });
            m.mat(M.fire).cyl(-0.755, 0.01, s * 0.085, 0.05, 0.02, { axis: 'x', seg: 9 });
            m.mat(M.light).cyl(-0.2, -0.06, s * 0.36, 0.022, 0.34, { axis: 'x', seg: 6, r2: 0.01 });
            void w;
        });
    });
};
BUILD.krkavec = k => {
    k.body(m => {
        m.mat(M.paint).prism([[-0.6, -0.12], [0.42, -0.12], [0.78, 0.0], [0.4, 0.16], [-0.58, 0.12]], -0.19, 0.19, 0.06, 0.66);
        m.mat(M.glass).prism([[0.3, 0.1], [0.62, 0.06], [0.44, 0.19], [0.3, 0.21]], -0.1, 0.1, 0.025, 0.7);
        m.both(s => {
            m.mat(M.paint).box(-0.12, -0.03, s * 0.56, 0.52, 0.06, 0.82, { b: 0.02, ry: s * 0.2 });
            m.mat(M.paintDark).box(-0.32, -0.02, s * 1.0, 0.3, 0.045, 0.16, { b: 0.015, ry: s * 0.4 });
            m.mat(M.gun).cyl(-0.3, -0.03, s * 0.4, 0.12, 0.56, { axis: 'x', seg: 12 });
            m.mat(M.dark).cyl(0.25, -0.03, s * 0.4, 0.095, 0.03, { axis: 'x', seg: 11 });
            m.mat(M.fire).cyl(-0.32, -0.03, s * 0.4, 0.08, 0.02, { axis: 'x', seg: 10 });
            m.mat(M.paint).box(-0.62, 0.08, s * 0.16, 0.26, 0.28, 0.03, { tx: 0.5, sx: -0.1, rx: s * 0.4 });
        });
        m.mat(M.dark).box(-0.04, -0.15, 0, 0.6, 0.05, 0.24);
    });
};
BUILD.srsen = k => {
    k.body(m => {
        m.mat(M.paint).prism([[-0.56, -0.16], [0.5, -0.2], [0.86, -0.04], [0.52, 0.22], [-0.5, 0.24], [-0.7, 0.06]], -0.24, 0.24, 0.06, 0.74);
        m.mat(M.glass).prism([[0.4, 0.04], [0.8, -0.02], [0.56, 0.2], [0.38, 0.25]], -0.16, 0.16, 0.03, 0.8);
        m.mat(M.hazard).box(-0.2, 0.235, 0, 0.12, 0.012, 0.36, { b: 0.003 });
        m.both(s => {
            for (const x of [0.36, -0.44]) {
                m.mat(M.steel).box(x, 0.02, s * 0.42, 0.14, 0.07, 0.4);
                m.mat(M.paint).cyl(x, -0.06, s * 0.76, 0.33, 0.17, { seg: 18, open: true });
                m.mat(M.dark).cyl(x, -0.05, s * 0.76, 0.3, 0.03, { seg: 16 });
            }
            m.mat(M.paintDark).box(0.08, -0.24, s * 0.5, 0.42, 0.13, 0.15);
            m.fine(() => { m.mat(M.hot); for (const z of [-0.035, 0.035])
                m.cyl(0.29, -0.175, s * 0.5 + z, 0.03, 0.012, { axis: 'x', seg: 7, b: 0 }); });
            m.mat(M.paint).box(-0.66, 0.14, s * 0.2, 0.24, 0.24, 0.03, { tx: 0.5, sx: -0.08, rx: s * 0.3 });
        });
    });
    k.turret(1, m => { m.mat(M.dark).dome(0, -0.02, 0, 0.09, { full: true, seg: 9, rings: 4 }); m.mat(M.gun).barrel(0.04, -0.05, 0, 0.36, 0.022, 1.6); });
    for (const s of [1, -1])
        for (const x of [0.36, -0.44])
            k.spin(3 /* PK.SpinY */, 0, x, 0.05, s * 0.76, 36 * s, m => { m.mat(M.light).ring(5, () => m.box(0.15, 0, 0, 0.29, 0.012, 0.05, { rx: 0.25, b: 0.003 })); });
};
BUILD.sup = k => {
    k.body(m => {
        m.mat(M.paint).cyl(-1.0, 0.02, 0, 0.2, 1.75, { axis: 'x', seg: 14, r2: 0.26 });
        m.mat(M.paint).push().move(0.75, 0.02, 0).pitch(-Math.PI / 2).dome(0, 0, 0, 0.26, { seg: 14 }).pop();
        m.mat(M.glass).box(0.72, 0.16, 0, 0.32, 0.12, 0.3, { tx: 0.6, tz: 0.7 });
        m.mat(M.paint).box(-0.98, 0.14, 0, 0.42, 0.5, 0.05, { tx: 0.5, sx: -0.14 });
        m.both(s => {
            m.mat(M.paint).box(-0.1, 0.0, s * 0.82, 0.62, 0.09, 1.3, { b: 0.03, ry: s * 0.22 });
            m.mat(M.paintDark).box(-0.42, 0.01, s * 1.52, 0.36, 0.06, 0.26, { b: 0.02, ry: s * 0.42 });
            m.mat(M.paint).box(-1.0, 0.06, s * 0.36, 0.3, 0.04, 0.5, { b: 0.012, ry: s * 0.24 });
            for (const z of [0.56, 1.08]) {
                m.mat(M.gun).cyl(-0.12 - z * 0.2, -0.1, s * z, 0.12, 0.56, { axis: 'x', seg: 12 });
                m.mat(M.fire).cyl(-0.14 - z * 0.2, -0.1, s * z, 0.085, 0.02, { axis: 'x', seg: 10 });
                m.mat(M.dark).cyl(0.43 - z * 0.2, -0.1, s * z, 0.095, 0.03, { axis: 'x', seg: 10 });
            }
        });
        m.mat(M.dark).box(-0.1, -0.26, 0, 0.9, 0.06, 0.26);
        m.mat(M.hazard).box(-0.1, -0.268, 0, 0.94, 0.02, 0.3, { b: 0.004 });
    });
    k.turret(1, m => { m.mat(M.glass).dome(0, 0, 0, 0.12, { seg: 10 }); m.mat(M.gun).both(s => m.barrel(0.04, 0.06, s * 0.04, 0.3, 0.018, 1.5)); });
};
/* ───────────── Naval ───────────── */
const hullShape = (m, L, W, H, y) => {
    // Boat hull: long hexagon in plan view, stacked and tapered.
    const seg = (x0, x1, w0, w1) => {
        const cx = (x0 + x1) / 2, l = x1 - x0;
        m.push().move(cx, y, 0);
        m.box(0, 0, 0, l, H, Math.max(w0, w1), { b: 0.03 });
        m.pop();
    };
    void seg;
    m.box(-L * 0.12, y, 0, L * 0.68, H, W, { b: 0.04, tz: 1.08 });
    m.push().move(L * 0.22, y, 0).box(L * 0.13, 0, 0, L * 0.28, H, W * 0.72, { b: 0.04, tx: 1.15, tz: 1.05, sx: L * 0.03 }).pop();
    m.push().move(L * 0.47, y, 0).yaw(Math.PI / 4).box(-W * 0.18, 0, W * 0.18, W * 0.5, H, W * 0.5, { b: 0.03, tx: 1.1, tz: 1.1 }).pop();
};
BUILD.stika = k => {
    k.body(m => {
        m.mat(M.dark);
        hullShape(m, 1.5, 0.5, 0.14, -0.12);
        m.mat(M.paint);
        hullShape(m, 1.54, 0.54, 0.18, 0.02);
        m.mat(M.steel).box(-0.12, 0.2, 0, 0.9, 0.03, 0.44);
        m.mat(M.paint).prism([[-0.36, 0.22], [0.06, 0.22], [0.0, 0.46], [-0.32, 0.46]], -0.17, 0.17, 0.03);
        m.mat(M.window).box(0.035, 0.32, 0, 0.03, 0.09, 0.28, { rz: 0.24 });
        m.mat(M.steel).cyl(-0.24, 0.46, 0, 0.02, 0.32, { seg: 5 });
        m.mat(M.light).box(-0.24, 0.68, 0, 0.05, 0.04, 0.26);
        m.both(s => { m.mat(M.gun).cyl(-0.62, 0.2, s * 0.13, 0.05, 0.2, { axis: 'x', seg: 8 }); m.mat(M.hot).cyl(-0.63, 0.2, s * 0.13, 0.03, 0.02, { axis: 'x', seg: 7 }); });
    });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.2, 0, 0.14, 0.12, { seg: 12 }); m.mat(M.paint).box(-0.02, -0.08, 0, 0.26, 0.15, 0.24, { tx: 0.75, tz: 0.8, b: 0.03 }); });
    k.gun(0, 0.1, m => { m.mat(M.gun).barrel(0.08, 0.02, 0, 0.42, 0.028, 1.6); });
};
BUILD.jeseter = k => {
    k.body(m => {
        m.mat(M.dark);
        hullShape(m, 2.5, 0.66, 0.2, -0.16);
        m.mat(M.paint);
        hullShape(m, 2.56, 0.72, 0.24, 0.04);
        m.mat(M.steel).box(-0.2, 0.28, 0, 1.6, 0.03, 0.6);
        m.mat(M.paint).prism([[-0.22, 0.3], [0.42, 0.3], [0.3, 0.72], [-0.16, 0.72]], -0.25, 0.25, 0.04);
        m.mat(M.window).box(0.37, 0.5, 0, 0.03, 0.12, 0.42, { rz: 0.28 });
        m.mat(M.paintDark).box(-0.72, 0.3, 0, 0.36, 0.3, 0.42, { tx: 0.8, b: 0.03 });
        stack(m, -0.72, 0.58, 0, 0.1, 0.22);
        m.mat(M.steel).mast(0.04, 0.72, 0, 0.2, 0.1, 0.5, 3, 0.016);
        m.mat(M.hazard).cyl(-1.02, 0.29, 0, 0.19, 0.012, { seg: 16 });
    });
    k.spin(3 /* PK.SpinY */, 0, 0.04, 1.24, 0, 2.4, m => { m.mat(M.light).box(0, 0, 0, 0.05, 0.1, 0.46); });
    k.turret(0, m => { m.mat(M.dark).cyl(0, -0.16, 0, 0.17, 0.12, { seg: 12 }); m.both(s => m.push().move(0, 0, s * 0.18).pitch(0.35).mat(M.paintDark).box(0, -0.07, 0, 0.42, 0.18, 0.2, { b: 0.02 }).fine(() => { m.mat(M.hot).cyl(0.21, 0.02, -0.04, 0.035, 0.012, { axis: 'x', seg: 7, b: 0 }); m.cyl(0.21, 0.02, 0.05, 0.035, 0.012, { axis: 'x', seg: 7, b: 0 }); }).pop()); });
    k.turret(1, m => { m.mat(M.dark).cyl(0, -0.2, 0, 0.18, 0.14, { seg: 12 }); m.mat(M.paint).box(-0.02, -0.07, 0, 0.32, 0.18, 0.3, { tx: 0.72, tz: 0.8, b: 0.035 }); });
    k.gun(1, 0.12, m => { m.mat(M.gun).barrel(0.1, 0.03, 0, 0.5, 0.034, 1.5); });
};
BUILD.sumec = k => {
    k.body(m => {
        m.mat(M.dark);
        hullShape(m, 3.7, 1.0, 0.26, -0.2);
        m.mat(M.paint);
        hullShape(m, 3.78, 1.08, 0.32, 0.06);
        m.mat(M.steel).box(-0.3, 0.38, 0, 2.5, 0.04, 0.92);
        m.both(s => m.mat(M.rust).box(-0.2, 0.1, s * 0.56, 2.2, 0.06, 0.03));
        m.mat(M.paint).box(0, 0.42, 0, 1.05, 0.3, 0.74, { b: 0.05, tx: 0.92 });
        m.mat(M.paint).prism([[-0.05, 0.7], [0.44, 0.7], [0.32, 1.16], [0.02, 1.16]], -0.27, 0.27, 0.045);
        m.mat(M.window).box(0.4, 0.94, 0, 0.03, 0.12, 0.44, { rz: 0.26 });
        stack(m, -0.34, 0.7, 0, 0.16, 0.5);
        m.mat(M.steel).mast(0.14, 1.16, 0, 0.24, 0.1, 0.6, 3, 0.018);
        m.mat(M.brass).both(s => m.box(0.0, 0.72, s * 0.34, 0.3, 0.1, 0.1));
    });
    k.spin(3 /* PK.SpinY */, 0, 0.14, 1.78, 0, 1.8, m => { m.mat(M.light).box(0, 0, 0, 0.06, 0.12, 0.6); });
    for (const i of [0, 1]) {
        k.turret(i, m => { m.mat(M.dark).cyl(0, -0.28, 0, 0.36, 0.2, { seg: 18 }); m.mat(M.paint).prism([[-0.4, -0.1], [0.34, -0.1], [0.42, 0.02], [0.24, 0.2], [-0.36, 0.2]], -0.36, 0.36, 0.05, 0.84); m.mat(M.steel).box(-0.2, 0.2, 0, 0.2, 0.05, 0.5); });
        k.gun(i, 0.22, m => { m.push().pitch(0.12).mat(M.gun); for (const z of [-0.2, 0, 0.2])
            m.barrel(0.3, 0.02, z, 0.82, 0.05, 1.5); m.pop(); });
    }
    k.turret(2, m => { m.mat(M.dark).cyl(0, -0.14, 0, 0.12, 0.12, { seg: 10 }); m.mat(M.paintDark).box(0, -0.03, 0, 0.18, 0.12, 0.16); m.push().pitch(0.5).mat(M.gun).both(s => m.barrel(0.04, 0.03, s * 0.045, 0.34, 0.018, 1.6)).pop(); });
};
