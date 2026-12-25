// Direction against direction, played by the computer. node test/liga.mjs diff=3 games=2 min=45 paths=0,1,2,3,4 events=1 log=1
import { World } from '../dist/js/sim/world.js';
import { DEFS, KEY, TPS } from '../dist/js/sim/defs.js';
import { PATHS, PERKS } from '../dist/js/sim/tree.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const diff = +arg('diff', 3), games = +arg('games', 2), min = +arg('min', 45), ids = arg('paths', '0,1,2,3,4').split(',').map(Number), log = +arg('log', 0), size = +arg('size', 144), seed0 = +arg('seed', 3), only = arg('only', ''), wth = arg('with', '');
const win = {}, len = [], made = {}, used = {}, dev = []; let ms = 0, ticks = 0;
for (const a of ids) for (const b of ids) if (a < b && (!only || only === a + '-' + b) && (!wth || +wth === a || +wth === b)) for (let g = 0; g < games; g++) {
  const seed = seed0 + g * 17 + a * 5 + b, A = g % 2 ? b : a, B = g % 2 ? a : b;
  const w = new World({ map: { size, slots: 2, seed, biome: +arg('biome', g % 8), liquid: +arg('liquid', .4), relief: .5, ore: 1, shape: +arg('shape', (g + a) % 6) }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff, events: +arg('events', 1) === 1, slots: [A, B].map((f, i) => ({ kind: 'ai', team: i, name: PATHS[f].name, color: i, diff, style: 0, spawn: i, first: f, race: PATHS[f].race })) });
  const t0 = performance.now(), steps = [[], []];
  while (w.tick < min * 1200 && w.winner < 0) {
    w.step([]);
    for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 12) steps[e.o].push((w.tick / 1200).toFixed(1) + ' ' + PERKS[e.a].name); if (e.k === 10) made[DEFS[e.a].key] = (made[DEFS[e.a].key] ?? 0) + 1; }
    if (log > 2 && w.tick % 600 === 0) for (const p of w.players) { const c = {}; for (const e of w.ents) if (e.owner === p.id) c[e.def.key + (e.build < 1 ? '*' : '')] = (c[e.def.key + (e.build < 1 ? '*' : '')] ?? 0) + 1; const s = p.ai; console.log((w.tick / 1200).toFixed(1), p.name, 'kov', Math.round(p.metal), '+' + p.inc.toFixed(0), 'režim', s.mode, 'útoků', s.atk, 'cíl', s.tx.toFixed(0) + ',' + s.ty.toFixed(0), 'hrozba', Math.round(s.def), 'zákl', p.sx.toFixed(0) + ',' + p.sy.toFixed(0), JSON.stringify(c).replace(/"/g, '')); }
    if (log > 1 && w.tick % 2400 === 0) console.log('  ' + w.tick / 1200 + ' min', w.players.map(p => `${p.name} kov ${Math.round(p.metal)} +${p.inc.toFixed(0)} proud ${Math.round(p.dem)}/${Math.round(p.sup)} arm ${p.pop} st ${p.stage} hod ${p.lvl}`).join(' | '));
  }
  ms += performance.now() - t0; ticks += w.tick;
  const W = w.winner < 0 ? -1 : [A, B][w.winner], L = W < 0 ? -1 : [A, B][1 - w.winner], m = w.tick / 1200; len.push(m);
  if (W >= 0) { win[W] = (win[W] ?? [0, 0]); win[W][0]++; win[L] = (win[L] ?? [0, 0]); win[L][1]++; }
  if (log) { console.log(`${PATHS[A].name}-${PATHS[B].name} seed ${seed}${w.sea ? ' (moře)' : ''}: ${W < 0 ? 'nerozhodně' : PATHS[W].name} za ${m.toFixed(1)} min | druhý směr ${w.players.map(p => p.side >= 0 ? PATHS[p.side].name : '-').join(', ')}`); steps.forEach((s, i) => console.log('    ' + w.players[i].name + ': ' + s.join(', '))); }
}
console.log('délky', len.map(v => v.toFixed(0)).sort((a, b) => a - b).join(' '), '| medián', len.sort((a, b) => a - b)[len.length >> 1].toFixed(1), '| ms/tick', (ms / ticks).toFixed(2));
for (const i of ids) console.log(PATHS[i].name.padEnd(9), (win[i] ?? [0, 0]).join(' : '));
console.log('vyrobeno', Object.entries(made).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
