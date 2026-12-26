// Machines of the Crystals: cut stones in the colour of their owner, set in dark basalt and gold, and nothing of it touches the ground.
import { Mat, Mesh, M } from './mesh.js';
import { BUILD, PK, PROPS } from './kit.js';

const pi = Math.PI, sin = Math.sin, cos = Math.cos;
type Opt = { n?: number; tip?: number; root?: number; wide?: number; turn?: number; thin?: number };

/** Quartz growing out of a place: leaning by `lean` towards direction `dir`. */
export const quartz = (m: Mesh, x: number, y: number, z: number, r: number, h: number, lean = 0, dir = 0, o: Opt = {}): Mesh => m.push().move(x, y, z).yaw(dir).pitch(-lean).gem(0, 0, 0, r, h, { tip: 0.3, turn: 0.5, ...o }).pop();
/** Splinter flying nose first along X, from `x` backwards by `l`. `up` lifts the nose. */
export const dart = (m: Mesh, x: number, y: number, z: number, r: number, l: number, up = 0, side = 0, o: Opt = {}): Mesh => m.push().move(x, y, z).yaw(side).pitch(-pi / 2 + up).gem(0, -l, 0, r, l, { n: 4, tip: 0.55, root: 0.2, ...o }).pop();
/** A tuft of stones around the tallest one. */
export const tuft = (m: Mesh, x: number, y: number, z: number, r: number, h: number, n: number, seed = 1, spread = 0.62, a: Mat = M.kamen, b: Mat = M.kamenS): void => {
  quartz(m.mat(a), x, y, z, r, h, 0.05, seed);
  for (let i = 0; i < n; i++) {
    const q = seed + (i / n) * pi * 2 + sin(seed * 7 + i * 3) * 0.3, k = 0.5 + 0.3 * sin(seed * 13 + i * 5.3);
    quartz(m.mat(i % 3 === 1 ? b : a), x + cos(q) * r * 1.05, y, z + sin(q) * r * 1.05, r * (0.5 + 0.2 * k), h * (0.42 + k * 0.42), spread * (0.7 + 0.5 * k), q);
  }
};
/** Gold band around an upright body with n corners. */
export const band = (m: Mesh, y: number, r: number, h: number, n = 6, o: { thin?: number; turn?: number; x?: number; z?: number } = {}): Mesh => m.mat(M.zlato).cut([[y, r * 0.985], [y + h * 0.3, r * 1.05], [y + h * 0.7, r * 1.05], [y + h, r * 0.985]], n, o);
/** Ring of gold around the X axis. */
export const hoop = (m: Mesh, x: number, y: number, z: number, R: number, r: number, mat: Mat = M.zlato, seg = 20): Mesh => m.mat(mat).push().move(x, y, z).pitch(-pi / 2).tor(0, 0, 0, R, r, { seg }).pop();
/** A stone cut into a brilliant. */
const brilliant = (m: Mesh, y: number, r: number, n = 8, mat: Mat = M.kamen): void => { m.mat(mat).cut([[y - r * 0.82, 0], [y - r * 0.36, r * 0.62, 0.5], [y - r * 0.05, r], [y + r * 0.06, r], [y + r * 0.3, r * 0.76, 0.5], [y + r * 0.44, r * 0.52]], n); };

/* ───────────── First machines ───────────── */

BUILD.jiskra = k => {
  k.body(m => {
    dart(m.mat(M.kamen), 0.46, 0.38, 0, 0.115, 0.86, 0, 0, { tip: 0.6, root: 0.28, wide: 1.1 });
    m.fine(() => dart(m.mat(M.jadro), 0.3, 0.45, 0, 0.045, 0.34, 0.1));
    hoop(m, 0.02, 0.38, 0, 0.135, 0.024, M.zlato, 14);
  });
  k.bob(0, 0.38, 0, 0.018, 5, m => m.both(s => { dart(m.mat(M.kamen), 0.06, 0, s * 0.2, 0.05, 0.5, 0, s * -0.42, { tip: 0.4 }); dart(m.mat(M.kamenS), -0.12, 0.06, s * 0.16, 0.028, 0.32, 0.12, s * -0.7); }));
};

BUILD.ametyst = k => {
  k.body(m => {
    // A keel of basalt that floats
    m.mat(M.cedic).cut([[0.17, 0.05], [0.3, 0.42], [0.45, 0.62], [0.56, 0.55], [0.6, 0.36]], 6, { thin: 0.88 });
    m.fine(() => band(m, 0.42, 0.622, 0.07, 6, { thin: 0.88 }));
    m.both(s => { quartz(m.mat(M.kamen), -0.1, 0.5, s * 0.36, 0.12, 0.58, 0.62, s * 1.75); m.fine(() => quartz(m.mat(M.kamenS), -0.3, 0.5, s * 0.26, 0.075, 0.46, 0.75, s * 2.3)); });
    quartz(m.mat(M.kamen), -0.4, 0.5, 0, 0.13, 0.52, 0.8, pi);
  });
  k.turret(0, m => {
    // The big stone aims, two small ones ride along
    m.push().pitch(-pi / 2 + 0.42).mat(M.kamen).gem(0, -0.42, 0, 0.19, 1.12, { tip: 0.36, root: 0.2, turn: 0.5 });
    band(m, -0.12, 0.205, 0.1, 6, { turn: 0.5 }); m.fine(() => m.mat(M.jadro).gem(0, 0.42, 0, 0.09, 0.42, { n: 4, tip: 0.5 }));
    m.pop();
  });
  k.gun(0, 0.2, m => m.both(s => dart(m.mat(M.kamenS), 0.42, 0.02, s * 0.27, 0.07, 0.6, 0.2, s * -0.06)));
};

BUILD.beryl = k => {
  k.body(m => {
    m.mat(M.cedic).cut([[0.18, 0.06], [0.32, 0.36], [0.44, 0.48], [0.52, 0.4], [0.56, 0.2]], 8);
    m.fine(() => band(m, 0.42, 0.485, 0.06, 8));
    m.ring(4, i => dart(m.mat(i % 2 ? M.kamenS : M.kamen), 0.62, 0.42, 0, 0.055, 0.34, -0.1));
  });
  k.turret(0, m => {
    // An open fan of needles
    for (let i = -3; i <= 3; i++) { const q = Math.abs(i); m.push().roll(i * 0.3).pitch(-0.42 + q * 0.03).mat(i % 2 ? M.kamenS : M.kamen).gem(0, -0.34, 0, 0.064 - q * 0.005, 0.98 - q * 0.1, { n: 4, tip: 0.62, root: 0.1 }).pop(); }
    m.mat(M.zlato).push().move(-0.02, -0.26, 0).roll(pi / 2).cyl(0, -0.17, 0, 0.09, 0.34, { seg: 8 }).pop();
    m.mat(M.jadro).push().pitch(-0.42).gem(0.1, -0.2, 0, 0.06, 0.3, { n: 4 }).pop();
  });
};

/* ───────────── Main machines of the directions ───────────── */

BUILD.topaz = k => {
  k.body(m => {
    // Horseshoe of basalt with two horns in front
    m.mat(M.cedic).cut([[0.2, 0.2], [0.36, 0.6], [0.56, 0.7], [0.74, 0.5], [0.8, 0.3]], 8, { thin: 1.02, x: -0.2 });
    m.fine(() => band(m, 0.5, 0.712, 0.08, 8, { x: -0.2 }));
    m.both(s => {
      m.push().move(0.12, 0.52, s * 0.52).yaw(s * -0.12).pitch(-pi / 2 + 0.06);
      m.mat(M.cedicS).cut([[-0.24, 0.12], [0.0, 0.2], [0.42, 0.15], [0.86, 0.0]], 5); m.fine(() => band(m, 0.06, 0.196, 0.08, 5));
      m.pop();
      quartz(m.mat(M.kamen), -0.52, 0.66, s * 0.36, 0.12, 0.6, 0.55, s * 2.2);
    });
  });
  k.turret(0, m => {
    // The burning stone: a brilliant on its side, so that its point looks forward
    m.push().pitch(-pi / 2); m.mat(M.kamen).cut([[-0.42, 0.2], [-0.24, 0.4, 0.5], [-0.02, 0.46], [0.24, 0.32, 0.5], [0.66, 0]], 8); m.pop();
    m.fine(() => m.mat(M.jadro).push().pitch(-pi / 2).cut([[0.46, 0.1], [0.78, 0]], 6).pop());
    m.mat(M.zlato).push().roll(pi / 2).tor(0, 0, 0, 0.52, 0.035, { seg: 22 }).pop();
    m.fine(() => m.mat(M.zlato).both(s => m.box(0, -0.42, s * 0.0 + s * 0.02, 0.1, 0.12, 0.04)));
  });
};

BUILD.druza = k => {
  k.body(m => {
    m.mat(M.cedic).rock(0, 0.2, 0, 0.6, 0.46, 5, 8);
    m.fine(() => m.mat(M.zlato).rock(-0.12, 0.42, 0.26, 0.16, 0.18, 9).rock(-0.3, 0.42, -0.2, 0.13, 0.16, 3));
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.35, q = 0.5 + 0.5 * sin(i * 4.7); quartz(m.mat(i % 3 === 2 ? M.kamenS : M.kamen), cos(a) * 0.38, 0.4 + q * 0.1, sin(a) * 0.38, 0.11 + q * 0.05, 0.5 + q * 0.26, 0.95 - q * 0.3, a); }
    quartz(m.mat(M.kamen), -0.2, 0.5, 0.05, 0.17, 0.66, 0.35, pi);
  });
  k.turret(0, m => { m.push().move(-0.12, -0.16, 0); for (const [a, h, r, l] of [[0, 0.86, 0.15, 0.62], [0.42, 0.66, 0.1, 0.72], [-0.42, 0.66, 0.1, 0.72]]) quartz(m.mat(a ? M.kamenS : M.kamen), 0, 0, a * 0.25, r, h, l, a); m.pop(); });
};

BUILD.stripek = k => {
  k.body(m => { dart(m.mat(M.kamen), 0.34, 0.3, 0, 0.1, 0.66, 0.3, 0, { n: 5, tip: 0.5 }); dart(m.mat(M.kamenS), 0.1, 0.24, 0.12, 0.05, 0.36, 0.5, -0.5); });
  k.bob(-0.1, 0.3, -0.14, 0.03, 4.4, m => dart(m.mat(M.kamen), 0.12, 0, 0, 0.055, 0.34, -0.1, 0.4));
};

BUILD.opal = k => {
  k.body(m => {
    // Slim upright kite with a cloak of splinters behind
    m.mat(M.kamen).cut([[0.16, 0], [0.56, 0.21], [0.92, 0.17], [1.26, 0]], 4, { thin: 0.72 });
    m.mat(M.jadro).cut([[0.54, 0], [0.7, 0.1], [0.86, 0]], 4, { x: 0.13, thin: 0.9 });
    m.fine(() => band(m, 0.5, 0.215, 0.07, 4, { thin: 0.76 }));
    for (const [z, h, l] of [[0, 0.72, 0.5], [0.16, 0.6, 0.6], [-0.16, 0.6, 0.6]]) quartz(m.mat(M.cedicS), -0.14, 0.5, z, 0.075, h, l + 0.15, pi - z * 3, { n: 4, tip: 0.6 });
  });
  k.turret(0, m => {
    // Two scythes of light
    m.both(s => {
      m.mat(M.kamenS).push().move(-0.12, 0.1, 0).roll(s * 0.18).plate([[-0.05, s * 0.2], [0.12, s * 0.46], [0.46, s * 0.6], [0.82, s * 0.46], [1.02, s * 0.14], [0.72, s * 0.32], [0.42, s * 0.4], [0.16, s * 0.28]], -0.02, 0.04, 0.012, 0.4).pop();
      m.fine(() => m.mat(M.zlato).box(-0.1, 0.06, s * 0.26, 0.2, 0.09, 0.1));
    });
  });
};

BUILD.kometa = k => {
  k.body(m => {
    dart(m.mat(M.kamen), 0.6, 0, 0, 0.15, 1.02, 0, 0, { n: 6, tip: 0.5, root: 0.2 });
    m.fine(() => dart(m.mat(M.jadro), 0.42, 0.07, 0, 0.06, 0.4, 0.04));
    hoop(m, -0.06, 0, 0, 0.165, 0.028, M.zlato, 14);
    m.both(s => m.mat(M.kamen).plate([[0.2, s * 0.1], [0.02, s * 0.36], [-0.34, s * 0.66], [-0.26, s * 0.4], [-0.3, s * 0.1]], -0.02, 0.05, 0.02, 0.4));
  });
  k.spin(PK.SpinX, 0, -0.5, 0, 0, 2.6, m => { for (let i = 0; i < 3; i++) { m.push().roll((i * pi * 2) / 3); dart(m.mat(i ? M.kamenS : M.kamen), 0.08, 0.15, 0, 0.045, 0.36 - i * 0.05, -0.12); m.pop(); } });
};

/* ───────────── Machines of the first step ───────────── */

BUILD.granat = k => {
  k.body(m => {
    m.mat(M.cedic).cut([[0.18, 0.3], [0.32, 0.62], [0.5, 0.7], [0.62, 0.56]], 6);
    m.fine(() => band(m, 0.44, 0.71, 0.08, 6));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * pi * 2 + pi / 6; quartz(m.mat(M.kamen), cos(a) * 0.6, 0.42, sin(a) * 0.6, 0.085, 0.34, 1.25, a, { n: 4 }); }
    m.both(s => m.mat(M.cedicS).box(-0.05, 0.56, s * 0.42, 0.44, 0.42, 0.16, { tx: 0.6 }));
  });
  k.turret(0, m => { m.fine(() => m.mat(M.zlato).push().roll(pi / 2).cyl(0, -0.4, 0, 0.1, 0.8, { seg: 8 }).pop()); });
  k.gun(0, 0.28, m => {
    // A mortar bored out of one column; the stone waits inside
    m.push().pitch(-pi / 2 + 0.82);
    m.mat(M.cedicS).cut([[-0.42, 0.2], [-0.3, 0.32], [0.3, 0.34], [0.62, 0.3], [0.62, 0.21], [0.2, 0.17]], 6);
    band(m, -0.12, 0.33, 0.09); m.fine(() => band(m, 0.42, 0.32, 0.08));
    m.mat(M.kamen).gem(0, 0.16, 0, 0.17, 0.62, { tip: 0.5 }); m.mat(M.jadro).gem(0, 0.3, 0, 0.08, 0.54, { n: 4 });
    m.pop();
  });
};

BUILD.onyx = k => {
  k.body(m => {
    // Black arrowhead that swallows the light
    m.push().move(0, 0.44, 0).scale(1, 0.62, 1).pitch(-pi / 2).mat(M.onyx).cut([[-0.55, 0.0], [-0.36, 0.24], [0.02, 0.31], [0.78, 0]], 4).pop();
    m.both(s => { m.mat(M.onyx).plate([[0.1, s * 0.16], [-0.14, s * 0.5], [-0.62, s * 0.74], [-0.46, s * 0.4], [-0.5, s * 0.12]], 0.4, 0.47, 0.03, 0.4); m.fine(() => dart(m.mat(M.onyx), -0.3, 0.52, s * 0.14, 0.05, 0.5, 0.42, s * -0.2)); });
    m.mat(M.jadro).both(s => m.push().move(0.34, 0.54, s * 0.09).yaw(s * -0.35).box(0, 0, 0, 0.17, 0.035, 0.035, { b: 0.01 }).pop());
  });
  k.turret(0, m => m.both(s => { m.mat(M.kamen).push().move(0, -0.04, 0).plate([[0.1, s * 0.3], [0.5, s * 0.36], [0.98, s * 0.2], [1.12, s * 0.06], [0.78, s * 0.2], [0.46, s * 0.22], [0.12, s * 0.2]], 0, 0.05, 0.014, 0.4).pop(); m.fine(() => m.mat(M.zlato).box(0.1, -0.06, s * 0.26, 0.16, 0.1, 0.1)); }));
};

BUILD.malachit = k => {
  k.body(m => {
    m.mat(M.cedic).cut([[0.18, 0.04], [0.28, 0.3], [0.36, 0.4], [0.44, 0.3], [0.44, 0.2], [0.38, 0.0]], 8);
    m.fine(() => band(m, 0.33, 0.405, 0.05, 8));
    m.mat(M.kamen).cut([[0.5, 0], [0.66, 0.18, 0.5], [0.86, 0.24], [1.06, 0.17, 0.5], [1.24, 0]], 8);
    m.ring(3, () => quartz(m.mat(M.cedicS), 0.34, 0.38, 0, 0.055, 0.34, 0.75, 0, { n: 4, tip: 0.6 }));
  });
  // Three rings, each around its own axis
  k.spin(PK.SpinY, -1, 0, 0.86, 0, 0.9, m => { m.push().pitch(0.5); m.mat(M.zlato).tor(0, 0, 0, 0.62, 0.032, { seg: 26 }); m.ring(3, () => m.mat(M.jadro).gem(0.62, -0.07, 0, 0.055, 0.14, { n: 4, root: 0.5, tip: 0.5 })); m.pop(); });
  k.spin(PK.SpinX, -1, 0, 0.86, 0, 1.4, m => { m.mat(M.kamenS).tor(0, 0, 0, 0.48, 0.034, { seg: 22 }); });
  k.spin(PK.SpinZ, -1, 0, 0.86, 0, -1.7, m => { m.mat(M.zlato).push().roll(pi / 2).tor(0, 0, 0, 0.36, 0.026, { seg: 20 }).pop(); });
};

BUILD.safir = k => {
  k.body(m => {
    // Snowflake
    m.mat(M.cedic).cut([[0.2, 0.05], [0.32, 0.26], [0.46, 0.3], [0.54, 0.2]], 6, { turn: 0.5 });
    m.ring(6, i => {
      dart(m.mat(M.kamen), 0.84, 0.4, 0, 0.085, 0.66, 0.05, 0, { tip: 0.4 });
      m.fine(() => m.both(s => dart(m.mat(M.kamenS), 0.68, 0.42, s * 0.17, 0.04, 0.3, 0, s * 0.95)));
      if (i % 2) m.mat(M.zlato).box(0.3, 0.42, 0, 0.12, 0.08, 0.16);
    });
  });
  k.turret(0, m => {
    m.mat(M.kamen).cut([[-0.42, 0], [-0.08, 0.2], [0.1, 0.2], [0.5, 0]], 6);
    m.push().pitch(-pi / 2 + 0.05).mat(M.kamenS).cut([[0.0, 0.14], [0.26, 0.12], [0.58, 0]], 6); band(m, 0.1, 0.135, 0.06); m.pop();
    m.fine(() => m.mat(M.jadro).push().pitch(-pi / 2 + 0.05).cut([[0.4, 0.06], [0.66, 0]], 4).pop());
  });
};

BUILD.rubin = k => {
  k.body(m => {
    m.mat(M.cedic).cut([[0.18, 0.1], [0.34, 0.5], [0.52, 0.62], [0.66, 0.46]], 6, { thin: 0.84, x: -0.1 });
    m.fine(() => band(m, 0.46, 0.63, 0.08, 6, { thin: 0.84, x: -0.1 }));
    // Fork that carries the lance
    m.both(s => { m.mat(M.cedicS).push().move(-0.12, 0.56, s * 0.3).roll(s * -0.12).box(0, 0, 0, 0.3, 0.6, 0.14, { tx: 0.66 }).pop(); quartz(m.mat(M.kamen), -0.5, 0.56, s * 0.22, 0.1, 0.46, 0.7, pi - s * 0.5); });
  });
  k.turret(0, m => { hoop(m, 0.02, 0, 0, 0.23, 0.045); hoop(m, 0.5, 0, 0, 0.19, 0.03); m.mat(M.cedicS).push().pitch(-pi / 2).cut([[-0.74, 0.12], [-0.6, 0.23], [-0.34, 0.22], [-0.26, 0.14]], 6).pop(); });
  k.gun(0, 0.42, m => {
    m.push().pitch(-pi / 2); m.mat(M.kamen).gem(0, -0.36, 0, 0.135, 1.86, { tip: 0.42, wide: 1.0, turn: 0.5 }); m.fine(() => m.mat(M.jadro).gem(0, 0.86, 0, 0.075, 0.78, { n: 4, tip: 0.7 })); m.pop();
  });
};

BUILD.aurora = k => {
  k.body(m => {
    m.mat(M.zlato).tor(0, 0, 0, 0.72, 0.045, { seg: 30, flat: 1.4 });
    m.ring(3, () => { m.mat(M.cedicS).box(0.5, -0.05, 0, 0.46, 0.09, 0.12, { tx: 0.8 }); dart(m.mat(M.kamen), 0.98, 0.0, 0, 0.085, 0.42, 0, 0, { tip: 0.45 }); });
  });
  k.turret(0, m => { m.mat(M.kamen).cut([[-0.52, 0], [-0.12, 0.24], [0.04, 0.27], [0.2, 0.17, 0.5], [0.3, 0.1, 0.5]], 6); m.fine(() => m.mat(M.jadro).cut([[-0.62, 0], [-0.42, 0.07], [-0.36, 0]], 4)); });
  k.spin(PK.SpinY, -1, 0, 0.02, 0, 1.1, m => m.ring(6, i => { m.push().move(0.5, 0, 0).yaw(pi / 2); dart(m.mat(i % 2 ? M.kamen : M.kamenS), 0.15, 0, 0, 0.045, 0.32, 0.12); m.pop(); }));
};

BUILD.bolid = k => {
  k.body(m => {
    // Flying wing of basalt, stones along its spine
    m.mat(M.cedic).plate([[0.86, 0], [0.2, 0.42], [-0.3, 0.92], [-0.52, 0.84], [-0.32, 0.3], [-0.46, 0], [-0.32, -0.3], [-0.52, -0.84], [-0.3, -0.92], [0.2, -0.42]], -0.08, 0.1, 0.06, 0.5);
    m.both(s => { m.mat(M.kamen).plate([[0.12, s * 0.5], [-0.32, s * 0.96], [-0.42, s * 0.9], [-0.08, s * 0.42]], 0.08, 0.13, 0.02, 0.5); m.fine(() => m.mat(M.zlato).plate([[0.66, s * 0.1], [0.18, s * 0.36], [0.12, s * 0.3], [0.56, s * 0.06]], 0.09, 0.12, 0.01, 0.5)); });
    dart(m.mat(M.kamen), 0.62, 0.14, 0, 0.13, 0.96, -0.02, 0, { n: 6, tip: 0.5 });
    m.mat(M.jadro).both(s => m.box(-0.42, -0.02, s * 0.16, 0.06, 0.07, 0.14, { b: 0.01 }));
    // The load
    for (const x of [0.24, -0.02, -0.26]) m.both(s => quartz(m.mat(M.kamenS), x, -0.02, s * 0.16, 0.06, 0.24, pi, 0, { n: 4 }));
  });
};

/* ───────────── Heavy ones ───────────── */

BUILD.diamant = k => {
  k.body(m => {
    // Setting of a ring: basalt, gold rim and four claws
    m.mat(M.cedic).cut([[0.2, 0.4], [0.36, 0.92], [0.6, 1.12], [0.76, 1.0], [0.86, 0.6]], 8, { turn: 0.5 });
    band(m, 0.54, 1.125, 0.12, 8, { turn: 0.5 });
    m.ring(4, () => m.push().yaw(pi / 4).mat(M.zlato).limb([[0.62, 0.7, 0], [0.98, 0.92, 0], [1.02, 1.28, 0], [0.86, 1.56, 0]], [0.09, 0.075, 0.06, 0.03], { seg: 7 }).pop());
    m.fine(() => m.ring(8, i => { if (i % 2) quartz(m.mat(M.kamen), 1.0, 0.5, 0, 0.085, 0.36, 1.35, 0, { n: 4 }); }));
    m.mat(M.jadro).cut([[0.8, 0.42], [0.88, 0.3]], 8);
  });
  k.turret(0, m => brilliant(m, 0.0, 0.92, 8));
  k.gun(0, 0.1, m => { m.mat(M.jadro).push().pitch(-pi / 2).cut([[0.78, 0.1], [1.06, 0]], 6).pop(); });
};

BUILD.obsidian = k => {
  k.body(m => {
    m.mat(M.cedic).cut([[0.2, 0.3], [0.38, 0.8], [0.62, 0.98], [0.8, 0.76], [0.88, 0.4]], 6);
    band(m, 0.56, 0.99, 0.1, 6);
    // Three claws of black glass close above the dark
    for (let i = 0; i < 3; i++) { m.push().yaw(pi / 3 + (i * pi * 2) / 3).mat(M.onyx).limb([[0.5, 0.7, 0], [0.98, 1.1, 0], [1.0, 1.66, 0], [0.56, 2.12, 0]], [0.17, 0.15, 0.11, 0.012], { seg: 5 }); m.fine(() => quartz(m.mat(M.kamen), 0.86, 0.72, 0, 0.09, 0.4, 0.9, 0)); m.pop(); }
  });
  k.turret(0, m => { m.mat(M.onyx).dome(0, 0, 0, 0.36, { full: true, seg: 16, rings: 8 }); m.push().pitch(-0.3); m.mat(M.kamen).tor(0, 0, 0, 0.56, 0.05, { seg: 28, flat: 0.3 }); m.mat(M.jadro).tor(0, 0, 0, 0.45, 0.028, { seg: 26, flat: 0.4 }); m.pop(); });
  k.spin(PK.SpinY, -1, 0, 1.5, 0, 1.9, m => m.ring(5, i => m.push().move(0.78, (i % 2) * 0.16 - 0.08, 0).yaw(1.8).mat(i % 2 ? M.onyx : M.kamen).gem(0, -0.09, 0, 0.05, 0.2, { n: 4, root: 0.4, tip: 0.4 }).pop()));
};

BUILD.souhvezdi = k => {
  k.body(m => {
    m.mat(M.zlato).tor(0, 0, 0, 1.22, 0.06, { seg: 40, flat: 1.8 });
    m.mat(M.cedic).cut([[-0.24, 0.2], [-0.1, 0.4], [0.1, 0.42], [0.2, 0.24]], 8);
    m.ring(4, i => { m.push().yaw(pi / 4); m.mat(M.cedicS).box(0.8, -0.06, 0, 0.84, 0.12, 0.14, { tx: 0.96 }); m.pop(); dart(m.mat(M.kamen), 1.66, 0, 0, 0.13, 0.7, 0, 0, { tip: 0.5 }); void i; });
    m.fine(() => m.ring(8, i => { if (i % 2) m.mat(M.jadro).gem(1.22, -0.12, 0, 0.09, 0.26, { n: 4, root: 0.5, tip: 0.5 }); }));
  });
  k.turret(0, m => { m.mat(M.kamen).cut([[-0.5, 0], [-0.06, 0.34], [0.12, 0.34], [0.66, 0]], 8); m.fine(() => band(m, -0.02, 0.35, 0.1, 8)); });
  k.spin(PK.SpinY, -1, 0, 0.1, 0, 0.7, m => { m.push().pitch(0.16); m.mat(M.kamenS).tor(0, 0, 0, 0.82, 0.03, { seg: 32 }); m.ring(5, () => { m.push().move(0.82, 0, 0); dart(m.mat(M.kamen), 0.16, 0, 0, 0.05, 0.32); m.yaw(pi / 2); dart(m.mat(M.kamen), 0.16, 0, 0, 0.05, 0.32); m.pop(); }); m.pop(); });
};

BUILD.hvezdicka = k => k.body(m => { dart(m.mat(M.kamenS), 0.3, 0, 0, 0.06, 0.56, 0, 0, { tip: 0.6, root: 0.3 }); m.push().yaw(pi / 2); dart(m.mat(M.kamen), 0.22, 0, 0, 0.05, 0.44, 0, 0, { tip: 0.5, root: 0.5 }); m.pop(); });

BUILD.kvazar = k => {
  k.body(m => {
    // Crown of basalt leaves around a stone that points down
    for (let i = 0; i < 6; i++) { m.push().yaw((i * pi) / 3 + pi / 6).move(0.62, 0.06, 0).pitch(-0.5); m.mat(M.cedic).cut([[-0.36, 0.1], [0.0, 0.26], [0.42, 0.18], [0.72, 0]], 4, { thin: 1.5 }); m.fine(() => band(m, -0.04, 0.255, 0.07, 4, { thin: 1.5 })); m.pop(); }
    m.mat(M.zlato).tor(0, 0.02, 0, 0.66, 0.06, { seg: 30 });
    m.mat(M.jadro).cut([[0.46, 0.34], [0.52, 0.22]], 6);
  });
  k.turret(0, m => { m.mat(M.kamen).cut([[-1.06, 0], [-0.3, 0.36], [0.24, 0.5], [0.7, 0.42], [0.88, 0.22]], 6); m.fine(() => m.mat(M.jadro).cut([[-1.2, 0], [-0.86, 0.1], [-0.8, 0]], 6)); });
  k.spin(PK.SpinY, -1, 0, -0.32, 0, -1.2, m => { m.mat(M.kamenS).tor(0, 0, 0, 0.86, 0.022, { seg: 30 }); m.ring(6, i => { m.push().move(0.86, 0, 0).yaw(pi / 2); dart(m.mat(i % 2 ? M.kamen : M.jadro), 0.16, 0, 0, 0.05, 0.32); m.pop(); }); });
};

/* ───────────── Giants ───────────── */

BUILD.monolit = k => {
  k.body(m => {
    // Floating island with stones hanging from its belly
    m.mat(M.cedic).cut([[0.5, 0.7], [0.86, 1.42], [1.3, 1.86], [1.62, 1.8], [1.82, 1.3]], 8, { turn: 0.5 });
    band(m, 1.28, 1.9, 0.2, 8, { turn: 0.5 });
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2, q = 0.5 + 0.5 * sin(i * 5.1); quartz(m.mat(i % 3 ? M.kamen : M.kamenS), cos(a) * 1.05, 0.98, sin(a) * 1.05, 0.2 + q * 0.06, 0.8 + q * 0.3, pi - 0.35, a); }
    quartz(m.mat(M.kamen), 0, 0.8, 0, 0.34, 0.72, pi, 0);
    m.fine(() => { for (let i = 0; i < 8; i++) { const a = i * 0.785; m.push().yaw(a).move(1.42, 1.7, 0).mat(M.cedicS).box(0, 0, 0, 0.3, 0.42, 0.34, { tx: 0.7, tz: 0.7 }).pop(); } });
    m.mat(M.jadro).cut([[1.8, 0.98], [1.88, 0.86]], 4, { turn: 0.5 });
  });
  // The pillar is broken into blocks that hang one above another
  k.bob(0, 2.0, 0, 0.05, 1.3, m => { m.mat(M.cedic).cut([[0, 0.84], [0.1, 0.94], [0.98, 0.84], [1.06, 0.74]], 4, { turn: 0.5 }); band(m, 0.42, 0.9, 0.12, 4, { turn: 0.5 }); m.fine(() => m.ring(4, () => m.mat(M.jadro).box(0.625, 0.62, 0, 0.03, 0.28, 0.12, { b: 0 }))); });
  k.bob(0, 3.16, 0, 0.06, 1.1, m => { m.mat(M.cedic).cut([[0, 0.72], [0.08, 0.8], [0.72, 0.7], [0.8, 0.6]], 4, { turn: 0.5 }); m.fine(() => m.ring(4, () => m.mat(M.jadro).box(0.55, 0.16, 0, 0.03, 0.42, 0.1, { b: 0 }))); });
  k.turret(0, m => {
    m.mat(M.kamen).cut([[-0.12, 0.3], [0.02, 0.64], [0.3, 0.62], [1.42, 0]], 4, { turn: 0.5 });
    band(m, 0.02, 0.655, 0.14, 4, { turn: 0.5 }); m.mat(M.jadro).push().move(0.42, 0.3, 0).pitch(-pi / 2 + 0.3).cut([[-0.05, 0.16], [0.18, 0.1], [0.36, 0]], 6).pop();
  });
  for (const i of [1, 2]) k.turret(i, m => { m.mat(M.cedicS).cut([[-0.5, 0.0], [-0.3, 0.2], [0.02, 0.24], [0.14, 0.16]], 4); m.mat(M.kamen).cut([[0.12, 0.17], [0.3, 0.2], [0.9, 0]], 4); dart(m.mat(M.kamenS), 0.46, 0.0, 0, 0.07, 0.4); });
  k.spin(PK.SpinY, -1, 0, 2.72, 0, 0.5, m => { m.mat(M.zlato).tor(0, 0, 0, 1.5, 0.05, { seg: 40, flat: 2.4 }); m.ring(6, i => { m.push().move(1.5, 0, 0); m.mat(i % 2 ? M.kamen : M.cedicS).gem(0, -0.26, 0, 0.11, 0.52, { n: 4, root: 0.45, tip: 0.45 }); m.pop(); }); });
};

BUILD.hvezda = k => {
  k.body(m => {
    m.mat(M.jadro).cut([[-0.98, 0], [-0.78, 0.6, 0.5], [-0.3, 0.95], [0.3, 0.95, 0.5], [0.78, 0.6], [0.98, 0]], 8);
    // Rays in all directions
    const dir: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) dir.push([(i * pi) / 4, 0, 1.0]);
    for (let i = 0; i < 6; i++) { dir.push([(i * pi) / 3 + 0.26, 0.72, 0.84]); dir.push([(i * pi) / 3 + 0.26, -0.72, 0.84]); }
    dir.push([0, pi / 2, 1.1], [0, -pi / 2, 1.1]);
    dir.forEach(([a, e, l], i) => { m.push().yaw(a).pitch(e - pi / 2); m.mat(i % 3 === 2 ? M.kamenS : M.kamen).gem(0, 0.62, 0, 0.21, 1.42 * l, { n: 4, tip: 0.72, wide: 1.05 }); m.pop(); });
  });
  // Torn shell of basalt that turns around the fire
  k.spin(PK.SpinY, -1, 0, 0, 0, 0.42, m => { for (let i = 0; i < 7; i++) { const a = i * 0.898, e = 0.55 * sin(i * 2.4); m.push().yaw(a).pitch(e).move(1.42, 0, 0).pitch(-pi / 2); m.mat(M.cedic).cut([[-0.06, 0.3], [0.05, 0.42], [0.14, 0.2]], 5, { thin: 1.4, turn: i * 0.3 }); m.fine(() => band(m, 0.0, 0.4, 0.05, 5, { thin: 1.4, turn: i * 0.3 })); m.pop(); } });
  k.spin(PK.SpinY, -1, 0, 0, 0, -0.6, m => { m.push().pitch(0.42); m.mat(M.zlato).tor(0, 0, 0, 1.92, 0.06, { seg: 48, flat: 1.8 }); m.ring(4, () => m.mat(M.kamen).gem(1.92, -0.2, 0, 0.12, 0.4, { n: 4, root: 0.5, tip: 0.5 })); m.pop(); });
};

BUILD.zula = k => {
  k.body(m => {
    // Boulders held together by nothing but light
    m.mat(M.cedic).cut([[1.86, 0.5], [2.1, 0.8], [2.42, 0.78], [2.56, 0.5]], 7, { thin: 1.1 });
    m.mat(M.cedicS).push().move(0.05, 2.72, 0).pitch(-0.16).cut([[0, 0.7], [0.34, 1.12], [0.92, 1.22], [1.28, 0.86], [1.42, 0.4]], 7, { thin: 1.24 }).pop();
    m.mat(M.jadro).cut([[2.5, 0.42], [2.8, 0.5]], 6).push().move(1.06, 3.36, 0).pitch(-pi / 2 + 0.1).cut([[-0.06, 0.34], [0.12, 0.26], [0.3, 0]], 6).pop();
    for (const [x, z, r, h, l, a] of [[-0.7, 0.5, 0.26, 1.1, 0.6, 2.5], [-0.75, -0.45, 0.24, 0.95, 0.65, -2.5], [-0.3, 0.05, 0.3, 1.25, 0.3, pi], [-0.95, 0.02, 0.2, 0.8, 0.95, pi], [0.0, 0.8, 0.18, 0.7, 0.5, 1.6], [0.0, -0.8, 0.18, 0.7, 0.5, -1.6]]) quartz(m.mat(l > 0.6 ? M.kamenS : M.kamen), x, 3.72, z, r, h, l, a);
    // Head
    m.mat(M.cedic).push().move(0.72, 4.06, 0).pitch(-0.2).cut([[0, 0.24], [0.14, 0.4], [0.44, 0.36], [0.6, 0.18]], 6).pop();
    m.mat(M.jadro).both(s => m.push().move(1.05, 4.24, s * 0.14).box(0, 0, 0, 0.08, 0.07, 0.15, { b: 0 }).pop());
    m.both(s => { m.mat(M.cedic).push().move(0.05, 3.5, s * 1.42).roll(s * 0.3).cut([[-0.3, 0.3], [0, 0.52], [0.36, 0.5], [0.58, 0.24]], 6).pop(); m.fine(() => quartz(m.mat(M.kamen), -0.05, 3.9, s * 1.5, 0.17, 0.66, 0.45, s * 1.6)); });
  });
  for (const s of [1, -1]) k.leg({ hx: 0, hy: 2.1, hz: s * 0.62, fx: 0.05, fz: s * 0.95, l1: 1.05, l2: 1.35, ph: s > 0 ? 0 : 1 }, m => {
    m.push().pitch(-pi / 2).mat(M.cedicS).cut([[0.06, 0.24], [0.26, 0.4], [0.72, 0.38], [0.94, 0.22]], 6).pop(); m.mat(M.jadro).push().pitch(-pi / 2).cut([[-0.06, 0.2], [0.1, 0.2]], 6).pop();
  }, m => {
    m.push().pitch(-pi / 2).mat(M.jadro).cut([[-0.02, 0.2], [0.12, 0.2]], 6).mat(M.cedic).cut([[0.1, 0.24], [0.3, 0.44], [0.9, 0.5], [1.3, 0.6], [1.42, 0.54]], 6).pop();
    m.fine(() => { m.push().move(0.7, 0.42, 0); quartz(m.mat(M.kamen), 0, 0, 0, 0.12, 0.5, 0.5, pi, {}); m.pop(); });
  });
  // Arms that end in fists as large as a tank
  for (const s of [1, -1]) k.claw(s, 0.3, 2.9, s * 1.75, m => {
    m.mat(M.jadro).dome(0, 0, 0, 0.2, { full: true, seg: 8, rings: 4 });
    m.push().move(0.1, -0.2, s * 0.1).pitch(-pi + 0.5).mat(M.cedicS).cut([[0, 0.22], [0.2, 0.36], [0.78, 0.34], [0.92, 0.2]], 6).pop();
    m.push().move(0.72, -1.25, s * 0.06).pitch(-pi / 2 - 0.35).mat(M.cedic).cut([[-0.42, 0.3], [-0.2, 0.52], [0.42, 0.62], [0.78, 0.5], [0.86, 0.3]], 6);
    m.mat(M.zlato).cut([[-0.14, 0.56], [-0.08, 0.6], [0.04, 0.62], [0.1, 0.6]], 6); m.pop();
    m.fine(() => { for (const z of [-0.26, 0, 0.26]) quartz(m.mat(M.kamen), 1.36, -1.56, z, 0.12, 0.36, 1.5, 0, { n: 4 }); });
  });
};

/* ───────────── What flies and what remains ───────────── */

/** Splinter of a weapon. */
PROPS.jehla = m => { m.mat(M.kamenS).push().pitch(-pi / 2).gem(0, -0.2, 0, 0.05, 0.44, { n: 4, tip: 0.6, root: 0.25 }).pop(); };
/** The stone a mortar throws. */
PROPS.krupej = m => { m.mat(M.kamen).cut([[-0.2, 0], [-0.06, 0.15, 0.5], [0.08, 0.15], [0.24, 0]], 6); m.mat(M.jadro).push().pitch(-pi / 2).gem(0, 0.05, 0, 0.06, 0.24, { n: 4 }).pop(); };
/** Ball of darkness. */
PROPS.temno = m => { m.mat(M.onyx).dome(0, 0, 0, 0.2, { full: true, seg: 12, rings: 6 }); m.mat(M.jadro).tor(0, 0, 0, 0.29, 0.02, { seg: 18 }); };
/** Boulder of the golem. */
PROPS.balvanek = m => { m.mat(M.cedicS).rock(0, -0.3, 0, 0.36, 0.6, 5, 7); m.mat(M.kamen).gem(0.1, -0.1, 0.06, 0.12, 0.6, {}); };
/** Flying shard of something that broke. */
PROPS.strepina = m => { m.mat(M.kamen).gem(0, -0.12, 0, 0.09, 0.28, { n: 4, tip: 0.6, root: 0.2 }); };
PROPS.odstepek = m => { m.mat(M.cedic).rock(0, -0.08, 0, 0.14, 0.18, 6, 5); };
/** Heap of broken stones. */
PROPS.ulomky = m => {
  m.mat(M.cedic).rock(0.1, 0, 0.05, 0.4, 0.26, 4, 7).rock(-0.36, 0, 0.26, 0.24, 0.18, 9, 6).rock(0.36, 0, -0.34, 0.2, 0.16, 2, 6);
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.16 + 0.07 * i; quartz(m.mat(M.kamen), cos(a) * r, 0.05, sin(a) * r, 0.09, 0.4 + 0.12 * sin(i * 3), 1.15 + 0.3 * sin(i * 5), a + 1.4); }
};
