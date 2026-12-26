// What a player brings into a battle: improvements and territories from the conquest of the planet, or the strength of whoever defends there.
// Everything comes from the settings of the battle, so both devices and a loaded game see the same.
import { atan2, cos, sin } from '../core/math.js';
import { DEFS, Def, KEY } from './defs.js';
import { Mods, baseMods } from './doctrine.js';
import { LEVELS, TOP, heroOf } from './heroes.js';
import { RACES } from './tree.js';
import type { Player, SlotCfg, World } from './world.js';

export interface Gift {
  /** At the start: metal, machines by what they are worth, towers around the base, level of the commander, a finished works. */
  metal?: number; army?: number; towers?: number; lvl?: number; works?: boolean;
  /** Multipliers. `wit` is the speed of development, `dmg` all kinds of damage. */
  mul?: Partial<Record<Exclude<keyof Mods, 'vets' | 'regen' | 'hide' | 'hop'> | 'wit', number>>;
  /** Machines mend themselves when nobody shoots at them; buildings do. */
  regen?: boolean; mend?: boolean;
  /** Buttons for support from orbit, see AIDS. */
  aid?: string[];
  /** Machines that fight for him from the start: trophies of beaten peoples. */
  guests?: string[];
  /** How well the crews of each machine and tower are trained, 1 to 5. */
  kinds?: Record<string, number>;
  /** New machines have a star, room for more of them, mines that stand from the start, a giant that comes down later, headquarters that rise once from the ashes. */
  vets?: boolean; cap?: number; mines?: number; giant?: boolean; second?: boolean;
  /** Both alternatives of the first two steps of development. */
  twin?: boolean;
  /** The commander learns both skills of the second level, both of the third, and the strongest one two levels sooner. */
  both?: boolean; auras?: boolean; early?: boolean;
}
export const NONE: Gift = {};
/** What one degree of training adds to strength and damage. */
export const TRAINED = 0.03;
/** What is different about the place itself, for everybody. */
export type Twist = 'boure' | 'meteory' | 'ruda' | 'zasilky' | 'noc' | 'velitele' | 'shon';

const slotOf = (w: World, p: Player): SlotCfg | undefined => w.cfg.slots.filter(s => s.kind !== 'off')[p.id];
/** The commander of a weak opponent is weak as well: he would come back for ever and hold the base alone. By difficulty: strength, learning, time away, skills. */
const SOFT: readonly (readonly [number, number, number, number])[] = [[0.45, 0.25, 2.4, 0.5], [0.6, 0.45, 1.8, 0.65], [0.8, 0.75, 1.3, 0.85], [1, 1, 1, 1], [1, 1.1, 1, 1]];

/** Modifiers a player starts from, before anything is developed. */
export function basis(w: World, p: Player): Mods {
  const m = baseMods(), s = slotOf(w, p), n = m as unknown as Record<string, number>;
  if (!s) return m;
  if (s.kind === 'ai' && !w.cfg.slots.some(o => o.kind === 'human' && o.team === s.team)) { const q = SOFT[s.diff]; m.heroHp = m.heroDmg = q[0]; m.heroXp = q[1]; m.heroBack = q[2]; m.heroK = q[3]; }
  switch (w.cfg.twist) {
    case 'ruda': m.ore *= 1.5; break;
    case 'noc': m.eye *= 0.72; break;
    case 'shon': m.prod *= 1.8; m.build *= 1.8; break;
  }
  const g = s.gift;
  p.gift = g ?? NONE;
  if (g) {
    if (g.kinds) { p.best = new Uint8Array(DEFS.length); for (const [k, v] of Object.entries(g.kinds)) if (KEY[k]) p.best[KEY[k].id] = v; }
    if (g.vets) m.vets = true;
    for (const [k, v] of Object.entries(g.mul ?? {})) if (k === 'dmg') m.dmg = m.dmg.map(x => x * v); else if (k !== 'wit') n[k] *= v;
    if (g.regen) m.regen = true;
  }
  return m;
}
/** Speed of development he starts with. */
export const witOf = (w: World, p: Player): number => slotOf(w, p)?.gift?.mul?.wit ?? 1;

/** Main tank, scout, anti-aircraft and a heavier machine of every race. */
const TROOP: readonly (readonly string[])[] = [['kladivo', 'cvrcek', 'dikobraz', 'kovadlina'], ['skvor', 'saranc', 'knezice', 'rohac'], ['ametyst', 'jiskra', 'beryl', 'topaz'], ['plechac', 'krysa', 'hrebik', 'kostlivec']];

/** Machines worth `left` metal in front of a place, `ring` steps out from it. */
export function troop(w: World, p: Player, x: number, y: number, left: number, out: number, ring: number): void {
  const T = TROOP[p.race].map(k => KEY[k]);
  for (let i = 0; left > 30 && i < 90; i++) {
    const d = i % 7 === 5 ? T[2] : i % 9 === 3 ? T[1] : left > 900 && i % 3 === 2 ? T[3] : T[0], a = ring ? out + ((i % 9) - 4) * 0.17 : i * 2.4, r = ring ? ring + Math.floor(i / 9) * 1.7 : 0.9 * Math.sqrt(i), q = w.nav.nearest(x + cos(a) * r, y + sin(a) * r, d.nav, p.team, 6);
    left -= d.cost;
    if (q) { w.spawn(d, p.id, q.x, q.y, out); p.st.made--; }
  }
}

/** Machines, towers and the works, once the ground around the base is known. */
export function settle(w: World): void {
  for (const p of w.players) {
    if (p.kind === 'horde') continue;
    const g = slotOf(w, p)?.gift ?? {}, R = RACES[p.race], out = atan2(w.map.h / 2 - p.sy, w.map.w / 2 - p.sx);
    p.metal += g.metal ?? 0;
    const at = (d: Def, a: number, r0: number, r1: number): boolean => {
      for (let r = r0; r <= r1; r += 0.7) for (const da of [0, 0.22, -0.22, 0.44, -0.44, 0.7, -0.7]) {
        const x = Math.round(p.sx + cos(a + da) * r - d.w / 2), y = Math.round(p.sy + sin(a + da) * r - d.h / 2);
        if (w.canPlace(d, x, y, p.id) === 0) { w.place(d, p.id, x, y, 1); return true; }
      }
      return false;
    };
    if (g.works && (at(KEY[R.factory], out + 1.5, 7, 13) || at(KEY[R.factory], out - 1.5, 7, 13) || at(KEY[R.factory], out + 3, 7, 13))) w.offer(p);
    const K = [R.cast.gun[0], R.cast.mg[0], R.cast.flak[0], R.cast.gun[0], R.cast.mg[0], R.cast.gun[0]];
    for (let i = 0; i < (g.towers ?? 0); i++) at(KEY[K[i % K.length]], out + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42, 8.5, 12.5);
    troop(w, p, p.sx, p.sy, g.army ?? 0, out, 6.4);
    // Trophies stand on both sides of the headquarters.
    (g.guests ?? []).forEach((k, i) => {
      const d = KEY[k], a = out + (i % 2 ? -1 : 1) * (0.9 + 0.35 * Math.floor(i / 2)), q = d && w.nav.nearest(p.sx + cos(a) * 6, p.sy + sin(a) * 6, d.nav, p.team, 8);
      if (q) { w.spawn(d, p.id, q.x, q.y, out); p.st.made--; }
    });
    if (g.mines) {
      const near = w.map.ores.map((o, j) => ({ o, j, d: (o.x - p.sx) * (o.x - p.sx) + (o.y - p.sy) * (o.y - p.sy) })).filter(q => q.d < 340).sort((q, r) => q.d - r.d || q.j - r.j), d = KEY[R.mine];
      let n = g.mines;
      for (const { o } of near) if (n > 0 && w.canPlace(d, o.x - 1, o.y - 1, p.id) === 0) { w.place(d, p.id, o.x - 1, o.y - 1, 1); n--; }
    }
    const lvl = Math.min(TOP, Math.max(g.lvl ?? 1, w.cfg.twist === 'velitele' ? 3 : 1)), e = heroOf(w, p);
    if (lvl > 1) {
      p.lvl = lvl;
      p.xp = LEVELS[lvl - 2];
      if (e) { e.hp = e.hpm = e.def.hp * w.hpMul(p, e.def); e.gd = e.gdm = w.guardOf(p, e.def); }
    }
  }
}
