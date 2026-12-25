import { makeMap } from '../dist/js/sim/map.js';
import { NavGrid } from '../dist/js/sim/nav.js';
let bad = 0, n = 0, worst = 0, ores = [];
for (const slots of [1, 2, 4, 6]) for (const size of [112, 144, 192]) for (let seed = 1; seed <= 25; seed++) {
  if (slots === 6 && size === 112) continue;
  const t = performance.now(), m = makeMap({ size, slots, seed, biome: seed % 4, liquid: (seed % 5) / 5, relief: (seed % 7) / 7, ore: 1 }); worst = Math.max(worst, performance.now() - t); n++;
  const g = new NavGrid(m); g.newTick(); const f = g.field(m.spawns[0].x, m.spawns[0].y + 4, 0, 1, 0, 1);
  const un = [...m.spawns, ...m.gates].filter(s => g.distAt(f, s.x, s.y) === 65535).length; if (un) { bad++; console.log('BAD', slots, size, seed, un); }
  ores.push([slots, size, m.ores.length, m.sites.length]);
}
console.log('maps', n, 'bad', bad, 'worst ms', worst | 0); const by = {}; for (const [s, z, o, k] of ores) { const q = by[s + '/' + z] ??= []; q.push(o); } for (const k in by) console.log(k, 'ores min', Math.min(...by[k]), 'avg', (by[k].reduce((a, b) => a + b) / by[k].length).toFixed(0), 'max', Math.max(...by[k]));
