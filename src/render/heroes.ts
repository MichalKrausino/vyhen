// Commanders: bigger and richer than anybody around them, each a figure one recognizes at a glance.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, KITS, Kit, PK } from './kit.js';
import { belly, eyes, feelers, jaws, leg } from './roj.js';
import { band, dart, quartz } from './krystaly.js';
import { chain, drum, eyes as lights, rag, skull, spike } from './rez.js';

const pi = Math.PI, sin = Math.sin, cos = Math.cos;

/* ───────────── Hutmistr: a foundry on two legs ───────────── */

BUILD.hutmistr = k => {
  k.body(m => {
    // Hips
    m.mat(M.dark).cyl(0, 0.98, 0, 0.3, 0.26, { seg: 14 });
    m.mat(M.steel).box(0, 0.98, 0, 0.44, 0.22, 0.86, { b: 0.05 });
    m.mat(M.paintDark).box(0.27, 0.86, 0, 0.1, 0.34, 0.34, { b: 0.03 });
    // The boiler he wears for a belly, bound with brass
    m.mat(M.paint).cut([[1.18, 0.4], [1.3, 0.56], [1.82, 0.62], [2.04, 0.5], [2.12, 0.3]], 14, { thin: 0.96 });
    m.mat(M.brass).tor(0, 1.32, 0, 0.575, 0.045, { seg: 22 }).tor(0, 1.82, 0, 0.625, 0.045, { seg: 22 });
    m.fine(() => { m.mat(M.brass); m.ring(12, () => m.cyl(0.6, 1.545, 0, 0.026, 0.03, { axis: 'x', seg: 5, b: 0 })); });
    // Shoulders like anvils
    m.both(s => {
      m.mat(M.paint).push().move(-0.02, 1.86, s * 0.74).roll(s * -0.16).prism([[-0.42, -0.06], [0.36, -0.06], [0.46, 0.1], [0.3, 0.3], [-0.3, 0.34], [-0.48, 0.12]], s > 0 ? -0.2 : -0.24, s > 0 ? 0.24 : 0.2, 0.05, 0.82).pop();
      m.mat(M.brass).push().move(-0.02, 1.86, s * 0.74).roll(s * -0.16).box(0.0, -0.075, s * 0.02, 0.84, 0.06, 0.48, { b: 0.015 }).pop();
      m.fine(() => { m.mat(M.light); for (const x of [-0.26, -0.02, 0.22]) m.cyl(x, 2.17, s * 0.76, 0.034, 0.03, { seg: 6, b: 0 }); });
    });
    // Head under a founder's wide hat, light only in the slit
    m.mat(M.dark).cyl(0.06, 2.06, 0, 0.21, 0.24, { seg: 12, r2: 0.18 });
    m.mat(M.hot).box(0.25, 2.14, 0, 0.05, 0.055, 0.24, { b: 0.01 });
    m.mat(M.brass).cyl(0.05, 2.27, 0, 0.37, 0.035, { seg: 20, r2: 0.34 });
    m.mat(M.paint).push().move(0.05, 2.3, 0).dome(0, 0, 0, 0.21, { sy: 0.95, seg: 14, rings: 4 }).pop();
    m.fine(() => m.mat(M.brass).box(0.05, 2.33, 0, 0.44, 0.13, 0.05, { b: 0.02 }));
    // Furnace works on his back: two chimneys, a coal box, pipes
    m.mat(M.paintDark).box(-0.62, 1.24, 0, 0.36, 0.62, 0.72, { b: 0.05, tx: 0.86 });
    m.both(s => {
      m.mat(M.dark).cyl(-0.62, 1.8, s * 0.2, 0.115, 0.82, { seg: 11, r2: 0.09 });
      m.mat(M.brass).cyl(-0.62, 2.5, s * 0.2, 0.125, 0.07, { seg: 11 });
      m.fine(() => { m.mat(M.hot).cyl(-0.62, 2.62, s * 0.2, 0.075, 0.02, { seg: 9, b: 0 }); m.mat(M.copper).pipe([[-0.56, 1.4, s * 0.38], [-0.3, 1.18, s * 0.6], [0.2, 1.2, s * 0.56], [0.46, 1.42, s * 0.36]], 0.045, 7); });
    });
    m.fine(() => { m.mat(M.dark).grille(-0.81, 1.36, 0, 0.05, 0.54, 6, 0.4, 'z'); m.mat(M.oreDark).rock(-0.62, 1.84, 0, 0.13, 0.13, 4); });
  });
  // Mouth of the furnace: this is where the slag flies out
  k.gun(1, 0.07, m => {
    m.mat(M.dark).cyl(0.0, 1.5, 0, 0.34, 0.12, { axis: 'x', seg: 18 });
    m.mat(M.brass).push().move(0.13, 1.5, 0).pitch(-pi / 2).tor(0, 0, 0, 0.31, 0.045, { seg: 20 }).pop();
    m.mat(M.fire).cyl(0.105, 1.5, 0, 0.27, 0.03, { axis: 'x', seg: 16, b: 0 });
    m.fine(() => { m.mat(M.gun); for (const z of [-0.14, 0, 0.14]) m.box(0.15, 1.26, z, 0.035, 0.48, 0.035, { b: 0.008 }); m.box(0.15, 1.48, 0, 0.03, 0.035, 0.54, { b: 0.008 }); });
  }, 0.5);
  // Right arm: raised with the steam hammer, comes down from above
  k.whip(0, 0.0, 1.92, 0.86, 2.05, m => {
    m.mat(M.dark).cyl(0, 0, -0.14, 0.19, 0.3, { axis: 'z', seg: 12 });
    m.mat(M.paint).push().pitch(-0.75).box(0.24, -0.13, 0.06, 0.5, 0.26, 0.28, { b: 0.05 }).pop();
    m.mat(M.dark).cyl(0.34, -0.32, -0.08, 0.14, 0.28, { axis: 'z', seg: 11 });
    m.mat(M.paintDark).push().move(0.34, -0.32, 0.06).pitch(1.15).box(0.26, -0.12, 0, 0.46, 0.24, 0.24, { b: 0.045 }).pop();
    // Haft and head
    m.mat(M.light).push().move(0.5, 0.1, 0.06).pitch(1.72).cyl(-0.34, 0, 0, 0.055, 1.24, { axis: 'x', seg: 9 }).pop();
    m.push().move(0.38, 0.92, 0.06).pitch(0.15);
    m.mat(M.steel).box(0, -0.2, 0, 0.78, 0.42, 0.44, { b: 0.06 });
    m.mat(M.brass).box(0.2, -0.215, 0, 0.09, 0.45, 0.47, { b: 0.015 }).box(-0.2, -0.215, 0, 0.09, 0.45, 0.47, { b: 0.015 });
    m.mat(M.hot).box(0.41, -0.15, 0, 0.06, 0.32, 0.34, { b: 0.02 });
    m.fine(() => m.mat(M.copper).cyl(-0.46, 0.01, 0, 0.09, 0.14, { axis: 'x', seg: 9 }));
    m.pop();
  });
  // Left arm: tongs that hold a glowing billet
  k.bob(0.0, 1.9, -0.86, 0.018, 2.1, m => {
    m.mat(M.dark).cyl(0, 0, -0.16, 0.19, 0.3, { axis: 'z', seg: 12 });
    m.mat(M.paint).push().pitch(-0.95).box(0.26, -0.13, -0.06, 0.52, 0.26, 0.28, { b: 0.05 }).pop();
    m.mat(M.dark).cyl(0.32, -0.42, -0.2, 0.14, 0.28, { axis: 'z', seg: 11 });
    m.mat(M.paintDark).push().move(0.32, -0.42, -0.06).pitch(0.18).box(0.28, -0.13, 0, 0.5, 0.26, 0.26, { b: 0.045 }).pop();
    m.mat(M.gun).push().move(0.82, -0.32, -0.06);
    m.both(s => m.limb([[0, 0, s * 0.04], [0.2, 0, s * 0.18], [0.44, 0, s * 0.15], [0.52, 0, s * 0.05]], [0.06, 0.06, 0.05, 0.03], { seg: 6 }));
    m.pop();
    m.mat(M.hot).box(1.2, -0.38, -0.06, 0.24, 0.13, 0.13, { b: 0.02 });
  });
  for (const s of [1, -1]) k.leg({ hx: -0.02, hy: 1.08, hz: s * 0.42, fx: 0.1, fz: s * 0.56, l1: 0.56, l2: 0.6, ph: s > 0 ? 0 : 1 }, m => {
    m.mat(M.dark).cyl(0, 0, -0.19, 0.22, 0.38, { axis: 'z', seg: 12 });
    m.mat(M.paint).box(0.28, -0.2, 0, 0.5, 0.41, 0.4, { b: 0.06, tz: 0.85 });
    m.fine(() => m.mat(M.brass).box(0.3, 0.19, 0, 0.32, 0.05, 0.24, { b: 0.015 }));
  }, m => {
    m.mat(M.dark).cyl(0, 0, -0.19, 0.19, 0.38, { axis: 'z', seg: 12 });
    m.mat(M.brass).cyl(0.0, 0, -0.215, 0.11, 0.43, { axis: 'z', seg: 9 });
    m.mat(M.paint).box(0.27, -0.18, 0, 0.44, 0.37, 0.38, { b: 0.06, tz: 1.1 });
    m.mat(M.steel).box(0.56, -0.26, 0, 0.14, 0.72, 0.56, { b: 0.04 });
    m.mat(M.brass).box(0.55, 0.44, 0, 0.1, 0.08, 0.46, { b: 0.02 });
  });
};

/* ───────────── Mravkolev: a lion among ants ───────────── */

BUILD.mravkolev = k => {
  k.body(m => {
    // Broad flat abdomen, bristling along its sides
    belly(m, -0.02, -1.28, 0.66, 0.42, 0.62, 9, M.krunyr, M.chitin, -0.14);
    m.both(s => {
      for (let i = 0; i < 6; i++) {
        const t = i / 5, x = -0.18 - t * 0.92, w = 0.54 * sin(0.5 + t * 1.9), y = 0.74 - t * 0.1;
        m.mat(i % 2 ? M.slonovina : M.rohovina).limb([[x, y, s * w], [x - 0.16, y + 0.2, s * (w + 0.18)], [x - 0.42, y + 0.34, s * (w + 0.3)]], [0.075, 0.05, 0.008], { seg: 6 });
      }
    });
    m.mat(M.slonovina); for (let i = 0; i < 4; i++) { const x = -0.32 - i * 0.24, y = 1.0 - i * 0.045; m.limb([[x, y, 0], [x - 0.16, y + 0.2, 0], [x - 0.36, y + 0.27, 0]], [0.07, 0.045, 0.008], { seg: 6 }); }
    // Chest and neck
    m.mat(M.chitin).loft([[-0.2, 0.62, 0.2, 0.3], [0.05, 0.64, 0.3, 0.38], [0.36, 0.62, 0.26, 0.32], [0.62, 0.58, 0.16, 0.22]]);
    m.mat(M.krunyr).loft([[-0.12, 0.8, 0.06, 0.16], [0.06, 0.84, 0.2, 0.36], [0.3, 0.8, 0.18, 0.33], [0.48, 0.72, 0.06, 0.16]], { under: 0.3 });
    // Mane: two wreaths of long spikes around the neck
    for (const [x, R, l, n, o] of [[0.42, 0.27, 0.62, 11, 0], [0.28, 0.31, 0.74, 11, 0.5]] as const) for (let i = 0; i < n; i++) {
      const a = ((i + o) / n) * pi * 2 + pi / 2, c = cos(a), s = sin(a);
      if (s < -0.72) continue;
      const f = 0.74 + 0.26 * s;
      m.mat((i + (o ? 1 : 0)) % 2 ? M.krunyr : M.slonovina).limb([[x, 0.64 + s * R, c * R], [x - 0.12, 0.64 + s * (R + l * 0.42 * f), c * (R + l * 0.42 * f)], [x - 0.42 * f - 0.06, 0.64 + s * (R + l * 0.8 * f), c * (R + l * 0.8 * f)]], [0.078, 0.052, 0.006], { seg: 6 });
    }
    // Flat heavy head
    m.mat(M.krunyr).loft([[0.5, 0.6, 0.12, 0.18], [0.66, 0.62, 0.21, 0.34], [0.9, 0.6, 0.2, 0.38], [1.1, 0.55, 0.12, 0.3], [1.18, 0.52, 0.04, 0.2]], { under: 0.7, seg: 14 });
    m.mat(M.maso).loft([[0.9, 0.47, 0.06, 0.2], [1.08, 0.47, 0.08, 0.24], [1.2, 0.47, 0.03, 0.14]]);
    eyes(m, 1.0, 0.71, 0.24, 0.075); eyes(m, 0.86, 0.79, 0.2, 0.05); eyes(m, 1.1, 0.63, 0.3, 0.045);
    feelers(m, 1.04, 0.7, 0.12, 0.42, 0.7, 0.02);
  });
  // Amber blisters on the back glow as he breathes
  k.pulse(-0.5, 0.98, 0, 0.09, m => { m.mat(M.jantar).both(s => { m.blob(0.14, 0, s * 0.2, 0.12, 0.07, 0.1, 9); m.blob(-0.18, -0.03, s * 0.22, 0.1, 0.06, 0.08, 9); m.fine(() => m.blob(-0.42, -0.08, s * 0.19, 0.075, 0.05, 0.06, 8)); }); });
  jaws(k, 1.08, 0.5, 0.2, 1.02, 0.115, 0.46, M.slonovina, 3);
  // Spikes that shoot at flyers
  k.turret(1, m => { m.mat(M.maso).blob(0, -0.08, 0, 0.15, 0.12, 0.15, 9); m.mat(M.slonovina); for (const z of [-0.09, 0, 0.09]) m.push().pitch(0.55).limb([[0, 0, z], [0.2, 0.02, z * 1.3], [0.42, 0, z * 1.7]], [0.05, 0.034, 0.006], { seg: 6 }).pop(); });
  for (const s of [1, -1]) {
    leg(k, 0.3, 0.6, s * 0.28, 0.86, s * 0.98, 0.62, 0.92, s > 0 ? 0 : 1, 0.105);
    leg(k, 0.04, 0.6, s * 0.34, 0.06, s * 1.22, 0.62, 0.92, s > 0 ? 1 : 0, 0.105);
    leg(k, -0.26, 0.6, s * 0.34, -0.86, s * 1.12, 0.66, 0.96, s > 0 ? 0 : 1, 0.105);
  }
};

/* ───────────── Světlonoš: a being of light in a cage of gold ───────────── */

/** `gh` for the reflections: the same figure, all of it light. */
const bearer = (k: Kit, gh: boolean): void => {
  const A: Mat = gh ? M.kamenS : M.kamen, B: Mat = M.kamenS, D: Mat = gh ? M.kamenS : M.onyx;
  k.body(m => {
    // Robe of stone that ends in a point above the ground
    m.mat(A).cut([[0.1, 0], [0.56, 0.21], [0.96, 0.34], [1.14, 0.24]], 6, { thin: 0.9 });
    m.mat(D).cut([[1.12, 0.18], [1.24, 0.26], [1.3, 0.15]], 6);
    if (!gh) band(m, 0.92, 0.335, 0.08, 6, { thin: 0.9 });
    // Shoulders of basalt and the head between them, a tall stone
    m.both(s => {
      quartz(m.mat(A), -0.02, 1.52, s * 0.24, 0.13, 0.62, 0.95, s * pi / 2 + s * 0.2, { tip: 0.5, root: 0.14 });
      quartz(m.mat(B), -0.1, 1.5, s * 0.2, 0.09, 0.52, 0.55, s * pi / 2 + s * 0.5, { tip: 0.55 });
      m.fine(() => quartz(m.mat(B), 0.08, 1.5, s * 0.22, 0.07, 0.42, 1.2, s * pi / 2 - s * 0.35, { tip: 0.55 }));
      m.mat(D).push().move(0, 1.52, s * 0.24).cut([[-0.13, 0.05], [-0.02, 0.13], [0.07, 0.1]], 6).pop();
    });
    quartz(m.mat(A), 0.02, 1.7, 0, 0.16, 0.66, 0.06, 0, { tip: 0.5, root: 0.24, wide: 1.2 });
    m.mat(M.jadro).both(s => m.box(0.175, 1.88, s * 0.062, 0.03, 0.045, 0.065, { b: 0.006 }));
    // Crown
    if (!gh) { m.mat(M.zlato).tor(0.0, 2.04, 0, 0.2, 0.024, { seg: 16 }); m.fine(() => { m.mat(M.zlato); m.ring(7, i => m.push().move(0.2, 2.04, 0).pitch(-0.22).gem(0, 0, 0, 0.028, i % 2 ? 0.16 : 0.27, { n: 4 }).pop()); }); }
    // The cage around his heart
    if (!gh) { m.mat(M.zlato).tor(0, 1.3, 0, 0.19, 0.022, { seg: 16 }).tor(0, 1.6, 0, 0.19, 0.022, { seg: 16 }); m.ring(5, () => m.limb([[0.19, 1.3, 0], [0.25, 1.45, 0], [0.19, 1.6, 0]], [0.016, 0.016, 0.016], { seg: 5 })); }
  });
  // Heart
  k.pulse(0, 1.45, 0, 0.12, m => { m.mat(M.jadro).gem(0, -0.2, 0, 0.13, 0.4, { n: 6, tip: 0.4, root: 0.4 }); });
  // A ring behind the head, as old pictures show it
  if (!gh) k.spin(PK.SpinX, -1, -0.2, 1.72, 0, 0.35, m => {
    m.mat(M.zlato).push().pitch(-pi / 2).tor(0, 0, 0, 0.52, 0.026, { seg: 30 }).pop();
    m.fine(() => { for (let i = 0; i < 12; i++) { const a = (i / 12) * pi * 2; m.mat(i % 3 ? M.zlato : B).push().roll(a).gem(0, 0.53, 0, i % 3 ? 0.022 : 0.045, i % 3 ? 0.16 : 0.3, { n: 4, tip: 0.6 }).pop(); } });
  });
  // Cloak of splinters hanging in the air behind him
  for (const [i, z, l, y] of [[0, 0, 1.12, 1.52], [1, 0.22, 0.98, 1.5], [2, -0.22, 0.98, 1.5], [3, 0.42, 0.78, 1.44], [4, -0.42, 0.78, 1.44]] as const) k.bob(-0.24 + Math.abs(z) * 0.22, y, z, 0.022, 1.5 + i * 0.23, m => { m.mat(i % 2 ? B : A).push().roll(-z * 0.45).pitch(pi - 0.3).gem(0, 0, 0, 0.1, l, { n: 4, tip: 0.7, root: 0.12, thin: 1.25 }).pop(); });
  // Arms: two pairs of splinters that belong to nobody
  for (const s of [1, -1]) k.bob(0.12, 1.36, s * 0.5, 0.03, 2.2 + s * 0.2, m => { dart(m.mat(A), 0.34, 0.0, 0, 0.07, 0.5, 0.12, s * -0.2); dart(m.mat(B), 0.52, -0.16, s * 0.1, 0.045, 0.34, 0.2, s * -0.34); });
  // The stone he looks through
  k.turret(0, m => {
    m.mat(M.jadro).push().move(0.5, 0.04, 0).pitch(-pi / 2).cut([[-0.13, 0], [0, 0.085], [0.18, 0]], 6).pop();
    if (!gh) m.mat(M.zlato).push().move(0.48, 0.04, 0).pitch(-pi / 2).tor(0, 0, 0, 0.15, 0.022, { seg: 18 }).pop();
  });
  if (!gh) k.spin(PK.SpinY, -1, 0, 0.86, 0, 0.8, m => { for (let i = 0; i < 6; i++) { const a = (i / 6) * pi * 2, y = i % 2 ? 0.1 : -0.06; m.mat(i % 2 ? M.jadro : A).gem(cos(a) * 0.68, y, sin(a) * 0.68, 0.045, 0.2, { n: 4, tip: 0.5, root: 0.5 }); } });
};
BUILD.svetlonos = k => bearer(k, false);
BUILD.odraz = k => bearer(k, true);

/* ───────────── Převozník: a boat of sheets and bones, and whoever steers it ───────────── */

BUILD.prevoznik = k => {
  k.body(m => {
    // Boat: keel, sides of old sheets, ribs of bone
    m.mat(M.zelezo).plate([[-0.98, -0.2], [-0.6, -0.34], [0.4, -0.3], [1.02, 0], [0.4, 0.3], [-0.6, 0.34], [-0.98, 0.2]], 0.24, 0.36, 0.03);
    m.mat(M.duchS).plate([[-0.8, -0.16], [0.3, -0.2], [0.78, 0], [0.3, 0.2], [-0.8, 0.16]], 0.19, 0.25, 0.01);
    m.both(s => {
      m.mat(M.plech).push().move(-0.24, 0.32, s * 0.36).roll(s * 0.34).box(0, 0, 0, 1.42, 0.34, 0.05, { b: 0.012, ry: s * 0.03 }).pop();
      m.mat(M.plech).push().move(0.76, 0.34, s * 0.2).yaw(s * -0.52).roll(s * 0.3).box(0, 0, 0, 0.66, 0.36, 0.05, { b: 0.012 }).pop();
      m.mat(M.kost); for (let i = 0; i < 4; i++) { const x = -0.72 + i * 0.36; m.limb([[x, 0.24, s * 0.2], [x, 0.42, s * 0.5], [x + 0.03, 0.78, s * 0.52], [x + 0.06, 0.94, s * 0.42]], [0.05, 0.05, 0.036, 0.008], { seg: 6 }); }
    });
    m.mat(M.zelezo).box(-0.96, 0.32, 0, 0.06, 0.44, 0.52, { b: 0.015, rz: 0.12 });
    // Prow bends up and carries a skull that looks ahead
    m.mat(M.kost).limb([[0.8, 0.34, 0], [1.16, 0.5, 0], [1.3, 0.86, 0], [1.2, 1.12, 0]], [0.12, 0.11, 0.085, 0.07], { seg: 8 });
    skull(m, 1.26, 1.26, 0, 0.36, 0.16, -0.1);
    // Fares: a drum, a wheel, a chain
    m.fine(() => { drum(m, 0.32, 0.36, 0.12, 0.13, 0.34, M.plechS); m.mat(M.rubber).cyl(0.42, 0.36, -0.16, 0.17, 0.1, { seg: 12 }); m.mat(M.brass).rock(0.12, 0.36, -0.05, 0.13, 0.13, 6).rock(0.6, 0.36, 0.02, 0.1, 0.1, 2); });
    chain(m, [1.02, 0.62, 0.14], [0.2, 0.62, 0.5], 0.16, 0.05, 8); chain(m, [1.02, 0.62, -0.14], [0.2, 0.62, -0.5], 0.16, 0.05, 8);
    // The ferryman: a robe with nobody's feet under it
    m.mat(M.hadr).push().move(-0.42, 0, 0).cut([[0.34, 0.34], [0.6, 0.3], [1.1, 0.22], [1.5, 0.27], [1.66, 0.16]], 9, { thin: 1.18 }).pop();
    m.fine(() => { rag(m, -0.72, 1.56, 0, 0.62, 1.15, 4, 0.16); rag(m, -0.12, 1.02, 0.02, 0.4, 0.62, 7, -0.06); });
    m.mat(M.kost).push().move(-0.42, 1.5, 0); m.limb([[0, 0.06, -0.38], [0.03, 0.13, 0], [0, 0.06, 0.38]], [0.085, 0.1, 0.085], { seg: 7, caps: true }); m.pop();
    // Hood, and the light under it
    m.mat(M.hadr).push().move(-0.42, 1.62, 0).pitch(-0.12).loft([[-0.3, 0.06, 0.12, 0.12], [-0.14, 0.2, 0.26, 0.24], [0.06, 0.24, 0.29, 0.26], [0.22, 0.2, 0.24, 0.21]], { seg: 11 }).pop();
    m.mat(M.char).push().move(-0.42, 1.62, 0).pitch(-0.12).loft([[0.16, 0.19, 0.17, 0.15], [0.235, 0.185, 0.2, 0.17]], { seg: 10, caps: true }).pop();
    lights(m, -0.178, 1.785, 0.075, 0.045);
    // Crown of nails
    for (let i = -2; i <= 2; i++) spike(m, -0.44, 2.08 - Math.abs(i) * 0.035, i * 0.1, 0.34 - Math.abs(i) * 0.04, 0.034, i * 0.42 + pi, 1.05, M.brass);
    // Bent pole for the cage
    m.mat(M.zelezo).pipe([[0.0, 0.34, -0.3], [0.06, 1.5, -0.3], [0.2, 1.96, -0.16], [0.4, 1.94, 0]], 0.036, 6);
  });
  // Cage with skulls: he throws them
  k.turret(0, m => {
    m.mat(M.zelezo).cyl(0, 0.24, 0, 0.17, 0.05, { r2: 0.05, seg: 8 }).cyl(0, -0.26, 0, 0.16, 0.05, { seg: 8 });
    m.ring(6, () => m.mat(M.zelezo).box(0.145, -0.22, 0, 0.022, 0.48, 0.022, { b: 0 }));
    m.mat(M.duch).cyl(0, 0.12, 0, 0.07, 0.1, { seg: 7 });
    skull(m, 0.0, -0.04, 0, 0.24, 0.2);
    m.fine(() => m.mat(M.retez).cyl(0, 0.29, 0, 0.018, 0.16, { seg: 5, b: 0 }));
  });
  // Oar on one end, scythe on the other
  k.whip(1, -0.36, 1.52, 0.38, 1.5, m => {
    m.mat(M.kost).limb([[0, 0, 0], [0.22, -0.26, 0.1], [0.44, -0.14, 0.06]], [0.075, 0.055, 0.055], { seg: 6, caps: true });
    m.mat(M.hadr).limb([[-0.02, 0.02, 0], [0.12, -0.14, 0.06], [0.23, -0.27, 0.1]], [0.13, 0.12, 0.15], { seg: 7 });
    m.mat(M.zelezo).push().move(0.44, -0.14, 0.06).pitch(1.5).cyl(-1.06, 0, 0, 0.036, 2.0, { axis: 'x', seg: 7 }).pop();
    m.mat(M.zelezo).box(0.37, -1.24, 0.06, 0.05, 0.3, 0.16, { b: 0.01 });
    m.mat(M.light).push().move(0.5, 0.78, 0.06).yaw(0.1).prism(([[-0.1, -0.06], [0.34, 0.0], [0.72, -0.12], [1.02, -0.42], [0.68, -0.27], [0.32, -0.19], [-0.1, -0.2]] as [number, number][]).reverse(), -0.022, 0.022, 0.008).pop();
    m.mat(M.kost).cyl(0.5, 0.66, 0.06, 0.07, 0.16, { seg: 7 });
  });
  // The other hand holds a rope
  k.bob(-0.36, 1.5, -0.38, 0.016, 1.7, m => { m.mat(M.hadr).limb([[-0.02, 0.02, 0], [0.1, -0.16, -0.05], [0.22, -0.3, -0.04]], [0.13, 0.12, 0.15], { seg: 7 }); m.mat(M.kost).limb([[0.2, -0.28, -0.04], [0.34, -0.3, 0.02], [0.42, -0.24, 0.07]], [0.055, 0.045, 0.05], { seg: 6, caps: true }); });
};

/* ───────────── What he calls: the ship of the dead ───────────── */

KITS.lodmrtvych = k => k.body(m => {
  // Hull with a high stern, ribs showing through
  m.mat(M.kost).loft([[-2.1, 0.62, 0.2, 0.42], [-1.6, 0.5, 0.42, 0.78], [-0.5, 0.42, 0.44, 0.96], [0.7, 0.44, 0.42, 0.86], [1.7, 0.6, 0.32, 0.46], [2.35, 0.95, 0.12, 0.08]], { under: 0.9, seg: 14 });
  m.mat(M.char).plate([[-1.9, -0.4], [-1.4, -0.66], [0.7, -0.7], [1.7, -0.3], [2.0, 0], [1.7, 0.3], [0.7, 0.7], [-1.4, 0.66], [-1.9, 0.4]], 0.78, 0.86, 0.02);
  m.both(s => { m.mat(M.kost); for (let i = 0; i < 7; i++) { const x = -1.6 + i * 0.5, w = 0.92 * Math.pow(sin((0.28 + i * 0.085) * pi), 0.8); m.limb([[x, 0.1, s * w * 0.5], [x, 0.6, s * w], [x + 0.02, 1.16, s * w * 0.94], [x + 0.05, 1.42, s * w * 0.78]], [0.06, 0.07, 0.05, 0.012], { seg: 6 }); } });
  // Stern castle, mast, torn sails, lanterns
  m.mat(M.kost).box(-1.75, 0.8, 0, 0.62, 0.5, 1.0, { b: 0.04, tx: 0.9, tz: 1.1 });
  m.mat(M.kost).cyl(0.1, 0.8, 0, 0.075, 2.9, { seg: 7, r2: 0.045 }).cyl(-1.1, 0.8, 0, 0.06, 2.1, { seg: 7, r2: 0.035 });
  m.mat(M.kost).cyl(0.1, 3.2, -1.05, 0.045, 2.1, { axis: 'z', seg: 6 }).cyl(0.1, 2.0, -1.2, 0.045, 2.4, { axis: 'z', seg: 6 }).cyl(-1.1, 2.5, -0.75, 0.035, 1.5, { axis: 'z', seg: 6 });
  rag(m, 0.14, 3.2, 0, 1.9, 1.25, 3, 0.2, M.hadr); rag(m, 0.14, 2.0, 0, 2.2, 1.05, 6, 0.24, M.hadr); rag(m, -1.06, 2.5, 0, 1.4, 1.35, 9, 0.2, M.hadr);
  skull(m, 2.3, 1.32, 0, 0.5, 0.3, -0.2);
  m.mat(M.duch).both(s => m.dome(-1.95, 1.62, s * 0.42, 0.11, { full: true, seg: 8, rings: 5 }));
});

/** A field forge: brazier, anvil, bellows. It stands for as long as it mends. */
KITS.kovarna = k => {
  k.body(m => {
    m.mat(M.dark).cyl(0, 0, 0, 0.3, 0.3, { seg: 9, r2: 0.2 }).cyl(0, 0.3, 0, 0.26, 0.3, { seg: 11, r2: 0.46 });
    m.mat(M.brass).tor(0, 0.6, 0, 0.46, 0.05, { seg: 18 });
    m.mat(M.fire).cyl(0, 0.52, 0, 0.42, 0.06, { seg: 12, b: 0 });
    m.fine(() => { m.mat(M.hot).rock(0.1, 0.56, 0.1, 0.14, 0.12, 3).rock(-0.12, 0.56, -0.06, 0.16, 0.13, 7).rock(0.05, 0.56, -0.2, 0.12, 0.1, 5); });
    m.ring(3, () => m.mat(M.gun).limb([[0.26, 0.24, 0], [0.5, 0.1, 0], [0.6, 0, 0]], [0.05, 0.045, 0.05], { seg: 6 }));
    // Anvil on a block
    m.push().move(0.95, 0, 0.35).yaw(0.5);
    m.mat(M.wood).cyl(0, 0, 0, 0.2, 0.26, { seg: 9 });
    m.mat(M.steel).box(0, 0.26, 0, 0.22, 0.1, 0.16, { b: 0.02 }).box(0, 0.36, 0, 0.46, 0.11, 0.2, { b: 0.025 });
    m.mat(M.steel).push().move(0.22, 0.415, 0).cyl(0, 0, 0, 0.05, 0.2, { axis: 'x', r2: 0.012, seg: 7 }).pop();
    m.mat(M.hot).box(0, 0.47, 0, 0.22, 0.035, 0.06, { b: 0.005 });
    m.pop();
    m.mat(M.rust).box(-0.82, 0.02, -0.3, 0.5, 0.26, 0.34, { b: 0.03, ry: 0.5, tx: 0.8 }); m.mat(M.copper).pipe([[-0.6, 0.2, -0.2], [-0.4, 0.34, -0.12], [-0.24, 0.4, -0.06]], 0.045, 6);
  });
};
