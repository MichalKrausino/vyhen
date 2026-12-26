// Race against race, played by the computer. node test/rasy.mjs a=1 b=0 games=20 diff=3 min=45 log=1; da= and db= keep only some directions: da=krunyr,hejno
import { World } from '../dist/js/sim/world.js';
import { DEFS } from '../dist/js/sim/defs.js';
import { PATHS, RACES } from '../dist/js/sim/tree.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const a = +arg('a', 1), b = +arg('b', 0), games = +arg('games', 20), diff = +arg('diff', 3), min = +arg('min', 45), log = +arg('log', 0), size = +arg('size', 144), seed0 = +arg('seed', 1), sides = +arg('n', 2);
const win = [0, 0, 0], len = [], by = {}, made = [{}, {}], mark = {}; let ms = 0, ticks = 0;
const wild = arg('paths', '1') === '1', of = (r, k) => PATHS.filter(p => p.race === r && !p.sea && (!k || k.split(',').includes(p.key))), da = arg('da', ''), db = arg('db', '');
for (let g = 0; g < games; g++) {
  const seed = seed0 + g * 31, flip = g % 2, A1 = of(a, da), B1 = of(b, db), pa = A1[g % A1.length], pb = B1[(g + (A1.length > 1 ? Math.floor(g / A1.length) : 0)) % B1.length], R = flip ? [b, a] : [a, b], P = flip ? [pb, pa] : [pa, pb];
  const w = new World({ map: { size, slots: sides, seed, biome: +arg('biome', g % 8), liquid: .4, relief: .5, ore: 1, shape: +arg('shape', g % 6) }, mode: 'bitva', metal: 900, cap: 450, fog: true, diff, events: true,
    slots: Array.from({ length: sides }, (_, i) => ({ kind: 'ai', team: i % 2, name: RACES[R[i % 2]].name, color: i, diff, style: 0, spawn: i, race: R[i % 2], first: wild ? P[i % 2].id : undefined })) });
  const t0 = performance.now(), A = flip ? 1 : 0;
  while (w.tick < min * 1200 && w.winner < 0) {
    w.step([]);
    for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 10) { const m = made[e.o % 2 === A ? 0 : 1], k = DEFS[e.a].key; m[k] = (m[k] ?? 0) + 1; } }
    if ([2, 4, 6, 8, 12, 16].includes(w.tick / 1200)) { const m = (mark[w.tick / 1200] ??= { n: 0, inc: [0, 0], pop: [0, 0], val: [0, 0], metal: [0, 0] }); m.n++; for (const p of w.players) { const q = p.id % 2 === A ? 0 : 1; m.inc[q] += p.inc; m.metal[q] += p.metal; let v = 0; for (const e of w.ents) if (e.owner === p.id && !e.def.b && e.def.weapons.length) v += e.def.cost; m.val[q] += v; } }
  }
  ms += performance.now() - t0; ticks += w.tick;
  const W = w.winner < 0 ? 2 : w.winner === A ? 0 : 1; win[W]++; len.push(w.tick / 1200);
  for (const [p, i] of [[pa, 0], [pb, 1]]) { by[p.name] ??= [0, 0]; if (W < 2) by[p.name][W === i ? 0 : 1]++; }
  if (log) console.log(`${pa.name} - ${pb.name} seed ${seed} tvar ${g % 6}: ${W === 2 ? 'nerozhodně' : [RACES[a].name, RACES[b].name][W]} za ${(w.tick / 1200).toFixed(1)} min`);
}
const L = [...len].sort((x, y) => x - y);
console.log(`${RACES[a].name} ${win[0]} : ${win[1]} ${RACES[b].name}, nerozhodně ${win[2]} | délky ${L.map(v => v.toFixed(0)).join(' ')} | medián ${L[L.length >> 1].toFixed(1)} | ms/tick ${(ms / ticks).toFixed(2)}`);
console.log(Object.entries(by).map(([k, v]) => k + ' ' + v.join(':')).join(', '));
for (const [t, m] of Object.entries(mark)) console.log(t.padStart(3), 'min | příjem', m.inc.map(v => (v / m.n).toFixed(0)).join(' / '), '| armáda', m.val.map(v => (v / m.n).toFixed(0)).join(' / '), '| kov', m.metal.map(v => (v / m.n).toFixed(0)).join(' / '), '(' + m.n + ')');
made.forEach((m, i) => console.log([RACES[a].name, RACES[b].name][i], Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, n]) => k + ' ' + (n / games).toFixed(0)).join(', ')));
