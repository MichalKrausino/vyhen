// A model is a small tree of rigid parts: hull, turrets, recoiling barrels, rotors, legs.
import { DEFS, Def } from '../sim/defs.js';
import { Geo, Mesh } from './mesh.js';

export const enum PK {
  Body, Turret, Barrel, SpinY, SpinX, SpinZ, Leg1, Leg2, Pump, Claw, Tilt,
  /** Half of the legs of a small creature, stepping in turn with the other half; a beating wing; something that breathes; a link of a long body; a tail that strikes. */
  Gait, Flap, Pulse, Seg, Whip,
  /** Hovers up and down; grows with the age of a mine. */
  Bob, Grow,
  /** Swings after every toll. */
  Bell,
}
export interface Part {
  k: PK;
  parent: number;
  x: number; y: number; z: number;
  /** Weapon index and an alternative weapon sharing the turret. */
  w: number;
  alt: number;
  /** Spin speed, recoil distance or leg index. */
  s: number;
  /** Detail levels: close-up, usual view, far away. */
  g: [Geo, Geo, Geo];
}
export interface Leg { hx: number; hy: number; hz: number; fx: number; fz: number; l1: number; l2: number; ph: number }
export interface Model { parts: Part[]; legs: Leg[] }

type Fn = (m: Mesh) => void;

export class Kit {
  parts: Part[] = [];
  legs: Leg[] = [];
  constructor(readonly d: Def | null) {}
  private add(k: PK, parent: number, x: number, y: number, z: number, w: number, s: number, f: Fn, alt = -1): number {
    const lod = [0, 1, 2].map(l => { const m = new Mesh(l); f(m); return m; });
    const ground = k === PK.Body && (this.d ? this.d.alt === 0 : true);
    this.parts.push({ k, parent, x, y, z, w, alt, s, g: lod.map(m => m.build(ground)) as [Geo, Geo, Geo] });
    return this.parts.length - 1;
  }
  body(f: Fn): number { return this.add(PK.Body, -1, 0, 0, 0, -1, 0, f); }
  /** Turret at the pivot of weapon i. */
  turret(i: number, f: Fn, alt = -1): number {
    const p = this.d!.weapons[i].m;
    return this.add(PK.Turret, -1, p[0], p[1], p[2], i, 0, f, alt);
  }
  /** Recoiling barrel attached to the turret of weapon i. */
  gun(i: number, rec: number, f: Fn, x = 0, y = 0, z = 0): number {
    let t = this.parts.findIndex(p => p.k === PK.Turret && p.w === i);
    if (t < 0) t = this.parts.findIndex(p => p.k === PK.Turret);
    return this.add(PK.Barrel, t, x, y, z, i, rec, f);
  }
  spin(axis: PK, parent: number, x: number, y: number, z: number, speed: number, f: Fn): number { return this.add(axis, parent, x, y, z, -1, speed, f); }
  pump(x: number, y: number, z: number, amp: number, f: Fn): number { return this.add(PK.Pump, -1, x, y, z, -1, amp, f); }
  leg(l: Leg, up: Fn, low: Fn): void {
    const i = this.legs.push(l) - 1;
    this.add(PK.Leg1, -1, 0, 0, 0, -1, i, up);
    this.add(PK.Leg2, -1, 0, 0, 0, -1, i, low);
  }
  /** Legs that step together, for both sides of the body: `s` is 1 or -1. */
  gait(s: number, f: Fn): number { return this.add(PK.Gait, -1, 0, 0, 0, -1, s, f); }
  /** Wing at its root. The sign of the swing is the side, `rate` in beats of the clock. */
  flap(x: number, y: number, z: number, swing: number, rate: number, f: Fn, parent = -1): number { return this.add(PK.Flap, parent, x, y, z, -1, swing, f, rate); }
  /** Swells and shrinks by the share `amp`. */
  pulse(x: number, y: number, z: number, amp: number, f: Fn, parent = -1): number { return this.add(PK.Pulse, parent, x, y, z, -1, amp, f); }
  /** Floats: `amp` up and down, `rate` in beats of the clock. */
  bob(x: number, y: number, z: number, amp: number, rate: number, f: Fn, parent = -1): number { return this.add(PK.Bob, parent, x, y, z, -1, amp, f, rate); }
  /** Grows with the age of a mine from the share `from` to its full size. */
  grow(x: number, y: number, z: number, from: number, f: Fn): number { return this.add(PK.Grow, -1, x, y, z, -1, from, f); }
  /** Hangs at a point and swings along X whenever the bell tolls. */
  bell(x: number, y: number, z: number, swing: number, f: Fn): number { return this.add(PK.Bell, -1, x, y, z, -1, swing, f); }
  /** Link of a chain that follows the head at this distance. */
  seg(dist: number, f: Fn): number { return this.add(PK.Seg, -1, 0, 0, 0, -1, dist, f); }
  /** Tail or neck that lashes out when weapon i fires. */
  whip(i: number, x: number, y: number, z: number, swing: number, f: Fn, parent = -1): number { return this.add(PK.Whip, parent, x, y, z, i, swing, f); }
  claw(side: number, x: number, y: number, z: number, f: Fn): number { return this.add(PK.Claw, -1, x, y, z, 0, side, f); }
  done(): Model { return { parts: this.parts, legs: this.legs }; }
}

export const BUILD: Record<string, (k: Kit, d: Def) => void> = {};
export const PROPS: Record<string, Fn> = {};
/** Things with moving parts that are not in the list of machines. */
export const KITS: Record<string, (k: Kit) => void> = {};

const cache = new Map<string, Model>();
export function model(key: string): Model {
  let m = cache.get(key);
  if (!m) {
    const d = DEFS.find(q => q.key === key) ?? null, k = new Kit(d);
    if (d) (BUILD[key] ?? BUILD.fallback)(k, d);
    else if (KITS[key]) KITS[key](k);
    else k.body(PROPS[key]);
    m = k.done();
    cache.set(key, m);
  }
  return m;
}
