// The five giants. Named after old Slavic gods, designed from scratch for this game.
import { M } from './mesh.js';
import { BUILD } from './kit.js';
const lamp = (m, x, y, z, r) => { m.mat(M.lamp).cyl(x, y, z, r, 0.05, { axis: 'x', seg: 10 }); };
const smoke = (m, x, y, z, r, h) => {
    m.mat(M.dark).cyl(x, y, z, r, h, { r2: r * 0.8, seg: 12 });
    m.mat(M.rust).cyl(x, y + h - 0.1, z, r * 1.02, 0.1, { seg: 12 });
    m.fine(() => { m.mat(M.steel).cyl(x, y + h * 0.4, z, r * 1.05, 0.06, { seg: 12 }); });
    m.mat(M.hot).cyl(x, y + h + 0.005, z, r * 0.6, 0.02, { seg: 10 });
};
const ladder = (m, x, y, z, h) => { m.fine(() => { m.mat(M.light); for (let i = 0; i < h / 0.12; i++)
    m.box(x, y + i * 0.12, z, 0.02, 0.02, 0.18, { b: 0 }); }); };
/* Svarog: a blast furnace on four crawlers. */
BUILD.svarog = k => {
    k.body(m => {
        m.both(s => {
            for (const x of [1.35, -1.35]) {
                m.push().move(x, 0, s * 1.45);
                m.tread(-0.95, 0.95, 0, 0.78, 0.86, 5);
                m.mat(M.paint).box(0, 0.5, s * 0.02, 1.5, 0.5, 0.9, { b: 0.08, tx: 0.86, tz: 0.9 });
                m.mat(M.hazard).box(0, 0.62, s * 0.46, 1.3, 0.12, 0.04, { b: 0.01 });
                m.mat(M.dark).cyl(0, 0.95, 0, 0.3, 0.3, { seg: 14 });
                m.pop();
            }
        });
        // Chassis
        m.mat(M.steel).box(0, 1.05, 0, 4.3, 0.36, 2.5, { b: 0.08 });
        m.mat(M.paint).box(0.1, 1.38, 0, 3.7, 0.34, 2.9, { b: 0.1, tx: 0.95, tz: 0.92 });
        m.mat(M.dark).grille(-1.5, 1.72, 0, 0.7, 1.5, 9, 0.05);
        // Furnace body with glowing slits
        m.mat(M.dark).cyl(-0.2, 1.7, 0, 1.12, 1.2, { seg: 22, r2: 0.92 });
        m.mat(M.fire).cyl(-0.2, 2.02, 0, 1.09, 0.1, { seg: 22, b: 0 });
        m.mat(M.fire).cyl(-0.2, 2.36, 0, 1.03, 0.08, { seg: 22, b: 0 });
        m.push().move(-0.2, 1.72, 0).ring(9, () => { m.mat(M.paintDark).box(1.06, 0, 0, 0.16, 1.12, 0.26, { b: 0.04, tx: 0.9 }); }).pop();
        m.mat(M.copper).cyl(-0.2, 1.68, 0, 1.2, 0.14, { seg: 22 });
        // Mouth that swallows wrecks
        m.mat(M.paint).prism([[1.7, 0.66], [2.5, 0.42], [2.66, 0.6], [2.5, 1.5], [1.7, 1.72]], -0.95, 0.95, 0.07);
        m.mat(M.fire).box(2.56, 0.66, 0, 0.1, 0.62, 1.4, { rz: 0.18, b: 0.02 });
        m.mat(M.gun);
        for (let i = 0; i < 6; i++) {
            const z = -0.7 + i * 0.28;
            m.box(2.66, 0.58, z, 0.12, 0.24, 0.13, { tx: 0.2, tz: 0.4, b: 0.02 });
            m.box(2.6, 1.3, z + 0.1, 0.12, 0.24, 0.13, { tx: 1, b: 0.02 });
        }
        m.both(s => { smoke(m, -1.75, 1.7, s * 0.95, 0.24, 1.9); smoke(m, -1.2, 1.7, s * 1.18, 0.17, 1.3); lamp(m, 1.95, 1.62, s * 0.8, 0.09); ladder(m, -0.6, 0.9, s * 1.52, 0.9); m.mat(M.copper).pipe([[-1.6, 1.8, s * 0.55], [-1.2, 2.5, s * 0.62], [-0.7, 2.62, s * 0.5]], 0.09); });
        m.mat(M.window).box(1.62, 1.86, 0, 0.06, 0.2, 0.9);
        m.mat(M.paint).box(1.3, 1.7, 0, 0.7, 0.46, 1.1, { b: 0.06, tx: 0.8 });
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.24, 0, 0.82, 0.18, { seg: 20 });
        m.mat(M.paint).prism([[-0.85, -0.06], [0.6, -0.06], [0.86, 0.22], [0.5, 0.66], [-0.7, 0.66]], -0.68, 0.68, 0.09, 0.8);
        m.mat(M.fire).box(-0.1, 0.665, 0, 0.7, 0.02, 0.5, { b: 0.004 });
        m.mat(M.dark).grille(-0.1, 0.68, 0, 0.8, 0.62, 7, 0.05);
        m.both(s => m.mat(M.copper).pipe([[-0.7, 0.3, s * 0.6], [0.2, 0.42, s * 0.72], [0.9, 0.3, s * 0.36]], 0.07));
    });
    k.gun(0, 0.4, m => {
        m.push().move(0.6, 0.24, 0).pitch(0.16);
        m.mat(M.gun).cyl(0, 0, 0, 0.36, 0.7, { axis: 'x', seg: 16 });
        m.mat(M.dark).cyl(0.6, 0, 0, 0.27, 1.0, { axis: 'x', seg: 16 });
        m.mat(M.copper).cyl(0.85, 0, 0, 0.31, 0.12, { axis: 'x', seg: 16 }).cyl(1.2, 0, 0, 0.31, 0.12, { axis: 'x', seg: 16 });
        m.mat(M.steel).cyl(1.5, 0, 0, 0.36, 0.26, { axis: 'x', seg: 16, r2: 0.4 });
        m.mat(M.fire).cyl(1.752, 0, 0, 0.3, 0.02, { axis: 'x', seg: 14 });
        m.pop();
    });
    for (const i of [1, 2]) {
        k.turret(i, m => { m.mat(M.dark).cyl(0, -0.12, 0, 0.36, 0.14, { seg: 16 }); m.mat(M.paint).prism([[-0.38, 0], [0.26, 0], [0.36, 0.1], [0.2, 0.3], [-0.32, 0.3]], -0.3, 0.3, 0.05, 0.82); });
        k.gun(i, 0.16, m => { m.mat(M.gun).both(s => m.barrel(0.28, 0.12, s * 0.13, 0.76, 0.05, 1.6)); });
    }
    for (const i of [3, 4]) {
        k.turret(i, m => { m.mat(M.dark).cyl(0, -0.62, 0, 0.2, 0.6, { seg: 12 }); m.mat(M.paintDark).box(0, -0.02, 0, 0.34, 0.24, 0.36, { b: 0.04 }); });
        k.gun(i, 0.08, m => { m.push().pitch(0.5).mat(M.gun).both(s => m.barrel(0.1, 0.12, s * 0.1, 0.66, 0.032, 1.6)).pop(); });
    }
};
/* Triglav: three heads on four legs. */
BUILD.triglav = k => {
    k.body(m => {
        m.mat(M.dark).cyl(0, 2.35, 0, 0.95, 0.5, { seg: 18, r2: 1.1 });
        m.mat(M.paint).push().move(0, 2.8, 0).scale(1.12, 1, 1).cyl(0, 0, 0, 1.12, 0.52, { seg: 10, r2: 0.86, b: 0.09 }).pop();
        m.mat(M.paint).prism([[-1.5, 2.55], [-0.5, 2.5], [-0.4, 3.2], [-0.9, 3.5], [-1.5, 3.2]], -0.62, 0.62, 0.09, 0.85);
        m.mat(M.fire).box(-1.52, 2.7, 0, 0.05, 0.3, 0.7);
        m.mat(M.dark).grille(-1.0, 3.42, 0, 0.6, 0.8, 7, 0.06);
        m.both(s => { m.mat(M.copper).pipe([[-1.1, 3.4, s * 0.4], [-0.4, 3.62, s * 0.52], [0.3, 3.5, s * 0.5]], 0.09); smoke(m, -1.15, 3.2, s * 0.62, 0.13, 0.75); });
        m.mat(M.blue).cyl(0, 2.32, 0, 0.5, 0.05, { seg: 14 });
        m.mat(M.window).box(0.98, 2.92, 0, 0.05, 0.18, 0.8);
        // Necks
        const neck = (x, z) => {
            m.mat(M.dark).pipe([[x * 0.35, 3.2, z * 0.45], [x * 0.55, 3.8, z * 0.75], [x * 0.92, 4.22, z]], 0.17, 10);
            m.mat(M.light).pipe([[x * 0.3, 3.3, z * 0.4 + 0.16], [x * 0.6, 3.95, z * 0.75 + 0.14]], 0.05, 6);
        };
        neck(1.0, 0);
        neck(0.55, -1.15);
        neck(0.55, 1.15);
    });
    for (const i of [0, 1, 2])
        k.turret(i, m => {
            const c = i === 0 ? 1.18 : 1;
            m.scale(c);
            m.mat(M.dark).dome(0, 0, 0, 0.26, { full: true, seg: 12, rings: 6 });
            m.mat(M.paint).prism([[-0.4, -0.2], [0.5, -0.22], [0.82, -0.02], [0.6, 0.2], [0.1, 0.42], [-0.46, 0.3]], -0.3, 0.3, 0.06, 0.74);
            m.mat(M.gun).cyl(0.66, 0.0, 0, 0.17, 0.2, { axis: 'x', seg: 14, r2: 0.2 });
            m.mat(M.blue).cyl(0.865, 0.0, 0, 0.14, 0.02, { axis: 'x', seg: 14 });
            m.both(s => { m.mat(M.paintDark).box(-0.12, 0.26, s * 0.22, 0.5, 0.12, 0.1, { rz: 0.26, b: 0.025 }); m.mat(M.blue).box(0.42, 0.1, s * 0.27, 0.16, 0.04, 0.04, { b: 0.006 }); });
            m.fine(() => { m.mat(M.brass).box(-0.1, 0.42, 0, 0.3, 0.05, 0.08); });
        });
    let i = 0;
    for (const s of [1, -1])
        for (const f of [1, -1]) {
            const ph = [0, 1, 1, 0][i++];
            k.leg({ hx: f * 0.62, hy: 2.62, hz: s * 0.7, fx: f * 1.75, fz: s * 1.75, l1: 1.85, l2: 2.75, ph }, m => {
                m.mat(M.dark).cyl(0, 0, -0.26, 0.34, 0.52, { axis: 'z', seg: 14 });
                m.mat(M.paint).box(0.95, -0.24, 0, 1.6, 0.48, 0.42, { b: 0.08, tx: 0.92, tz: 0.8 });
                m.mat(M.light).both(q => m.cyl(0.2, -0.24, q * 0.17, 0.06, 1.3, { axis: 'x', seg: 7 }));
            }, m => {
                m.mat(M.dark).cyl(0, 0, -0.24, 0.29, 0.48, { axis: 'z', seg: 14 });
                m.mat(M.paint).box(0.85, -0.2, 0, 1.4, 0.4, 0.36, { b: 0.07 });
                m.mat(M.steel).cyl(1.5, 0, 0, 0.17, 1.15, { axis: 'x', seg: 12, r2: 0.12 });
                m.mat(M.dark).cyl(2.6, 0, 0, 0.42, 0.16, { axis: 'x', seg: 12, r2: 0.5 });
                m.mat(M.blue).box(0.9, 0.2, 0, 0.8, 0.03, 0.06, { b: 0.006 });
            });
        }
};
/* Perun: armoured airship carrying its own thunderstorm. */
BUILD.perun = k => {
    k.body(m => {
        // Hull from tapered drums
        const R = [0.34, 0.78, 1.04, 1.12, 1.06, 0.82, 0.4], X = [-2.5, -1.9, -1.1, -0.1, 0.9, 1.75, 2.35];
        for (let i = 0; i < 6; i++) {
            m.mat(i % 2 ? M.paint : M.paintDark).push().scale(1, 0.72, 1).cyl(X[i], 0, 0, R[i], X[i + 1] - X[i], { axis: 'x', seg: 18, r2: R[i + 1], b: 0.02, open: i > 0 && i < 5 }).pop();
        }
        m.push().scale(1, 0.72, 1);
        m.mat(M.brass);
        for (let i = 1; i < 6; i++)
            m.cyl(X[i] - 0.05, 0, 0, R[i] + 0.035, 0.1, { axis: 'x', seg: 18 });
        m.pop();
        m.mat(M.gun).push().move(2.3, 0, 0).pitch(-Math.PI / 2).cyl(0, 0, 0, 0.3, 0.45, { seg: 12, r2: 0.03 }).pop();
        // Keel gondola
        m.mat(M.dark).box(0.1, -1.05, 0, 2.6, 0.34, 0.7, { b: 0.07, tx: 1.1, tz: 1.15 });
        m.mat(M.window).box(1.38, -0.96, 0, 0.05, 0.16, 0.56);
        m.fine(() => m.both(s => { m.mat(M.window); for (let i = 0; i < 6; i++)
            m.box(-0.9 + i * 0.36, -0.94, s * 0.37, 0.18, 0.1, 0.02, { b: 0.004 }); }));
        // Lightning prongs
        for (const x of [0.9, -0.9]) {
            m.mat(M.copper);
            for (let i = 0; i < 4; i++)
                m.cyl(x, -1.42 + i * 0.09, 0, 0.1 + i * 0.05, 0.055, { seg: 12 });
            m.mat(M.blue).dome(x, -1.46, 0, 0.12, { full: true, seg: 10, rings: 5 });
        }
        m.both(s => {
            for (const x of [1.0, -1.1]) {
                m.mat(M.steel).box(x, -0.12, s * 1.28, 0.3, 0.12, 0.62, { b: 0.03 });
                m.mat(M.paint).cyl(x - 0.42, -0.06, s * 1.66, 0.24, 0.8, { axis: 'x', seg: 14, r2: 0.2 });
                m.mat(M.hot).cyl(x - 0.44, -0.06, s * 1.66, 0.14, 0.02, { axis: 'x', seg: 10 });
            }
            m.mat(M.paint).box(-2.1, 0.0, s * 0.72, 0.9, 0.07, 0.86, { b: 0.02, tx: 0.6, ry: s * 0.24 });
        });
        m.mat(M.paint).box(-2.1, 0.36, 0, 0.95, 1.0, 0.08, { tx: 0.5, sx: -0.26 });
        m.mat(M.paint).box(-2.1, -1.0, 0, 0.8, 0.66, 0.07, { tx: 1.5, sx: 0.12 });
        m.mat(M.steel).box(-0.1, 0.78, 0, 1.6, 0.08, 0.5);
        m.mat(M.red).dome(-2.5, 1.36, 0, 0.05, { full: true, seg: 6, rings: 3 });
    });
    k.turret(2, m => { m.mat(M.dark).cyl(0, -0.08, 0, 0.24, 0.1, { seg: 14 }); m.mat(M.paintDark).box(0, 0, 0, 0.32, 0.2, 0.34, { b: 0.04 }); m.push().pitch(0.4).mat(M.gun).both(s => m.barrel(0.08, 0.1, s * 0.1, 0.52, 0.028, 1.6)).pop(); });
    for (const s of [1, -1])
        for (const x of [1.0, -1.1])
            k.spin(4 /* PK.SpinX */, 0, x + 0.42, -0.06, s * 1.66, 22 * s, m => { m.mat(M.dark).dome(0, 0, 0, 0.09, { full: true, seg: 8, rings: 4 }); m.mat(M.light); for (let i = 0; i < 4; i++)
                m.push().roll((i * Math.PI) / 2).box(0, 0.06, 0, 0.03, 0.46, 0.1, { rx: 0.35, b: 0.006 }).pop(); });
};
/* Radegast: siege howitzer the size of a house. */
BUILD.radegast = k => {
    k.body(m => {
        m.both(s => { for (const x of [1.5, -1.5]) {
            m.push().move(x, 0, s * 1.35);
            m.tread(-1.05, 1.05, 0, 0.7, 0.74, 6);
            m.mat(M.paint).box(0, 0.62, 0, 1.8, 0.16, 0.82, { b: 0.04 });
            m.pop();
        } });
        m.mat(M.steel).box(0, 0.76, 0, 4.2, 0.34, 2.3, { b: 0.07 });
        m.mat(M.paint).prism([[-2.3, 0.86], [2.1, 0.86], [2.5, 1.02], [2.1, 1.38], [-2.3, 1.38]], -0.98, 0.98, 0.08);
        m.mat(M.paint).box(1.7, 1.34, -0.55, 0.9, 0.55, 0.7, { b: 0.06, tx: 0.8 });
        m.mat(M.window).box(2.08, 1.56, -0.55, 0.05, 0.18, 0.56, { rz: 0.2 });
        m.both(s => { m.mat(M.gun).push().move(-2.35, 0.9, s * 0.6).pitch(-0.7).box(-0.35, -0.08, 0, 1.0, 0.18, 0.3, { b: 0.04 }).pop(); m.mat(M.steel).box(-2.78, 0.0, s * 0.6, 0.3, 0.34, 0.5, { b: 0.04 }); lamp(m, 2.42, 1.1, s * 0.7, 0.08); m.mat(M.hazard).box(0, 1.0, s * 0.99, 3.6, 0.1, 0.03, { b: 0.006 }); });
        m.fine(() => { m.mat(M.brass); for (let i = 0; i < 4; i++)
            m.cyl(1.5 + (i % 2) * 0.3, 1.36, 0.35 + Math.floor(i / 2) * 0.34, 0.13, 0.62, { seg: 12, r2: 0.12 }); });
        smoke(m, -2.0, 1.36, 0.68, 0.12, 0.5);
        smoke(m, -2.0, 1.36, -0.68, 0.12, 0.5);
    });
    k.turret(0, m => {
        m.mat(M.dark).cyl(0, -0.66, 0, 1.0, 0.2, { seg: 24 });
        m.mat(M.paint).cyl(0, -0.48, 0, 0.94, 0.24, { seg: 24 });
        m.both(s => m.mat(M.paint).prism([[-0.8, -0.28], [0.5, -0.28], [0.2, 0.62], [-0.36, 0.62]], s * 0.62 - 0.12, s * 0.62 + 0.12, 0.05));
        m.mat(M.steel).box(-1.0, -0.26, 0, 0.7, 0.5, 1.0, { b: 0.07 });
        m.mat(M.hazard).box(-1.36, -0.2, 0, 0.03, 0.12, 0.96, { b: 0.006 });
    });
    k.gun(0, 0.85, m => {
        m.push().move(-0.1, 0.32, 0).pitch(0.4);
        m.mat(M.gun).cyl(-0.95, 0, 0, 0.42, 1.3, { axis: 'x', seg: 18 });
        m.mat(M.steel).cyl(-1.15, 0, 0, 0.34, 0.24, { axis: 'x', seg: 16 });
        m.mat(M.gun).cyl(0.3, 0, 0, 0.29, 2.2, { axis: 'x', seg: 16, r2: 0.25 });
        m.mat(M.gun).cyl(2.4, 0, 0, 0.24, 1.6, { axis: 'x', seg: 16, r2: 0.22 });
        m.mat(M.copper);
        for (const x of [0.5, 1.2, 1.9])
            m.cyl(x, 0, 0, 0.33, 0.12, { axis: 'x', seg: 16 });
        m.mat(M.steel).cyl(3.75, 0, 0, 0.36, 0.42, { axis: 'x', seg: 16 });
        m.mat(M.dark).cyl(4.165, 0, 0, 0.2, 0.012, { axis: 'x', seg: 14 });
        m.both(s => m.mat(M.light).cyl(-0.3, 0.42, s * 0.24, 0.09, 1.7, { axis: 'x', seg: 9 }));
        m.pop();
    });
    k.turret(1, m => { m.mat(M.dark).cyl(0, -0.36, 0, 0.18, 0.34, { seg: 12 }); m.mat(M.paintDark).box(0, 0, 0, 0.3, 0.2, 0.32, { b: 0.035 }); m.push().pitch(0.5).mat(M.gun).both(s => m.barrel(0.08, 0.1, s * 0.1, 0.56, 0.028, 1.6)).pop(); });
};
/* Vodník: crab machine with copper back plates. */
BUILD.vodnik = k => {
    k.body(m => {
        m.push().move(-0.1, 1.05, 0).scale(1.12, 1, 1.28);
        m.mat(M.dark).cyl(0, -0.35, 0, 1.2, 0.36, { seg: 18, r2: 1.55 });
        m.mat(M.paint).cyl(0, 0, 0, 1.58, 0.34, { seg: 18, r2: 1.42, b: 0.07 });
        m.mat(M.copper).cyl(0, 0.33, 0, 1.4, 0.08, { seg: 18 });
        m.mat(M.paint).cyl(0, 0.4, 0, 1.34, 0.36, { seg: 18, r2: 0.96, b: 0.07 });
        m.pop();
        m.mat(M.copper);
        for (let i = 0; i < 5; i++)
            m.box(-1.25 + i * 0.42, 1.66 - Math.abs(i - 2.4) * 0.05, 0, 0.12, 0.3, 1.3 - Math.abs(i - 2) * 0.2, { tx: 0.4, tz: 0.7, b: 0.03 });
        m.mat(M.paint).prism([[1.0, 0.86], [1.9, 0.8], [2.05, 1.0], [1.6, 1.46], [1.0, 1.6]], -0.66, 0.66, 0.08, 0.8);
        m.both(s => { m.mat(M.dark).cyl(1.62, 1.42, s * 0.34, 0.1, 0.34, { seg: 9 }); m.mat(M.lamp).dome(1.64, 1.8, s * 0.34, 0.15, { full: true, seg: 11, rings: 6 }); m.mat(M.hot).box(-1.66, 1.16, s * 0.5, 0.06, 0.2, 0.4); });
        m.mat(M.window).box(1.93, 1.02, 0, 0.05, 0.14, 0.7, { rz: 0.7 });
        smoke(m, -1.2, 1.7, 0.7, 0.13, 0.5);
        smoke(m, -1.2, 1.7, -0.7, 0.13, 0.5);
    });
    k.turret(1, m => { m.mat(M.dark).cyl(0, -0.4, 0, 0.6, 0.34, { seg: 18 }); m.mat(M.paint).prism([[-0.6, -0.06], [0.46, -0.06], [0.62, 0.1], [0.36, 0.38], [-0.54, 0.38]], -0.52, 0.52, 0.07, 0.8); });
    k.gun(1, 0.26, m => { m.mat(M.gun); for (const z of [-0.26, 0, 0.26])
        m.barrel(0.46, 0.14, z, 1.1, 0.07, 1.5); });
    k.turret(2, m => { m.mat(M.dark).cyl(0, -0.4, 0, 0.26, 0.36, { seg: 12 }); m.both(s => m.push().move(0, 0.06, s * 0.44).pitch(0.5).mat(M.paintDark).box(0, -0.16, 0, 0.56, 0.32, 0.42, { b: 0.035 }).fine(() => { m.mat(M.hot); for (const y of [-0.07, 0.07])
        for (const z of [-0.12, 0, 0.12])
            m.cyl(0.28, y, z, 0.045, 0.014, { axis: 'x', seg: 7, b: 0 }); }).pop()); });
    let i = 0;
    for (const s of [1, -1])
        for (const f of [0.75, -0.05, -0.85]) {
            const ph = (i++ + (s > 0 ? 0 : 1)) % 2;
            k.leg({ hx: f, hy: 1.1, hz: s * 1.45, fx: f * 1.7, fz: s * 3.0, l1: 1.15, l2: 1.7, ph }, m => {
                m.mat(M.dark).cyl(0, 0, -0.18, 0.22, 0.36, { axis: 'z', seg: 12 });
                m.mat(M.paint).box(0.55, -0.16, 0, 1.0, 0.32, 0.34, { b: 0.06, tz: 0.8 });
            }, m => { m.mat(M.copper).cyl(0, 0, -0.17, 0.2, 0.34, { axis: 'z', seg: 12 }); m.mat(M.paintDark).cyl(0.05, 0, 0, 0.19, 1.65, { axis: 'x', seg: 9, r2: 0.05 }); });
        }
    for (const s of [1, -1])
        k.claw(s, 1.35, 1.0, s * 1.05, m => {
            m.mat(M.dark).dome(0, 0, 0, 0.26, { full: true, seg: 11, rings: 5 });
            m.mat(M.paint).push().yaw(s * 0.45).box(0.5, -0.2, 0, 1.0, 0.4, 0.42, { b: 0.07 }).pop();
            m.push().move(0.95, 0, s * 0.42).yaw(-s * 0.25);
            m.mat(M.paint).box(0.42, -0.3, 0, 0.9, 0.6, 0.66, { b: 0.1, tx: 0.9 });
            m.mat(M.gun).push().move(0.8, 0.16, 0).pitch(0.22).box(0.45, -0.1, 0, 1.0, 0.22, 0.4, { b: 0.04, tx: 0.9 }).pop();
            m.push().move(0.8, -0.16, 0).pitch(-0.2).box(0.42, -0.12, 0, 0.92, 0.2, 0.36, { b: 0.04 }).pop();
            m.fine(() => { m.mat(M.light); for (let q = 0; q < 4; q++) {
                m.box(1.0 + q * 0.2, 0.02 + q * 0.03, 0, 0.09, 0.12, 0.24, { tx: 0.3, b: 0.01 });
            } });
            m.pop();
        });
};
