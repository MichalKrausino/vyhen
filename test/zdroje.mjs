// Where the strength of the Rust comes from in real battles: metal from veins and from wrecks, machines made and raised. node test/zdroje.mjs b=0 games=4 seed=700 min=20
import { World } from '../dist/js/sim/world.js'; import { DEFS } from '../dist/js/sim/defs.js'; import { PATHS, RACES } from '../dist/js/sim/tree.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const a = +arg('a', 3), b = +arg('b', 0), games = +arg('games', 4), seed0 = +arg('seed', 700), min = +arg('min', 20), diff = +arg('diff', 3), of = r => PATHS.filter(p => p.race === r && !p.sea), RISE = 48;
for (let g = 0; g < games; g++) {
  const w = new World({ map: { size: 144, slots: 2, seed: seed0 + g * 31, biome: g % 8, liquid: .4, relief: .5, ore: 1, shape: g % 6 }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff, events: true,
    slots: [a, b].map((r, i) => ({ kind: 'ai', team: i, name: '', color: i, diff, style: 0, spawn: i, race: r, first: of(r)[g % of(r).length].id })) });
  const mines = [0, 0], made = [0, 0], up = [0, 0], upv = [0, 0], units = [0, 0], blds = [0, 0], T = [2, 4, 6, 8, 10, 14, 18].map(v => v * 1200), out = [];
  while (w.tick < min * 1200 && w.winner < 0) {
    w.step([]); for (const p of w.players) mines[p.id] += p.inc / 20;
    for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 10) { made[e.o]++; units[e.o] += DEFS[e.a].cost; } if (e.k === 9 || e.k === 11) blds[e.o] += DEFS[e.a].cost; if (e.pts === null && w.byId[e.id]?.ebb > 0 && w.byId[e.id].born === w.tick && e.z2 === 0 && e.x2 === 0 && e.o >= 0 && DEFS[e.a] && e.k > 45) { up[e.o]++; upv[e.o] += DEFS[e.a].cost; } }
    if (T.includes(w.tick)) out.push(`${w.tick / 1200}': ` + w.players.map(p => `${(mines[p.id] / 1000).toFixed(1)}+${((p.st.metal - mines[p.id]) / 1000).toFixed(1)} st${(blds[p.id] / 1000).toFixed(1)} j${(units[p.id] / 1000).toFixed(1)} vz${up[p.id]}/${(upv[p.id] / 1000).toFixed(1)} zt${(p.st.lv / 1000).toFixed(1)}`).join('  |  '));
  }
  console.log(PATHS[w.players[0].main]?.name, 'x', PATHS[w.players[1].main]?.name, 'vítěz', w.winner < 0 ? '-' : RACES[[a, b][w.winner]].name, (w.tick / 1200).toFixed(1)); console.log(out.join('\n'));
}
