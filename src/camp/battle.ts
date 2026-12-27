// A territory turned into the settings of a real battle, alone or with a friend.
import type { Gift } from '../sim/gift.js';
import { BIOMES } from '../sim/map.js';
import type { MatchCfg, SlotCfg } from '../sim/world.js';
import { Camp, Fight, Land, fightAt } from './camp.js';

export interface Side { name: string; color: number; race: number; paths?: number; first?: number }
/** A friend has the same help, only a smaller army at the start and no trophies: those serve whoever has won them. */
const shared = (g: Gift): Gift => { const { guests: _, ...o } = g; return { ...o, army: Math.round((g.army ?? 0) * 0.6) }; };
const NAMES = ['Hlídka', 'Posádka', 'Pevnost'];

export function battleCfg(c: Camp, l: Land, me: Side, mate?: Side): MatchCfg {
  const f: Fight = fightAt(c, l), hold = f.kind === 'branit', two = !!mate, n = hold ? 1 : two ? 4 : 2, B = BIOMES[l.biome];
  const map = { size: hold ? 128 : two ? Math.max(144, f.size) : f.size, slots: n, seed: l.seed + (hold ? 77 : 0), biome: l.biome, liquid: B.liquid, relief: B.relief, ore: f.kind === 'srazka' ? 0 : 1, shape: l.shape };
  const man = (s: Side, i: number, spawn: number): SlotCfg => ({ kind: 'human', team: 0, name: s.name, color: s.color, diff: 1, style: 0, spawn, race: s.race, paths: s.paths, first: s.first, gift: i ? shared(f.me) : f.me });
  const slots: SlotCfg[] = [man(me, 0, 0)];
  if (mate) slots.push(man(mate, 1, 1));
  if (!hold) for (let i = 0; i < (two ? 2 : 1); i++) {
    let col = f.color;
    if (i || (mate && mate.color === col)) col = [f.color, 1, 9, 5, 2, 8, 6].find(q => q !== me.color && q !== mate?.color && (!i || q !== slots[slots.length - 1].color))!;
    slots.push({ kind: 'ai', team: 1, name: i ? 'Posily' : NAMES[Math.min(2, Math.floor((f.stars - 1) / 2))], color: col, diff: f.diff, style: (l.seed + i) % 4, spawn: two ? 2 + i : 1, race: f.race, gift: f.foe });
  }
  return { map, slots, mode: hold ? 'preziti' : 'bitva', metal: f.metal, cap: 400, fog: true, diff: f.diff, events: true, clash: f.kind === 'srazka' || undefined, twist: f.twist || undefined, tour: { seed: c.seed, land: l.id, name: l.name }, foe: hold ? f.race : undefined, hold: hold ? f.hold : undefined, from: hold ? f.from : undefined };
}
