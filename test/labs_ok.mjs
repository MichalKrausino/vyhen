// Laboratories on every kind of map: how many, reachable, clear of ore, equally far for everybody. Then what the weather finds to do there.
import { World } from '../dist/js/sim/world.js';
const by = {}; let bad = 0, n = 0;
for (let shape = 0; shape < 6; shape++) for (const [slots, size] of [[1, 128], [2, 112], [2, 144], [2, 192], [4, 144], [4, 192]]) for (let seed = 1; seed <= 4; seed++) {
  const surv = slots === 1, w = new World({ map: { size, slots, seed: seed * 7, biome: (seed + shape) % 8, liquid: .4, relief: .5, ore: 1, shape }, mode: surv ? 'preziti' : 'bitva', metal: 900, cap: 200, fog: true, diff: 1, events: true, slots: Array.from({ length: slots }, (_, i) => ({ kind: 'human', team: i, name: 'h' + i, color: i, diff: 1, style: 0, spawn: i })) }); n++;
  const L = w.life.labs, S = w.players.filter(p => p.kind === 'human'), k = shape + '/' + slots + '/' + size, q = by[k] ??= { labs: [], near: [], fair: [], vein: 0, burst: 0, drops: 0 };
  q.labs.push(L.length); if (!L.length) { q.none = (q.none ?? 0) + 1; }
  for (const l of L) { for (const o of [...w.map.ores, ...w.map.vents]) if (Math.hypot(o.x - l.x, o.y - l.y) < 3.2) { bad++; console.log('ruda pod laboratoří', k, seed); }
    w.nav.budget = 9; const f = w.nav.field(l.x, l.y, 0, 0, 0, 1); for (const p of S) if (w.nav.distAt(f, p.sx, p.sy + 3.5) >= 65535) { bad++; console.log('nedostupná', k, seed, l.x, l.y); } }
  if (L.length) { const d = S.map(p => Math.min(...L.map(l => Math.hypot(l.x - p.sx, l.y - p.sy)))); q.near.push(Math.min(...d)); q.fair.push(Math.max(...d) - Math.min(...d)); }
  for (let t = 0; t < 1200 * 9; t++) { w.step([]); for (let i = 0; i < w.evN; i++) { const e = w.ev[i]; if (e.k === 40 && 0) q.x = 1; } for (const p of w.players) p.xp = 0; }
  q.vein += w.life.veins.length / 2;
}
const av = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
console.log('map', n, 'chyb', bad); for (const k in by) { const q = by[k]; console.log(k.padEnd(10), 'laboratoří', q.labs.join(' '), '| nejblíž', av(q.near), '| rozdíl', av(q.fair), '| nových žil', q.vein); }
