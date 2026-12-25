// How fast the computer builds up its economy with each race when nobody disturbs it. node test/eko.mjs diff=3 seeds=4
import { World } from '../dist/js/sim/world.js'; import { DEFS, KEY } from '../dist/js/sim/defs.js'; import { RACES } from '../dist/js/sim/tree.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const diff = +arg('diff', 3), seeds = +arg('seeds', 4), only = arg('rasy', RACES.map(r => r.id).join()).split(',').map(Number), T = [1, 2, 3, 4, 6, 8, 10];
for (const r of only) {
  const m = T.map(() => [0, 0, 0, 0, 0]);
  for (let s = 0; s < seeds; s++) {
    const w = new World({ map: { size: 144, slots: 2, seed: 11 + s * 17, biome: s, liquid: .4, relief: .5, ore: 1, shape: s % 3 }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff, events: false,
      slots: [{ kind: 'ai', team: 0, name: '', color: 0, diff, style: 0, spawn: 0, race: r }, { kind: 'human', team: 1, name: '', color: 1, diff: 1, style: 0, spawn: 1, race: 0 }] }), p = w.players[0], hq = w.ents.find(e => e.owner === 1 && e.def.hq);
    for (let i = 0; i < T.length; i++) { while (w.tick < T[i] * 1200) { w.step([]); hq.hp = hq.hpm; } let v = 0, b = 0, n = 0; for (const e of w.ents) if (e.owner === 0) { if (e.def.b) b += e.def.cost; else if (e.def.weapons.length) v += e.def.cost; if (RACES[r].cast.mine.includes(e.def.key)) n++; } const q = m[i]; q[0] += p.inc; q[1] += n; q[2] += v; q[3] += b; q[4] += p.metal; }
  }
  console.log(RACES[r].name.padEnd(9), T.map((t, i) => `${t}' ${(m[i][0] / seeds).toFixed(0)}k/s ${(m[i][1] / seeds).toFixed(0)}d arm ${(m[i][2] / seeds / 1000).toFixed(1)} st ${(m[i][3] / seeds / 1000).toFixed(1)} kov ${(m[i][4] / seeds).toFixed(0)}`).join(' | '));
}
