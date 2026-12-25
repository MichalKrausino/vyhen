// Palettes and light of the four landscapes, and the player colours.
export interface Look {
  /** Sand A, sand B, gravel, rock A, rock B, crust, deep water. */
  c: number[];
  sun: [number, number, number];
  sunC: [number, number, number];
  sky: [number, number, number];
  gnd: [number, number, number];
  fog: [number, number, number];
  exp: number;
  tint: [number, number, number];
  /** Airborne particles: 0 dust, 1 ash, 2 none, 3 snow. */
  air: number;
  rock: number;
}
export const LOOKS: readonly Look[] = [
  { // Rudá pánev
    c: [0x6e4835, 0x8b644b, 0x553c32, 0x40322f, 0x664a3d, 0x4c3a34, 0x2a1a14],
    sun: [-0.56, 0.62, -0.42], sunC: [2.5, 1.85, 1.22], sky: [0.27, 0.32, 0.46], gnd: [0.24, 0.14, 0.095], fog: [0.6, 0.38, 0.28], exp: 0.98, tint: [1.02, 1, 0.99], air: 0, rock: 0x6a4a3e,
  },
  { // Popelové pole
    c: [0x57514f, 0x706862, 0x433d3c, 0x2f2a2c, 0x4a4240, 0x2a2526, 0x18100e],
    sun: [-0.6, 0.56, -0.48], sunC: [2.6, 1.8, 1.2], sky: [0.27, 0.32, 0.42], gnd: [0.16, 0.12, 0.11], fog: [0.46, 0.38, 0.37], exp: 1.16, tint: [1.02, 0.99, 0.98], air: 1, rock: 0x3e393b,
  },
  { // Solná pláň
    c: [0xa89070, 0xc4b08c, 0x80694f, 0x66503f, 0x8d745c, 0xcabf9f, 0x0f5a66],
    sun: [-0.5, 0.68, -0.38], sunC: [2.35, 2.0, 1.5], sky: [0.3, 0.38, 0.52], gnd: [0.28, 0.22, 0.16], fog: [0.7, 0.66, 0.6], exp: 0.86, tint: [1.01, 1, 0.98], air: 0, rock: 0x8f7a66,
  },
  { // Zamrzlá huť
    c: [0x9eacb6, 0xc6d0d6, 0x6a737b, 0x3f464e, 0x5e6871, 0x8fb2c2, 0x0d3444],
    sun: [-0.62, 0.52, -0.46], sunC: [2.3, 1.95, 1.65], sky: [0.28, 0.38, 0.56], gnd: [0.2, 0.24, 0.3], fog: [0.56, 0.64, 0.74], exp: 0.88, tint: [0.98, 1, 1.03], air: 3, rock: 0x5b646c,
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
