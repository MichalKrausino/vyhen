// Worst case: 1000+ armed machines in one battle.
import { World } from '../dist/js/sim/world.js';
import { KEY } from '../dist/js/sim/defs.js';
const N = +(process.argv[2] || 1000);
const cfg = { map: { size: 176, slots: 2, seed: 6, biome: 0, liquid: .2, relief: .5, ore: 1 }, mode: 'bitva', metal: 0, cap: 9999, fog: true, diff: 1, slots: [0, 1].map(i => ({ kind: 'human', team: i, name: '', color: i, diff: 1, style: 0, spawn: i })) };
const w = new World(cfg), mix = ['kladivo', 'kladivo', 'kladivo', 'cvrcek', 'hmozdir', 'kovadlina', 'dikobraz', 'salamandr', 'perlik', 'vazka', 'krkavec', 'golem'];
for (let o = 0; o < 2; o++) { const ids = []; const s = w.map.spawns[o]; for (let i = 0; i < N / 2; i++) { const a = i * 2.4, r = 4 + Math.sqrt(i) * 1.1; ids.push(w.spawn(KEY[mix[i % mix.length]], o, Math.min(170, Math.max(5, s.x + Math.cos(a) * r)), Math.min(170, Math.max(5, s.y + Math.sin(a) * r)), 0).id); } const t = w.map.spawns[1 - o]; w.apply(o, [2, 0, t.x * 8, t.y * 8, ...ids]); }
let max = 0, sum = 0, n = 0, late = []; for (let t = 0; t < 2400; t++) { const a = performance.now(); w.step([]); const d = performance.now() - a; sum += d; n++; late.push(d); if (t % 300 === 299) { late.sort((a, b) => a - b); console.log(`t=${(t + 1) / 20}s ents ${w.ents.length} avg ${(late.reduce((a, b) => a + b) / late.length).toFixed(2)} p95 ${late[Math.floor(late.length * .95)].toFixed(1)} max ${late.at(-1).toFixed(1)} shots ${w.shots.length} ev ${w.evN}`); late = []; } }
