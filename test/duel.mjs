// Equal-cost duels. Cell = share of A's value left minus share of B's value left, -100..100.
import { World } from '../dist/js/sim/world.js';
import { DEFS, KEY } from '../dist/js/sim/defs.js';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.split('=')[1] : d; };
const budget = +arg('budget', 3000);
const cfg = { map: { size: 96, slots: 2, seed: 4, biome: 0, liquid: 0, relief: 0, ore: 1 }, mode: 'bitva', metal: 0, cap: 999, fog: false, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) };
function duel(a, b, secs = 80) {
  const w = new World(cfg), A = [], B = [];
  const na = Math.max(1, Math.round(budget / KEY[a].cost)), nb = Math.max(1, Math.round(budget / KEY[b].cost));
  const put = (k, n, o, x, dir, L) => { const c = Math.ceil(Math.sqrt(n * 2)), s = KEY[k].r * 2 + .3; for (let i = 0; i < n; i++) L.push(w.spawn(KEY[k], o, x + (o ? 1 : -1) * Math.floor(i / c) * s, 48 + ((i % c) - (c - 1) / 2) * s, dir)); };
  put(a, na, 0, 40, 0, A); put(b, nb, 1, 56, 3.14159, B);
  if (!KEY[a].b) w.apply(0, [2, 0, 56 * 8, 48 * 8, ...A.map(e => e.id)]); if (!KEY[b].b) w.apply(1, [2, 0, 40 * 8, 48 * 8, ...B.map(e => e.id)]);
  for (let t = 0; t < secs * 20; t++) { w.step([]); if (t % 40 === 0) { if (!A.some(e => !e.dead) || !B.some(e => !e.dead)) break; } }
  const val = L => L.reduce((s, e) => s + (e.dead ? 0 : (e.hp / e.hpm)), 0) / L.length;
  return Math.round((val(A) - val(B)) * 100);
}
const land = arg('set', 'cvrcek,kladivo,hmozdir,rejnok,dikobraz,kovadlina,salamandr,perlik,prubojnik,golem,pavouk,hrom').split(','), foes = arg('foes', land.join(',')).split(',');
console.log(''.padEnd(11) + foes.map(f => f.slice(0, 6).padStart(7)).join('') + '    avg');
for (const a of land) { const r = foes.map(b => a === b ? 0 : duel(a, b)); console.log(a.padEnd(11) + r.map(v => String(v).padStart(7)).join('') + String(Math.round(r.reduce((x, y) => x + y, 0) / r.length)).padStart(7)); }
