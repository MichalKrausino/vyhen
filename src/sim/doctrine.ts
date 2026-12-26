// What makes the machines of one player better than others, and areas where something happens for a while.
import { cos, sin } from '../core/math.js';
import { KEY, Proj, Dmg } from './defs.js';
import type { Shot } from './combat.js';
import type { World } from './world.js';

export interface Mods {
  /** Damage per damage type. */
  dmg: number[];
  rate: number;
  /** Strength of ground machines and ships, buildings, aircraft, giants, and whatever swims or hovers. */
  hpV: number; hpB: number; hpA: number; hpG: number; hpN: number;
  spd: number; spdA: number; dmgA: number;
  ore: number; build: number; prod: number; power: number; shield: number;
  /** Turret and artillery range. */
  rT: number; rA: number;
  loot: number; scrap: number;
  /** Prices of giants, and of towers with walls. */
  costG: number; costT: number; volt: number;
  /** Prices of all other machines, and of development. */
  costV: number; costD: number;
  /** How far everybody sees. */
  eye: number;
  vets: boolean; regen: boolean;
  /** The Swarm: metal and healing from wrecks, strength and reach of the wax, how long acid stays, machines that stand still hide in the ground. */
  glut: number; wax: number; reach: number; pool: number; hide: boolean;
  /** The Crystals: strength of shields of machines and of buildings, how fast they fill and how long they wait after a hit; jumps for everybody and their pause; more and stronger splinters; faster growth of geodes. */
  guard: number; guardB: number; flow: number; lag: number; hop: boolean; pause: number; chips: number; ripe: number;
  /** The Rust: how fast rust eats, strength of the raised and how long they last, speed of raising, speed of trucks and of packing. */
  rot: number; wake: number; stay: number; bell: number; haul: number;
  /** The commander: strength, damage, power of his skills, how long they rest, how fast he learns, how long he stays away. */
  heroHp: number; heroDmg: number; heroK: number; heroCd: number; heroXp: number; heroBack: number;
}
export const baseMods = (): Mods => ({
  dmg: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], rate: 1, hpV: 1, hpB: 1, hpA: 1, hpG: 1, hpN: 1, spd: 1, spdA: 1, dmgA: 1, ore: 1, build: 1, prod: 1,
  power: 1, shield: 1, rT: 1, rA: 1, loot: 0, scrap: 1, costG: 1, costT: 1, volt: 1, costV: 1, costD: 1, eye: 1, vets: false, regen: false, glut: 1, wax: 1, reach: 1, pool: 1, hide: false,
  guard: 1, guardB: 1, flow: 1, lag: 1, hop: false, pause: 1, chips: 0, ripe: 1, rot: 1, wake: 1, stay: 1, bell: 1, haul: 1,
  heroHp: 1, heroDmg: 1, heroK: 1, heroCd: 1, heroXp: 1, heroBack: 1,
});

export interface Zone {
  k: 'opravy' | 'stit' | 'nalet' | 'krtek' | 'mrak' | 'zatmeni' | 'soud' | 'tavba' | 'past' | 'nova' | 'mlha' | 'lod' | 'vysadek' | 'salva' | 'zasilka';
  x: number; y: number; r: number;
  t: number; t0: number;
  owner: number; team: number;
  hp: number;
  a: number;
  /** Strength against the usual one. */
  n: number;
}

export function drop(w: World, z: Zone, x: number, y: number, high: number, T: number, dmg: number, splash: number, k: Proj): void {
  const tz = w.nav.height(x, y);
  const s: Shot = {
    k, id: w.nextId++, x, y, z: tz + high, px: x, py: y, pz: tz + high, sx: x - cos(z.a) * high * 0.35, sy: y - sin(z.a) * high * 0.35, sz: tz + high,
    tx: x, ty: y, tz, vx: 0, vy: 0, vz: 0, t: 0, T, tgt: 0, air: false, owner: z.owner, team: z.team, src: 0, def: KEY.balvan.id, wi: 0,
    dmg, type: Dmg.HE, splash, burn: 0, inc: 0, arc: 0, dead: false,
  };
  s.x = s.sx; s.y = s.sy;
  w.shots.push(s);
}

export function powersTick(w: World): void {
  let n = 0;
  for (const z of w.zones) {
    z.t--;
    const el = z.t0 - z.t;
    if (z.k === 'nalet' && el > 14 && el % 2 === 0) {
      const f = ((el - 14) / (z.t0 - 14)) * 2 - 1, s = (w.rng.next() - 0.5) * 2.6;
      drop(w, z, z.x + cos(z.a) * f * 8.5 - sin(z.a) * s, z.y + sin(z.a) * f * 8.5 + cos(z.a) * s, 5, 11, 190 * z.n, 2.2, Proj.Bomb);
    } else if (z.k === 'opravy' && z.t % 5 === 0) {
      for (const e of w.around(z.x, z.y, z.r + 2.5)) if (e.team === z.team && e.build >= 1 && !e.ebb && w.edge(e, z.x, z.y) <= z.r) {
        const k = (0.4 * z.n * (e.def.giant ? 0.4 : 1)) / (z.t0 / 5);
        e.hp = Math.min(e.hpm, e.hp + e.hpm * k); e.gd = Math.min(e.gdm, e.gd + e.gdm * k);
      }
    }
    if (z.t > 0) w.zones[n++] = z;
  }
  w.zones.length = n;
}
