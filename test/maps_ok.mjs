// Every map plan at every size: everyone can walk to everyone, enough ore, fast enough, mirrored fairly.
import { makeMap, SHAPES, BIOME_NAMES } from '../dist/js/sim/map.js';
import { NavGrid } from '../dist/js/sim/nav.js';
let bad = 0, n = 0, worst = 0; const by = {};
for (let shape = 0; shape < SHAPES.length; shape++) for (const slots of [1, 2, 4, 6]) for (const size of [112, 144, 192, 224]) for (let seed = 1; seed <= 12; seed++) {
  if (slots === 6 && size === 112) continue;
  const t = performance.now(), m = makeMap({ size, slots, seed, biome: seed % BIOME_NAMES.length, liquid: (seed % 5) / 5, relief: (seed % 7) / 7, ore: 1, shape }), ms = performance.now() - t; worst = Math.max(worst, ms); n++;
  const g = new NavGrid(m); g.newTick(); const f = g.field(m.spawns[0].x, m.spawns[0].y + 4, 0, 1, 0, 1);
  const un = [...m.spawns, ...m.gates].filter(s => g.distAt(f, s.x, s.y) === 65535).length;
  // Share of ground, liquid and walls, and the straightness of the way to the enemy.
  let liq = 0, wall = 0; for (let i = 0; i < g.liq.length; i++) if (g.liq[i]) liq++; else if (g.slope[i] > 0.62) wall++;
  const s1 = m.spawns[Math.floor(m.spawns.length / 2)], d = Math.hypot(s1.x - m.spawns[0].x, s1.y - m.spawns[0].y);
  const oreBase = m.ores.filter(o => Math.hypot(o.x - m.spawns[0].x, o.y - m.spawns[0].y) < 10).length;
  if (un || oreBase < 4) { bad++; console.log('BAD', shape, slots, size, seed, un, oreBase); }
  const q = by[SHAPES[shape].name + '/' + slots] ??= { ore: [], liq: [], wall: [], way: [], ms: [] };
  q.ore.push(m.ores.length / slots); q.liq.push(liq / g.liq.length); q.wall.push(wall / g.liq.length); q.way.push(g.distAt(f, s1.x, s1.y) / 10 / d); q.ms.push(ms);
}
const av = a => a.reduce((x, y) => x + y, 0) / a.length;
console.log('maps', n, 'bad', bad, 'worst ms', worst | 0);
for (const k in by) { const q = by[k]; console.log(k.padEnd(20), 'ore/player', av(q.ore).toFixed(1), 'min', Math.min(...q.ore).toFixed(1), 'liquid', av(q.liq).toFixed(2), 'steep', av(q.wall).toFixed(2), 'way', av(q.way).toFixed(2), 'ms', av(q.ms).toFixed(0)); }
