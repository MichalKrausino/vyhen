// Palettes, materials and light of the landscapes, and the player colours.
export interface Look {
  /** Sand A, sand B, gravel, rock A, rock B, cover A, deep liquid, cover B. */
  c: number[];
  sun: [number, number, number];
  sunC: [number, number, number];
  sky: [number, number, number];
  gnd: [number, number, number];
  fog: [number, number, number];
  exp: number;
  tint: [number, number, number];
  /** Airborne particles: 0 dust, 1 ash, 2 none, 3 snow, 4 spores, 5 fumes. */
  air: number;
  rock: number;
  /** Ground: cover layer (3 crust, 5 moss, 6 paving), how much of the ground lies on top of rocks, whether that is the cover, layout (0 patches, 1 growth, 2 streets). */
  gr: [number, number, number, number];
  /** Liquid: 0 water, 1 slag, 2 acid; and the light it gives. */
  liq: number;
  glow: [number, number, number];
  /** Which decorations stand around, see Scene.scatter. */
  deco: string;
  /** Ground colours of the small map when the cover prevails. */
  mini?: [number, number];
}
export const LOOKS: readonly Look[] = [
  { // Rudá pánev
    c: [0x6e4835, 0x92694c, 0x553c32, 0x3a2a29, 0x774c38, 0x4c3a34, 0x2a1a14, 0x5e4438],
    sun: [-0.56, 0.62, -0.42], sunC: [2.5, 1.85, 1.22], sky: [0.27, 0.32, 0.46], gnd: [0.24, 0.14, 0.095], fog: [0.6, 0.38, 0.28], exp: 0.98, tint: [1.02, 1, 0.99], air: 0, rock: 0x6a4a3e,
    gr: [3, 0.4, 0, 0], liq: 1, glow: [3.2, 0.85, 0.18], deco: 'poust',
  },
  { // Popelové pole
    c: [0x57514f, 0x746b64, 0x433d3c, 0x2b2628, 0x524744, 0x2a2526, 0x18100e, 0x3a3231],
    sun: [-0.6, 0.56, -0.48], sunC: [2.6, 1.8, 1.2], sky: [0.27, 0.32, 0.42], gnd: [0.16, 0.12, 0.11], fog: [0.46, 0.38, 0.37], exp: 1.16, tint: [1.02, 0.99, 0.98], air: 1, rock: 0x3e393b,
    gr: [3, 0.45, 0, 0], liq: 1, glow: [3.2, 0.85, 0.18], deco: 'popel',
  },
  { // Solná pláň
    c: [0xa89070, 0xc4b08c, 0x80694f, 0x664c3b, 0x9c7c5e, 0xb3a888, 0x0f5a66, 0xc6bda3],
    sun: [-0.5, 0.68, -0.38], sunC: [2.35, 2.0, 1.5], sky: [0.3, 0.38, 0.52], gnd: [0.28, 0.22, 0.16], fog: [0.7, 0.66, 0.6], exp: 0.86, tint: [1.01, 1, 0.98], air: 0, rock: 0x8f7a66,
    gr: [3, 0.45, 0, 0], liq: 0, glow: [0, 0, 0], deco: 'sul',
  },
  { // Zamrzlá huť
    c: [0x9eacb6, 0xc6d0d6, 0x6a737b, 0x3a4149, 0x68737d, 0x8fb2c2, 0x0d3444, 0xa9c6d2],
    sun: [-0.62, 0.52, -0.46], sunC: [2.3, 1.95, 1.65], sky: [0.28, 0.38, 0.56], gnd: [0.2, 0.24, 0.3], fog: [0.56, 0.64, 0.74], exp: 0.88, tint: [0.98, 1, 1.03], air: 3, rock: 0x5b646c,
    gr: [3, 0.92, 0, 0], liq: 0, glow: [0, 0, 0], deco: 'led',
  },
  { // Zarostlá šachta
    c: [0x54442f, 0x6b5a3d, 0x49443a, 0x34332f, 0x5a5648, 0x2b3c1c, 0x0c3f3c, 0x4e6229],
    sun: [-0.52, 0.66, -0.42], sunC: [2.35, 2.05, 1.4], sky: [0.27, 0.38, 0.4], gnd: [0.14, 0.17, 0.09], fog: [0.44, 0.56, 0.46], exp: 1.02, tint: [0.99, 1.01, 0.98], air: 4, rock: 0x57564c,
    gr: [5, 0.95, 1, 1], liq: 0, glow: [0, 0, 0], deco: 'dzungle', mini: [0x4c5c2c, 0x40422a],
  },
  { // Mrtvé město
    c: [0x6b665d, 0x857e71, 0x55524d, 0x3d3c3d, 0x625f5b, 0x5d5d5e, 0x1d3338, 0x7b7974],
    sun: [-0.64, 0.5, -0.44], sunC: [2.55, 1.95, 1.4], sky: [0.29, 0.34, 0.44], gnd: [0.17, 0.155, 0.14], fog: [0.6, 0.54, 0.47], exp: 1.0, tint: [1.02, 1, 0.97], air: 0, rock: 0x5e5b57,
    gr: [6, 0.4, 0, 2], liq: 0, glow: [0, 0, 0], deco: 'mesto',
  },
  { // Kyselé mokřady
    c: [0x4a4038, 0x635443, 0x3b3733, 0x2c2a30, 0x4f4650, 0x4b4829, 0x33501a, 0x6f6836],
    sun: [-0.58, 0.54, -0.5], sunC: [2.3, 1.95, 1.3], sky: [0.3, 0.33, 0.44], gnd: [0.17, 0.17, 0.08], fog: [0.5, 0.52, 0.34], exp: 1.12, tint: [1, 1.01, 0.96], air: 5, rock: 0x4a444a,
    gr: [3, 0.35, 0, 0], liq: 2, glow: [0.27, 0.47, 0.05], deco: 'mokrad', mini: [0x5c5240, 0x4a4138],
  },
  { // Slané pobřeží
    c: [0xb39a72, 0xd3bd92, 0x8f8168, 0x2c4643, 0x66877b, 0xa9a488, 0x0a3f74, 0xc2bb9f],
    sun: [-0.5, 0.66, -0.44], sunC: [2.45, 2.12, 1.6], sky: [0.3, 0.42, 0.62], gnd: [0.27, 0.24, 0.18], fog: [0.62, 0.7, 0.76], exp: 0.8, tint: [1, 1, 1.01], air: 2, rock: 0x5f8a7c,
    gr: [3, 0.35, 0, 0], liq: 0, glow: [0, 0, 0], deco: 'pobrezi',
  },
];

/** Player colours: picked to stay apart on every ground, also for colour-blind players. */
export const COLORS: readonly { name: string; hex: number }[] = [
  { name: 'Modrá', hex: 0x2f86e8 },
  { name: 'Červená', hex: 0xd8322a },
  { name: 'Žlutá', hex: 0xe8b41c },
  { name: 'Tyrkysová', hex: 0x18b8a4 },
  { name: 'Fialová', hex: 0x9a4fd8 },
  { name: 'Bílá', hex: 0xe6e2d8 },
  { name: 'Zelená', hex: 0x5ea832 },
  { name: 'Růžová', hex: 0xe86a9c },
  { name: 'Oranžová', hex: 0xf07818 },
  { name: 'Rez', hex: 0x8a4a2c },
];
export const css = (h: number): string => '#' + h.toString(16).padStart(6, '0');
export const rgb = (h: number): [number, number, number] => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
/** Colour in linear light. */
export const lin = (h: number, k = 1): [number, number, number] => { const c = rgb(h); return [c[0] * c[0] * k, c[1] * c[1] * k, c[2] * c[2] * k]; };
